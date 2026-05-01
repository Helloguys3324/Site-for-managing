## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\u003c')`.

## 2026-04-27 - WASM Anomaly Detection Bottleneck
**Learning:** Computing quartiles using full array sorting (`sorted.sort_by`) is O(N log N) which is unnecessary when computing just the 25th and 75th percentiles.
**Action:** Use Rust's `select_nth_unstable_by` (Quickselect algorithm) which achieves O(N) complexity for percentile/quartile extraction. This is especially impactful for large datasets in WebAssembly modules like the one used for anomaly detection here.
