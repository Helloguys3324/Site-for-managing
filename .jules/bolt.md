## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2025-02-02 - WASM Optimization
**Learning:** Batching WASM calls from JS provides significantly better performance over multiple individual calls inside a loop. This avoids the overhead of context switching and memory allocation between JS and WASM. We implemented `calculate_wsm_scores_batch` to achieve this.
**Action:** When implementing WASM modules that perform calculations on an array of objects, prioritize creating a batched API point to minimize boundary crossing.

## 2025-02-02 - Rust Optimization
**Learning:** For outlier detection using IQR, computing Q1 and Q3 via `select_nth_unstable_by` avoids O(N log N) complete sorting overhead, optimizing it to O(N).
**Action:** Always favor algorithms with lower big-O time complexity where possible, especially in high-load endpoints and WASM optimizations. Use standard library selection tools rather than full sorts for order statistics.
