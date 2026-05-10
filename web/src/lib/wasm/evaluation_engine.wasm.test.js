import { describe, it, expect } from 'vitest';
import {
  calculateWsmScoreWasm,
  calculateWsmScoresBatchWasm,
  detectAbnormallyLowWasm,
  rankOffersWasm
} from './evaluation_engine.js';

describe('evaluation_engine WASM', () => {
  it('calculates WSM score correctly', async () => {
    const scores = [
      { score: 8, max_score: 10, weight: 0.5 },
      { score: 5, max_score: 5, weight: 0.5 },
    ];
    const score = await calculateWsmScoreWasm(scores);
    // (8/10 * 0.5) + (5/5 * 0.5) = 0.4 + 0.5 = 0.9 => 90
    expect(score).toBe(90);
  });

  it('calculates WSM batch scores correctly', async () => {
    const scoresArray = [
      [
        { score: 8, max_score: 10, weight: 0.5 },
        { score: 5, max_score: 5, weight: 0.5 },
      ],
      [
        { score: 10, max_score: 10, weight: 0.5 },
        { score: 0, max_score: 5, weight: 0.5 },
      ]
    ];
    const scores = await calculateWsmScoresBatchWasm(scoresArray);
    expect(scores).toEqual([90, 50]);
  });

  it('handles empty scores arrays safely', async () => {
    const score = await calculateWsmScoreWasm([]);
    expect(score).toBe(0);

    const batchScores = await calculateWsmScoresBatchWasm([[], [{ score: 5, max_score: 5, weight: 1 }]]);
    expect(batchScores).toEqual([null, 100]);
  });

  it('handles zero max_score safely', async () => {
    const scores = [
      { score: 8, max_score: 0, weight: 0.5 }
    ];
    const score = await calculateWsmScoreWasm(scores);
    expect(score).toBeNull();
  });

  it('detects abnormally low prices correctly', async () => {
    const prices = [100, 105, 110, 120, 20];
    const indices = await detectAbnormallyLowWasm(prices, 1.5);
    // 20 should be flagged
    expect(indices).toEqual([4]);
  });

  it('handles short prices arrays safely', async () => {
    const prices = [100, 20];
    const indices = await detectAbnormallyLowWasm(prices, 1.5);
    expect(indices).toEqual([]);
  });

  it('ranks offers correctly', async () => {
    const offers = [
      { id: 1, total_score: 80, total_price: 100, submitted_at: '2023-01-01' },
      { id: 2, total_score: 90, total_price: 150, submitted_at: '2023-01-02' },
      { id: 3, total_score: 90, total_price: 100, submitted_at: '2023-01-03' },
    ];
    const ranked = await rankOffersWasm(offers);

    expect(ranked[0].id).toBe(3); // 90 score, 100 price
    expect(ranked[1].id).toBe(2); // 90 score, 150 price
    expect(ranked[2].id).toBe(1); // 80 score
  });

  it('ranks tiebreakers correctly', async () => {
    const offers = [
      { id: 1, total_score: 90, total_price: 100, submitted_at: '2023-01-01', reference_number: 'B' },
      { id: 2, total_score: 90, total_price: 100, submitted_at: '2023-01-01', reference_number: 'A' },
    ];
    const ranked = await rankOffersWasm(offers);

    expect(ranked[0].id).toBe(2); // Reference number 'A' comes first
    expect(ranked[1].id).toBe(1);
  });
});
