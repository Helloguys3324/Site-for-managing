## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.

## 2026-04-27 - O(N*M) API Route Performance
**Learning:** In standard node route endpoints, doing repeated Array.filter() inside map() or Promise.all(map()) can lead to O(N*M) performance bottlenecks and cause blocking for high payloads. We should pre-compute Maps when processing database responses.
**Action:** When working on APIs involving multiple sets of elements to iterate and match on foreign keys, always group child entities using `Map` instead of nesting `.filter()`.
