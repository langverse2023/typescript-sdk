---
'@modelcontextprotocol/core': patch
'@modelcontextprotocol/server': patch
'@modelcontextprotocol/client': patch
---

Export `InMemoryTransport` from the public API surface. It was previously only reachable via internal core paths, despite the migration guide pointing users at it for in-process testing. It is now re-exported by `@modelcontextprotocol/server` and `@modelcontextprotocol/client`.
