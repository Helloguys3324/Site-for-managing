## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-04-28 - O(N*M) nested loop optimization in evaluation logic
**Learning:** Found an (N \times M)$ nested loop bottleneck in `api/evaluation/route.js` where `scores.filter()` was called inside `offers.map()`.
**Action:** Replace nested array `.filter()` operations inside `.map()` loops with a single pass that groups items into a Hash Map (`Map`), turning (N \times M)$ lookup into (N+M)$.
