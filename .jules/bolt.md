## 2026-04-27 - Security issue in JSON.stringify embedded in script tags
**Learning:** When embedding `JSON.stringify` directly into a `<script>` tag on the server, the data is vulnerable to XSS if it contains `<`. For example, `</script><script>alert(1)</script>` inside a string field breaks out of the context.
**Action:** Always replace `<` with `\u003c` in serialized JSON injected inside HTML scripts, e.g. `JSON.stringify(data).replace(/</g, '\\u003c')`.
## 2024-05-08 - ESLint Flat Config Missing \n **Learning:** Using `bun x eslint` without an `eslint.config.js` (ESLint v9+) fails in the `web` directory. \n **Action:** Fall back to `node -e "import('./path.js')"` for syntax checks and `tsc` for type checking.
