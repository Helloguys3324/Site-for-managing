## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.

## 2026-05-05 - Avoid O(N^2) filtering inside .map() loops
**Learning:** Found O(N^2) and O(N*M) bottlenecks in array processing where `Array.prototype.filter()` was being called repeatedly inside `Array.prototype.map()`. This caused excessive time complexity and memory allocations for large collections.
**Action:** Always pre-compute filtered arrays or construct O(1) lookup maps (e.g., using `reduce` to group by ID) outside the map loop to reduce time complexity to O(N).
