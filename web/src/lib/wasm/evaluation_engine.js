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

export async function calculateWsmScoresBatchWasm(offers, scores) {
    const instance = await loadWasm();
    const batchLen = offers.length;
    if (batchLen === 0) return [];

    let totalLen = 0;
    const lengthsArray = new Float64Array(batchLen);

    for (let i = 0; i < batchLen; i++) {
        const offerScores = scores.filter(s => s.offer_id === offers[i].id);
        lengthsArray[i] = offerScores.length;
        totalLen += offerScores.length;
    }

    if (totalLen === 0) {
        return new Array(batchLen).fill(null);
    }

    const scoresArray = new Float64Array(totalLen);
    const maxScoresArray = new Float64Array(totalLen);
    const weightsArray = new Float64Array(totalLen);

    let offset = 0;
    for (let i = 0; i < batchLen; i++) {
        const offerScores = scores.filter(s => s.offer_id === offers[i].id);
        for (let j = 0; j < offerScores.length; j++) {
            scoresArray[offset + j] = parseFloat(offerScores[j].score);
            maxScoresArray[offset + j] = parseFloat(offerScores[j].max_score);
            weightsArray[offset + j] = parseFloat(offerScores[j].weight);
        }
        offset += offerScores.length;
    }

    const scoresPtr = instance.alloc(totalLen);
    const maxScoresPtr = instance.alloc(totalLen);
    const weightsPtr = instance.alloc(totalLen);
    const lengthsPtr = instance.alloc(batchLen);
    const outScoresPtr = instance.alloc(batchLen);

    const memory = new Float64Array(instance.memory.buffer);
    memory.set(scoresArray, scoresPtr / 8);
    memory.set(maxScoresArray, maxScoresPtr / 8);
    memory.set(weightsArray, weightsPtr / 8);
    memory.set(lengthsArray, lengthsPtr / 8);

    instance.calculate_wsm_scores_batch(scoresPtr, maxScoresPtr, weightsPtr, lengthsPtr, batchLen, outScoresPtr);

    const result = new Array(batchLen);
    for(let i = 0; i < batchLen; i++) {
        const val = memory[(outScoresPtr / 8) + i];
        result[i] = val === -1.0 ? null : val;
    }

    instance.dealloc(scoresPtr, totalLen);
    instance.dealloc(maxScoresPtr, totalLen);
    instance.dealloc(weightsPtr, totalLen);
    instance.dealloc(lengthsPtr, batchLen);
    instance.dealloc(outScoresPtr, batchLen);

    return result;
}


export async function detectAbnormallyLowWasm(pricesData, thresholdFactor = 1.5) {
  const instance = await loadWasm();
  const len = pricesData.length;
  if (len < 4) return [];

  const pricesArray = new Float64Array(pricesData);
  const pricesPtr = instance.alloc(len);
  const outIndicesPtr = instance.alloc(len);

  const memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(pricesArray, pricesPtr / 8);

  const count = instance.detect_abnormally_low(pricesPtr, len, thresholdFactor, outIndicesPtr);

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

  const memoryF64 = new Float64Array(instance.memory.buffer);
  memoryF64.set(scoresArray, scoresPtr / 8);
  memoryF64.set(pricesArray, pricesPtr / 8);
  memoryF64.set(datesArray, datesPtr / 8);

  instance.rank_offers(scoresPtr, pricesPtr, datesPtr, len, outIndicesPtr);

  const resultOffers = [];

  for (let i = 0; i < len; i++) {
    const idx = memoryF64[(outIndicesPtr / 8) + i];
    resultOffers.push(evaluatedOffers[idx]);
  }

  // Handle reference_number tie-breaker using stable native sort
  resultOffers.sort((a, b) => {
    if (a.total_score === b.total_score &&
        parseFloat(a.total_price || 0) === parseFloat(b.total_price || 0) &&
        new Date(a.submitted_at).getTime() === new Date(b.submitted_at).getTime()) {
      return (a.reference_number || "").localeCompare(b.reference_number || "");
    }
    return 0;
  });

  instance.dealloc(scoresPtr, len);
  instance.dealloc(pricesPtr, len);
  instance.dealloc(datesPtr, len);
  instance.dealloc(outIndicesPtr, len);

  return resultOffers;
}
