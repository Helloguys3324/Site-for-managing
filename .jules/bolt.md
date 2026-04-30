## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-04-27 - Batching WASM operations for peak efficiency
**Learning:** Crossing the JavaScript/WebAssembly boundary repeatedly in a loop is expensive and degrades performance. Grouping related WASM operations into a single batch function within Rust drastically mitigates this overhead.
**Action:** When working with WASM functions that process an array of records (e.g. evaluating multiple offers), provide a batch-processing entry point (like `calculate_wsm_scores_batch`) inside the Rust engine, rather than processing them individually using `Promise.all` via JavaScript map.

## 2026-04-27 - Fast quartile selection with quickselect in Rust
**Learning:** Computing quartiles in anomaly detection algorithms does not require full array sorting (`O(N log N)`). Quickselect algorithms can partition arrays and select the Nth element in `O(N)` average time.
**Action:** When calculating quartiles (Q1, Q3) or medians in Rust for statistics, use the `[T]::select_nth_unstable_by` method to optimize performance instead of `sort_by`.
