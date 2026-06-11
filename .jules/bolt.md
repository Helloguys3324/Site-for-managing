## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2024-05-02 - Optimize Array lookups in React loops
 **Learning:** Using `Array.find()` inside a `.map()` during a React render creates an O(N^2) or O(N^3) time complexity bottleneck which severely degrades performance on larger lists.
 **Action:** Pre-construct a JS `Map` (hashmap) before the `.map()` loop, utilizing an IIFE `(() => { const map = new Map(...); return (...) })()` to safely scope it if inside JSX. This reduces complexity to O(N).
