## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-05-04 - O(N^2) Performance Degradation with Array.filter inside Array.map
**Learning:** Using `Array.prototype.filter` inside `Array.prototype.map` creates an O(N^2) time complexity, which scales poorly when processing lists of items like offers and scores. This bottleneck occurred during WSM score calculation and anomaly mapping.
**Action:** Always avoid `filter` inside `map`. Instead, construct an O(1) lookup Map or Record first, then iterate. For parallel mappings over the same filtered array, pre-compute the filtered array (`validOffers`) once.
