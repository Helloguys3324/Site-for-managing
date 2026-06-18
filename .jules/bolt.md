## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
\n## 2026-05-04 - JS-WASM Boundary and O(N^2) Array Traversal Optimization\n**Learning:** High overhead crossing the JS-WASM boundary in loops can severely impact performance. Additionally, nested  inside array  creates hidden  complexity.\n**Action:** Use 1D flattened arrays and pass lengths into a batched Rust function to minimize WASM call count. Convert  nested array iterations into  by pre-calculating hash maps/dictionaries for grouping data.

## 2026-05-04 - JS-WASM Boundary and O(N^2) Array Traversal Optimization
**Learning:** High overhead crossing the JS-WASM boundary in loops can severely impact performance. Additionally, nested `.filter` inside array `.map` creates hidden `O(N^2)` complexity.
**Action:** Use 1D flattened arrays and pass lengths into a batched Rust function to minimize WASM call count. Convert `O(N^2)` nested array iterations into `O(N)` by pre-calculating hash maps/dictionaries for grouping data.
