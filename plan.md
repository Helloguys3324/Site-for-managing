1. *Update Rust WASM engine (`web/evaluation_engine/src/lib.rs`).*
   - Replace O(N log N) `sort_by` with O(N) `select_nth_unstable_by` for quartile calculations in `detect_abnormally_low`. Wait, we need to compute multiple percentiles (Q1 and Q3) so I will calculate the larger index first (`q3_idx`), then the smaller index (`q1_idx`) on the partitioned sub-slice, checking for equality to prevent panics as per memory guidance.
   - Replace `sort_by` with `sort_unstable_by` in `rank_offers`.
   - Add a new `calculate_wsm_scores_batch` function for batched WSM scoring to avoid JS-WASM boundary overhead. The function should receive a flat array of scores, max_scores, and weights, along with an array of lengths denoting how many scores belong to each offer.

2. *Build Rust WASM module.*
   - Compile the rust engine for `wasm32-unknown-unknown` (`cargo build --target wasm32-unknown-unknown --release` inside `web/evaluation_engine`) and copy it to `web/src/lib/wasm/evaluation_engine.wasm`.

3. *Verify Build.*
   - Confirm that the `.wasm` file was successfully created/updated by running `ls -la web/src/lib/wasm/evaluation_engine.wasm` to check the file's presence and modification timestamp.

4. *Update `evaluation_engine.js` wrapper.*
   - Add `calculateWsmScoresBatchWasm` to invoke the new batched WASM method. It will accept an array of arrays of scores, flatten them into 1D arrays, and invoke the WASM method. Use `alloc` for `lengths` array using `Float64Array` as suggested in memory to avoid `alloc_u32` issues, or safely use `alloc_u32`.
   - Export `calculateWsmScoresBatchWasm`.

5. *Optimize evaluation route (`web/src/app/api/evaluation/route.js`).*
   - Avoid O(N^2) `.filter` inside `.map` by extracting `validPriceOffers` once for anomaly detection. Map `anomalyIndices` to `anomalousOfferIds` directly using `validPriceOffers`.
   - Pre-compute a Map of scores grouped by `offer_id` to prevent another O(N^2) `.filter` inside `.map`.
   - Replace the looped `calculateWsmScoreWasm` with a single `calculateWsmScoresBatchWasm` call. Since we grouped by offer_id, we can collect the arrays of scores and send them in a batch.

6. *Verify file changes.*
   - Use `cat` to review the edits made to both `web/src/lib/wasm/evaluation_engine.js` and `web/src/app/api/evaluation/route.js` to ensure the changes are correctly applied.

7. *Run checks and tests.*
   - Run `cargo test` inside `web/evaluation_engine` to ensure Rust logic is sound.
   - Run `bun vitest run` in `web` to ensure web tests pass.
   - Run `bun run react-router typegen && bun x tsc --noEmit` in `web` to ensure type checks pass.

8. *Complete pre-commit steps.*
   - Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.

9. *Submit changes.*
   - Submit the PR formatted as a Bolt performance improvement with title "⚡ Bolt: [performance improvement]" and specific description format.
