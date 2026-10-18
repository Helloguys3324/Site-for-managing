## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-04-27 - O(N^2) Bottlenecks in Evaluation API
**Learning:** Found an (N^2)$ issue inside `web/src/app/api/evaluation/route.js` where array mapping operations (`anomalyIndices.map` and `offers.map`) redundantly execute nested array filters (`offers.filter` and `scores.filter`). This creates a significant algorithmic bottleneck for heavy tender evaluation processes involving many offers.
**Action:** Always pre-compute filtered data structures or construct (1)$ Hash Map/Records prior to  looping.
## 2026-04-27 - O(N^2) Bottlenecks in Evaluation API
**Learning:** Found an O(N^2) issue inside web/src/app/api/evaluation/route.js where array mapping operations redundantly execute nested array filters (offers.filter and scores.filter). This creates a significant algorithmic bottleneck for heavy tender evaluation processes involving many offers.
**Action:** Always pre-compute filtered data structures or construct O(1) Hash Map/Records prior to .map() looping.
