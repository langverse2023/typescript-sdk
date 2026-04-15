---
'@modelcontextprotocol/server': patch
---

Add deprecated `@modelcontextprotocol/server/zod-schemas` subpath for v1 compatibility

Re-exports the internal `*Schema` Zod constants (e.g. `CallToolRequestSchema`, `JSONRPCMessageSchema`) so v1 code that imported them from `@modelcontextprotocol/sdk/types.js` can be pointed at a single subpath. These schemas remain an internal implementation detail; their Zod major version is not covered by semver. The subpath will be removed in v3.
