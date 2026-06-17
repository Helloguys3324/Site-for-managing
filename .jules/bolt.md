## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.

## 2026-05-08 - O(N^2) Performance Bottleneck in JS Array `.filter` inside `.map`
**Learning:** Found an anti-pattern in `web/src/app/api/evaluation/route.js` where `.filter` was being used to lookup relational data inside an array `.map()` iteration (`offers.map(offer => { const offerScores = scores.filter(s => s.offer_id === offer.id); ... })`). This causes an O(N * M) performance degradation that scales poorly with larger datasets.
**Action:** Replace `Array.prototype.filter` or `Array.prototype.find` inside loops by pre-computing an O(1) lookup Map (e.g. `const scoresByOffer = new Map()`) before iterating over the primary array.
