---
'@modelcontextprotocol/core': patch
'@modelcontextprotocol/client': patch
'@modelcontextprotocol/server': patch
---

Add deprecated v1 type aliases to the public API surface for smoother migration: `ResourceTemplate` (→ `ResourceTemplateType`), `IsomorphicHeaders` (→ `Headers`), and `RequestInfo` (→ `Request`). `FetchLike` retains its v1 name. All aliases are `@deprecated` and will be removed in v3.
