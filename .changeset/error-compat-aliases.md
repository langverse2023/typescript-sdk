---
'@modelcontextprotocol/core': patch
---

Add v1-compat error aliases: `McpError`/`ErrorCode` (→ `ProtocolError`/`ProtocolErrorCode`), deprecated `OAuthError.errorCode` getter (→ `.code`), and the 17 legacy OAuth error subclasses (`InvalidTokenError`, `ServerError`, …) as thin deprecated wrappers around `OAuthError` + `OAuthErrorCode`.
