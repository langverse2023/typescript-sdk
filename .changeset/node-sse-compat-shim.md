---
'@modelcontextprotocol/node': patch
---

Restore the legacy `SSEServerTransport` under the `@modelcontextprotocol/node/sse` subpath as a deprecated v1-compat shim. Existing servers using the HTTP+SSE transport can upgrade without code changes; a one-time deprecation warning points to `NodeStreamableHTTPServerTransport`.
