import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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

export async function calculateWsmScoresBatchWasm(offersAndScores) {
  const instance = await loadWasm();
  const numOffers = offersAndScores.length;
  if (numOffers === 0) return [];

  let totalScoresLen = 0;
  for (const item of offersAndScores) {
    totalScoresLen += item.scores.length;
  }

  const scoresArray = new Float64Array(totalScoresLen);
  const maxScoresArray = new Float64Array(totalScoresLen);
  const weightsArray = new Float64Array(totalScoresLen);
  const lensArray = new Uint32Array(numOffers);

  let offset = 0;
  for (let i = 0; i < numOffers; i++) {
    const scoresData = offersAndScores[i].scores;
    lensArray[i] = scoresData.length;
    for (let j = 0; j < scoresData.length; j++) {
      scoresArray[offset + j] = parseFloat(scoresData[j].score);
      maxScoresArray[offset + j] = parseFloat(scoresData[j].max_score);
      weightsArray[offset + j] = parseFloat(scoresData[j].weight);
    }
    offset += scoresData.length;
  }

  const scoresPtr = instance.alloc(totalScoresLen);
  const maxScoresPtr = instance.alloc(totalScoresLen);
  const weightsPtr = instance.alloc(totalScoresLen);
  const lensPtr = instance.alloc_u32(numOffers);
  const outScoresPtr = instance.alloc(numOffers);

  const memoryF64 = new Float64Array(instance.memory.buffer);
  const memoryU32 = new Uint32Array(instance.memory.buffer);

  memoryF64.set(scoresArray, scoresPtr / 8);
  memoryF64.set(maxScoresArray, maxScoresPtr / 8);
  memoryF64.set(weightsArray, weightsPtr / 8);
  memoryU32.set(lensArray, lensPtr / 4);

  instance.calculate_wsm_scores_batch(
    scoresPtr,
    maxScoresPtr,
    weightsPtr,
    lensPtr,
    numOffers,
    outScoresPtr
  );

  const resultScores = [];
  for (let i = 0; i < numOffers; i++) {
    const score = memoryF64[(outScoresPtr / 8) + i];
    resultScores.push(score === -1.0 ? null : score);
  }

  instance.dealloc(scoresPtr, totalScoresLen);
  instance.dealloc(maxScoresPtr, totalScoresLen);
  instance.dealloc(weightsPtr, totalScoresLen);
  instance.dealloc_u32(lensPtr, numOffers);
  instance.dealloc(outScoresPtr, numOffers);

  return resultScores;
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

  // Sort reference numbers alphabetically for the tie-breaker
  const sortedRefs = [...evaluatedOffers].map(o => o.reference_number || "").sort();
  const refRanksArray = new Float64Array(evaluatedOffers.map(o => sortedRefs.indexOf(o.reference_number || "")));

  const scoresPtr = instance.alloc(len);
  const pricesPtr = instance.alloc(len);
  const datesPtr = instance.alloc(len);
  const refRanksPtr = instance.alloc(len);
  const outIndicesPtr = instance.alloc_u32(len);

  const memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(scoresArray, scoresPtr / 8);
  memoryF64.set(pricesArray, pricesPtr / 8);
  memoryF64.set(datesArray, datesPtr / 8);
  memoryF64.set(refRanksArray, refRanksPtr / 8);

  instance.rank_offers(scoresPtr, pricesPtr, datesPtr, refRanksPtr, len, outIndicesPtr);

  const memoryU32 = new Uint32Array(instance.memory.buffer);
  const resultOffers = [];

  for (let i = 0; i < len; i++) {
    const idx = memoryU32[(outIndicesPtr / 4) + i];
    resultOffers.push(evaluatedOffers[idx]);
  }

  instance.dealloc(scoresPtr, len);
  instance.dealloc(pricesPtr, len);
  instance.dealloc(datesPtr, len);
  instance.dealloc(refRanksPtr, len);
  instance.dealloc_u32(outIndicesPtr, len);

  return resultOffers;
}
