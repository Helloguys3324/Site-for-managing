## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2024-05-18 - Avoid `.filter` inside `.map` for data grouping (O(N^2))
**Learning:** Found an O(N*M) performance bottleneck in the evaluation API where `scores.filter(s => s.offer_id === offer.id)` was called inside `offers.map()`. Furthermore, an inline `.filter` was repeatedly executed on an array lookup for `anomalyIndices`.
**Action:** Use a `Map` to index relationships beforehand (O(N+M)) rather than filtering repeatedly. Also pre-calculate inner array filter lookups (`pricedOffers` cache).
