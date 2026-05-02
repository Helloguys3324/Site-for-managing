## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-05-02 - Array.prototype.find inside Array.prototype.map leads to O(N^2)
**Learning:** In React components (like RankingTable.jsx, ScoringForm.jsx, and evaluate/page.jsx), using `.find()` inside a `.map()` iteration over criteria array to look up existing scores results in O(M * N) time complexity.
**Action:** Always pre-compute a lookup `Map` (or Record) before the `.map()` loop to achieve O(1) lookups, turning the complexity into O(M + N).
