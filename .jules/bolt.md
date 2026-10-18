## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-05-02 - WASM Optimization Edge Cases
**Learning:** When using custom Rust WASM modules in NextJS/Node, the `alloc` bindings inside Rust map `size: usize` to element count using `Vec::<f64>::with_capacity`, which handles the `size * 8` byte multiplication correctly. Passing raw byte length from JS `instance.alloc` will corrupt heap sizes. Furthermore, always verify array length bounds explicitly (e.g. `if len < 4 return 0;`) before using mathematical array sub-slice selection (like Q1/Q3).
**Action:** When implementing WASM optimization batching, use elements as sizes in `alloc`, and handle empty/small states safely early.
