## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2026-05-03 - O(N^2) in Array map operations
**Learning:** Avoid using array filtering inside .map() loops, as it leads to O(N^2) complexity. When doing this over arrays with 10s to 100s of items, the latency impact grows quadratically.
**Action:** Use lookup Maps (O(1)) for joining related arrays and pre-filter source arrays before mapping when indices need to align.
