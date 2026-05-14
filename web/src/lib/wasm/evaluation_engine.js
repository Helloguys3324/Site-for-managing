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
    const wasmBuffer = fs.promises.readFile(wasmPath);

    const wasmModule = await WebAssembly.instantiate(await wasmBuffer, {});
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

  let memory = new Float64Array(instance.memory.buffer);

  memory.set(scoresArray, scoresPtr / 8);
  memory.set(maxScoresArray, maxScoresPtr / 8);
  memory.set(weightsArray, weightsPtr / 8);

  const lengthsPtr = instance.alloc(1);
  memory = new Float64Array(instance.memory.buffer);
  memory.set(new Float64Array([len]), lengthsPtr / 8);

  const outScoresPtr = instance.alloc(1);

  instance.calculate_wsm_scores_batch(scoresPtr, maxScoresPtr, weightsPtr, lengthsPtr, 1, outScoresPtr);

  memory = new Float64Array(instance.memory.buffer);
  const result = memory[outScoresPtr / 8];

  instance.dealloc(scoresPtr, len);
  instance.dealloc(maxScoresPtr, len);
  instance.dealloc(weightsPtr, len);
  instance.dealloc(lengthsPtr, 1);
  instance.dealloc(outScoresPtr, 1);

  return result === -1.0 ? 0 : result;
}

export async function detectAbnormallyLowWasm(pricesData, thresholdFactor = 1.5) {
  const instance = await loadWasm();
  const len = pricesData.length;
  if (len < 4) return [];

  const pricesArray = new Float64Array(pricesData);
  const pricesPtr = instance.alloc(len);
  const outIndicesPtr = instance.alloc(len);

  let memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(pricesArray, pricesPtr / 8);

  const count = instance.detect_abnormally_low(pricesPtr, len, thresholdFactor, outIndicesPtr);

  memoryF64 = new Float64Array(instance.memory.buffer);
  const resultIndices = [];
  for (let i = 0; i < count; i++) {
    resultIndices.push(memoryF64[(outIndicesPtr / 8) + i]);
  }

  instance.dealloc(pricesPtr, len);
  instance.dealloc(outIndicesPtr, len);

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
  const outIndicesPtr = instance.alloc(len);

  let memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(scoresArray, scoresPtr / 8);
  memoryF64.set(pricesArray, pricesPtr / 8);
  memoryF64.set(datesArray, datesPtr / 8);

  instance.rank_offers(scoresPtr, pricesPtr, datesPtr, len, outIndicesPtr);

  memoryF64 = new Float64Array(instance.memory.buffer);
  const resultOffers = [];

  for (let i = 0; i < len; i++) {
    const idx = memoryF64[(outIndicesPtr / 8) + i];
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
  instance.dealloc(outIndicesPtr, len);

  return resultOffers;
}

export async function calculateWsmScoresBatchWasm(offers, scores) {
  const instance = await loadWasm();
  const numOffers = offers.length;
  if (numOffers === 0) return [];

  const allScores = [];
  const allMaxScores = [];
  const allWeights = [];
  const lengths = new Float64Array(numOffers);

  const scoreMap = new Map();
  for (const s of scores) {
      if (!scoreMap.has(s.offer_id)) {
          scoreMap.set(s.offer_id, []);
      }
      scoreMap.get(s.offer_id).push(s);
  }

  for (let i = 0; i < numOffers; i++) {
      const offerScores = scoreMap.get(offers[i].id) || [];
      lengths[i] = offerScores.length;
      for (const s of offerScores) {
          allScores.push(parseFloat(s.score));
          allMaxScores.push(parseFloat(s.max_score));
          allWeights.push(parseFloat(s.weight));
      }
  }

  const totalLen = allScores.length;
  if (totalLen === 0) return new Array(numOffers).fill(null);

  const scoresArray = new Float64Array(allScores);
  const maxScoresArray = new Float64Array(allMaxScores);
  const weightsArray = new Float64Array(allWeights);

  const scoresPtr = instance.alloc(totalLen);
  const maxScoresPtr = instance.alloc(totalLen);
  const weightsPtr = instance.alloc(totalLen);
  const lengthsPtr = instance.alloc(numOffers);
  const outScoresPtr = instance.alloc(numOffers);

  let memory = new Float64Array(instance.memory.buffer);
  memory.set(scoresArray, scoresPtr / 8);
  memory.set(maxScoresArray, maxScoresPtr / 8);
  memory.set(weightsArray, weightsPtr / 8);
  memory.set(lengths, lengthsPtr / 8);

  instance.calculate_wsm_scores_batch(scoresPtr, maxScoresPtr, weightsPtr, lengthsPtr, numOffers, outScoresPtr);

  memory = new Float64Array(instance.memory.buffer);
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
