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

  const allScores = [];
  const allMaxScores = [];
  const allWeights = [];
  const lengths = [];

  for (let i = 0; i < numOffers; i++) {
    const scoresData = offersScores[i];
    lengths.push(scoresData.length);
    for (let j = 0; j < scoresData.length; j++) {
      allScores.push(parseFloat(scoresData[j].score));
      allMaxScores.push(parseFloat(scoresData[j].max_score));
      allWeights.push(parseFloat(scoresData[j].weight));
    }
  }

  const totalScores = allScores.length;

  const scoresArray = new Float64Array(allScores);
  const maxScoresArray = new Float64Array(allMaxScores);
  const weightsArray = new Float64Array(allWeights);
  const lengthsArray = new Float64Array(lengths);

  const scoresPtr = instance.alloc(totalScores);
  const maxScoresPtr = instance.alloc(totalScores);
  const weightsPtr = instance.alloc(totalScores);
  const lengthsPtr = instance.alloc(numOffers);
  const outScoresPtr = instance.alloc(numOffers);

  const memory = new Float64Array(instance.memory.buffer);

  if (totalScores > 0) {
    memory.set(scoresArray, scoresPtr / 8);
    memory.set(maxScoresArray, maxScoresPtr / 8);
    memory.set(weightsArray, weightsPtr / 8);
  }
  memory.set(lengthsArray, lengthsPtr / 8);

  instance.calculate_wsm_scores_batch(
    scoresPtr,
    maxScoresPtr,
    weightsPtr,
    lengthsPtr,
    numOffers,
    outScoresPtr
  );

  // We need to re-create the memory view just in case, but it's fine since we don't alloc above.
  const resultMemory = new Float64Array(instance.memory.buffer);
  const resultScores = [];
  for (let i = 0; i < numOffers; i++) {
    const val = resultMemory[(outScoresPtr / 8) + i];
    resultScores.push(val === -1.0 ? null : val);
  }

  instance.dealloc(scoresPtr, totalScores);
  instance.dealloc(maxScoresPtr, totalScores);
  instance.dealloc(weightsPtr, totalScores);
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
