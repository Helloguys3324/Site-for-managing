## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.

## 2025-05-09 - [Evaluation Performance O(N^2) to O(N)]
**Learning:** In `web/src/app/api/evaluation/route.js`, there was a performance bottleneck where an O(N^2) nested loop was used: `offers.map(offer => scores.filter(s => s.offer_id === offer.id))`. This degraded performance linearly as the number of offers multiplied. Additionally, `offers.filter` was called repeatedly inside `anomalyIndices.map` for anomaly detection, duplicating filtering work unnecessarily.
**Action:** When filtering a separate dataset (like `scores`) inside a `.map` over another array (`offers`), group the secondary dataset first into an O(1) hash map lookup, and pass that directly during the `.map` iteration. Similarly, cache `filter` operations beforehand if doing them inside a loop.
