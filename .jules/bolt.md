## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2024-05-18 - Optimize array iteration in rendering

**Learning:** Nested array `.find()` inside `.map()` loops degrades performance to O(N^2) or worse during React component rendering and API data aggregation.

**Action:** Whenever iterating over an array to display elements or compute aggregated data, construct an O(1) hash map or `Map` of lookup data (like scores by offer ID) *before* entering the main `map()` loop to achieve O(N + M) complexity. Use IIFEs (Immediately Invoked Function Expressions) inside JSX if necessary to declare these Maps cleanly.
