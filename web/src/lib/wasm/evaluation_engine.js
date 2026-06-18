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

export async function calculateWsmScoresBatchWasm(offersScoresData) {
  const instance = await loadWasm();
  const numOffers = offersScoresData.length;
  if (numOffers === 0) return [];

  // Flatten the arrays
  const scoresFlat = [];
  const maxScoresFlat = [];
  const weightsFlat = [];
  const lengthsArray = new Float64Array(numOffers);

  let totalScoresCount = 0;
  for (let i = 0; i < numOffers; i++) {
    const scoresData = offersScoresData[i];
    const len = scoresData.length;
    lengthsArray[i] = len;
    totalScoresCount += len;

    for (let j = 0; j < len; j++) {
      scoresFlat.push(parseFloat(scoresData[j].score));
      maxScoresFlat.push(parseFloat(scoresData[j].max_score));
      weightsFlat.push(parseFloat(scoresData[j].weight));
    }
  }

  const scoresPtr = instance.alloc(totalScoresCount);
  const maxScoresPtr = instance.alloc(totalScoresCount);
  const weightsPtr = instance.alloc(totalScoresCount);
  const lengthsPtr = instance.alloc(numOffers);
  const outScoresPtr = instance.alloc(numOffers);

  const memory = new Float64Array(instance.memory.buffer);

  memory.set(new Float64Array(scoresFlat), scoresPtr / 8);
  memory.set(new Float64Array(maxScoresFlat), maxScoresPtr / 8);
  memory.set(new Float64Array(weightsFlat), weightsPtr / 8);
  memory.set(lengthsArray, lengthsPtr / 8);

  instance.calculate_wsm_scores_batch(scoresPtr, maxScoresPtr, weightsPtr, lengthsPtr, numOffers, outScoresPtr);

  const resultScores = [];
  for (let i = 0; i < numOffers; i++) {
    const score = memory[(outScoresPtr / 8) + i];
    // If length was 0, it means no scores, so we might want to return null to match previous behavior
    resultScores.push(lengthsArray[i] === 0 ? null : score);
  }

  instance.dealloc(scoresPtr, totalScoresCount);
  instance.dealloc(maxScoresPtr, totalScoresCount);
  instance.dealloc(weightsPtr, totalScoresCount);
  instance.dealloc(lengthsPtr, numOffers);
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
  for(let i = 0; i < len - 1; i++) {
      if (
          resultOffers[i].total_score === resultOffers[i+1].total_score &&
          parseFloat(resultOffers[i].total_price || 0) === parseFloat(resultOffers[i+1].total_price || 0) &&
          new Date(resultOffers[i].submitted_at).getTime() === new Date(resultOffers[i+1].submitted_at).getTime()
      ) {
          if ((resultOffers[i].reference_number || "").localeCompare(resultOffers[i+1].reference_number || "") > 0) {
              const tmp = resultOffers[i];
              resultOffers[i] = resultOffers[i+1];
              resultOffers[i+1] = tmp;
              if (i > 0) i -= 2;
          }
      }
  }

  instance.dealloc(scoresPtr, len);
  instance.dealloc(pricesPtr, len);
  instance.dealloc(datesPtr, len);
  instance.dealloc_u32(outIndicesPtr, len);

  return resultOffers;
}
