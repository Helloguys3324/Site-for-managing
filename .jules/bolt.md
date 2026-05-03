## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-05-03 - Optimization of Evaluation Algorithms
**Learning:** O(N^2) JS Array methods and frequent JS-to-WASM calls drastically degrade performance. Rust's quickselect effectively solves quartiles calculations in O(N).
**Action:** When implementing mathematical scoring systems, use Maps for groupings in JS, flat batch arrays for WASM inputs, and unstable quickselects rather than sorting for IQR anomalies.
