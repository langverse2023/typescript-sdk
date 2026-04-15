/**
 * @deprecated These Zod schema constants are exported for v1 source compatibility
 * only. They are an internal implementation detail and their Zod major version is
 * NOT covered by semver. For runtime validation of spec types, use
 * {@linkcode specTypeSchema} / {@linkcode isSpecType} from the main entry instead.
 * This subpath will be removed in v3.
 */
export {
    IdJagTokenExchangeResponseSchema,
    OAuthClientInformationFullSchema,
    OAuthClientInformationSchema,
    OAuthClientMetadataSchema,
    OAuthClientRegistrationErrorSchema,
    OAuthErrorResponseSchema,
    OAuthMetadataSchema,
    OAuthProtectedResourceMetadataSchema,
    OAuthTokenRevocationRequestSchema,
    OAuthTokensSchema,
    OpenIdProviderDiscoveryMetadataSchema,
    OpenIdProviderMetadataSchema,
    OptionalSafeUrlSchema,
    SafeUrlSchema
} from '@modelcontextprotocol/core';
export * from '@modelcontextprotocol/core/schemas';
export {
    /** @deprecated Use {@linkcode JSONRPCErrorResponseSchema}. Removed in v3. */
    JSONRPCErrorResponseSchema as JSONRPCErrorSchema
} from '@modelcontextprotocol/core/schemas';
