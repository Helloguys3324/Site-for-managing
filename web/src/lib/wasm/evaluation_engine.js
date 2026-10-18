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

  const lengthsData = offersScores.map(scores => scores.length);
  const totalLen = lengthsData.reduce((acc, l) => acc + l, 0);

  const scoresArray = new Float64Array(totalLen);
  const maxScoresArray = new Float64Array(totalLen);
  const weightsArray = new Float64Array(totalLen);
  const lengthsArray = new Float64Array(lengthsData);

  let offset = 0;
  for (const scores of offersScores) {
    for (const s of scores) {
      scoresArray[offset] = parseFloat(s.score);
      maxScoresArray[offset] = parseFloat(s.max_score);
      weightsArray[offset] = parseFloat(s.weight);
      offset++;
    }
  }

  const scoresPtr = instance.alloc(totalLen * 8);
  const maxScoresPtr = instance.alloc(totalLen * 8);
  const weightsPtr = instance.alloc(totalLen * 8);
  const lengthsPtr = instance.alloc(numOffers * 8);
  const outScoresPtr = instance.alloc(numOffers * 8);

  const memory = new Float64Array(instance.memory.buffer);
  memory.set(scoresArray, scoresPtr / 8);
  memory.set(maxScoresArray, maxScoresPtr / 8);
  memory.set(weightsArray, weightsPtr / 8);
  memory.set(lengthsArray, lengthsPtr / 8);

  instance.calculate_wsm_scores_batch(
    scoresPtr, maxScoresPtr, weightsPtr, lengthsPtr, numOffers, outScoresPtr
  );

  const outMemory = new Float64Array(instance.memory.buffer);
  const results = [];
  for (let i = 0; i < numOffers; i++) {
    const val = outMemory[(outScoresPtr / 8) + i];
    results.push(val === -1.0 ? null : val);
  }

  instance.dealloc(scoresPtr, totalLen * 8);
  instance.dealloc(maxScoresPtr, totalLen * 8);
  instance.dealloc(weightsPtr, totalLen * 8);
  instance.dealloc(lengthsPtr, numOffers * 8);
  instance.dealloc(outScoresPtr, numOffers * 8);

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

  // Handle reference_number tie-breaker
  let start = 0;
  while (start < resultOffers.length) {
    let end = start + 1;
    while (
      end < resultOffers.length &&
      resultOffers[end].total_score === resultOffers[start].total_score &&
      parseFloat(resultOffers[end].total_price || 0) === parseFloat(resultOffers[start].total_price || 0) &&
      new Date(resultOffers[end].submitted_at).getTime() === new Date(resultOffers[start].submitted_at).getTime()
    ) {
      end++;
    }
    if (end > start + 1) {
      const subset = resultOffers.slice(start, end);
      subset.sort((a, b) => (a.reference_number || "").localeCompare(b.reference_number || ""));
      for (let i = 0; i < subset.length; i++) {
        resultOffers[start + i] = subset[i];
      }
    }
    start = end;
  }

  instance.dealloc(scoresPtr, len);
  instance.dealloc(pricesPtr, len);
  instance.dealloc(datesPtr, len);
  instance.dealloc_u32(outIndicesPtr, len);

  return resultOffers;
}
