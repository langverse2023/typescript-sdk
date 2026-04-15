---
'@modelcontextprotocol/core': patch
---

v1-compat: add deprecated flat-field getters (`signal`, `requestId`, `_meta`, `authInfo`, `sendNotification`, `sendRequest`) on the handler context that forward to the nested `ctx.mcpReq` / `ctx.http` fields, plus the `RequestHandlerExtra` type alias. Allows v1 handler signatures to compile and run unchanged. Removed in v3.
