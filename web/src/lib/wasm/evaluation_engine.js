import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let wasmPromise = null;

export async function loadWasm() {
  if (wasmPromise) return wasmPromise;

  wasmPromise = (async () => {
    // Next.js fix: load from project root to bypass webpack magic
    const wasmPath = path.resolve(process.cwd(), "src/lib/wasm/evaluation_engine.wasm");
    const wasmBuffer = fs.readFileSync(wasmPath);

    const wasmModule = await WebAssembly.instantiate(wasmBuffer, {});
    return wasmModule.instance.exports;
  })();

  return wasmPromise;
}

export async function calculateWsmScoreWasm(scoresData) {
  const instance = await loadWasm();
  const len = scoresData.length;
  if (len === 0) return 0;

  const scoresArray = new Float64Array(scoresData.map(s => parseFloat(s.score)));
  const maxScoresArray = new Float64Array(scoresData.map(s => parseFloat(s.max_score)));
  const weightsArray = new Float64Array(scoresData.map(s => parseFloat(s.weight)));

  const scoresPtr = instance.alloc(len);
  const maxScoresPtr = instance.alloc(len);
  const weightsPtr = instance.alloc(len);

  const memory = new Float64Array(instance.memory.buffer);

  memory.set(scoresArray, scoresPtr / 8);
  memory.set(maxScoresArray, maxScoresPtr / 8);
  memory.set(weightsArray, weightsPtr / 8);

  const result = instance.calculate_wsm_score(scoresPtr, maxScoresPtr, weightsPtr, len);

  instance.dealloc(scoresPtr, len);
  instance.dealloc(maxScoresPtr, len);
  instance.dealloc(weightsPtr, len);

  return result;
}

export async function calculateWsmScoresBatchWasm(offersScores) {
  const instance = await loadWasm();
  const numOffers = offersScores.length;
  if (numOffers === 0) return [];

  // Flatten the scores
  const allScores = [];
  const allMaxScores = [];
  const allWeights = [];
  const lengths = [];

  for (const offerScores of offersScores) {
    lengths.push(offerScores.length);
    for (const s of offerScores) {
      allScores.push(parseFloat(s.score));
      allMaxScores.push(parseFloat(s.max_score));
      allWeights.push(parseFloat(s.weight));
    }
  }

  const totalLen = allScores.length;

  const scoresArray = new Float64Array(allScores);
  const maxScoresArray = new Float64Array(allMaxScores);
  const weightsArray = new Float64Array(allWeights);
  const lengthsArray = new Float64Array(lengths);

  const scoresPtr = instance.alloc(totalLen);
  const maxScoresPtr = instance.alloc(totalLen);
  const weightsPtr = instance.alloc(totalLen);
  const lengthsPtr = instance.alloc(numOffers);
  const outScoresPtr = instance.alloc(numOffers);

  const memory = new Float64Array(instance.memory.buffer);

  memory.set(scoresArray, scoresPtr / 8);
  memory.set(maxScoresArray, maxScoresPtr / 8);
  memory.set(weightsArray, weightsPtr / 8);
  memory.set(lengthsArray, lengthsPtr / 8);

  instance.calculate_wsm_scores_batch(
    scoresPtr,
    maxScoresPtr,
    weightsPtr,
    lengthsPtr,
    numOffers,
    totalLen,
    outScoresPtr
  );

  const results = [];
  for (let i = 0; i < numOffers; i++) {
    const val = memory[(outScoresPtr / 8) + i];
    results.push(val === -1.0 ? null : val);
  }

  instance.dealloc(scoresPtr, totalLen);
  instance.dealloc(maxScoresPtr, totalLen);
  instance.dealloc(weightsPtr, totalLen);
  instance.dealloc(lengthsPtr, numOffers);
  instance.dealloc(outScoresPtr, numOffers);

  return results;
}

export async function detectAbnormallyLowWasm(pricesData, thresholdFactor = 1.5) {
  const instance = await loadWasm();
  const len = pricesData.length;
  if (len < 4) return [];

  const pricesArray = new Float64Array(pricesData);
  const pricesPtr = instance.alloc(len);
  const outIndicesPtr = instance.alloc_u32(len);

  const memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(pricesArray, pricesPtr / 8);

  const count = instance.detect_abnormally_low(pricesPtr, len, thresholdFactor, outIndicesPtr);

  const memoryU32 = new Uint32Array(instance.memory.buffer);
  const resultIndices = [];
  for (let i = 0; i < count; i++) {
    resultIndices.push(memoryU32[(outIndicesPtr / 4) + i]);
  }

  instance.dealloc(pricesPtr, len);
  instance.dealloc_u32(outIndicesPtr, len);

  return resultIndices;
}

export async function rankOffersWasm(evaluatedOffers) {
  const instance = await loadWasm();
  const len = evaluatedOffers.length;
  if (len === 0) return [];

  const scoresArray = new Float64Array(evaluatedOffers.map(o => o.total_score || 0));
  const pricesArray = new Float64Array(evaluatedOffers.map(o => parseFloat(o.total_price || 0)));
  const datesArray = new Float64Array(evaluatedOffers.map(o => o.submitted_at ? new Date(o.submitted_at).getTime() : 0));

  const scoresPtr = instance.alloc(len);
  const pricesPtr = instance.alloc(len);
  const datesPtr = instance.alloc(len);
  const outIndicesPtr = instance.alloc_u32(len);

  const memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(scoresArray, scoresPtr / 8);
  memoryF64.set(pricesArray, pricesPtr / 8);
  memoryF64.set(datesArray, datesPtr / 8);

  instance.rank_offers(scoresPtr, pricesPtr, datesPtr, len, outIndicesPtr);

  const memoryU32 = new Uint32Array(instance.memory.buffer);
  const resultOffers = [];

  for (let i = 0; i < len; i++) {
    const idx = memoryU32[(outIndicesPtr / 4) + i];
    resultOffers.push(evaluatedOffers[idx]);
  }

  instance.dealloc(scoresPtr, len);
  instance.dealloc(pricesPtr, len);
  instance.dealloc(datesPtr, len);
  instance.dealloc_u32(outIndicesPtr, len);

  // Handle tie-breaker natively using a complete and transitive comparator
  resultOffers.sort((a, b) => {
    // 1. Total score (descending)
    if (a.total_score !== b.total_score) {
      return (b.total_score || 0) - (a.total_score || 0);
    }

    // 2. Total price (ascending)
    const priceA = parseFloat(a.total_price || 0);
    const priceB = parseFloat(b.total_price || 0);
    if (priceA !== priceB) {
      return priceA - priceB;
    }

    // 3. Submitted at (ascending)
    const timeA = a.submitted_at ? new Date(a.submitted_at).getTime() : 0;
    const timeB = b.submitted_at ? new Date(b.submitted_at).getTime() : 0;
    if (timeA !== timeB) {
      return timeA - timeB;
    }

    // 4. Reference number (ascending)
    return (a.reference_number || "").localeCompare(b.reference_number || "");
  });

  return resultOffers;
}
