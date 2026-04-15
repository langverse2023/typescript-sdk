/**
 * v1-compat: deprecated OAuth error subclasses.
 *
 * v1 shipped one `Error` subclass per OAuth error code (e.g. `InvalidTokenError`).
 * v2 consolidated these into a single {@link OAuthError} + {@link OAuthErrorCode} enum.
 * These thin wrappers preserve `throw new InvalidTokenError(msg)` and `instanceof`
 * patterns from v1, emit a one-time deprecation warning on construction, and set
 * `.code` to the matching enum value.
 *
 * Remove in v3.
 */

import { OAuthError, OAuthErrorCode } from '../auth/errors.js';
import { deprecate } from '../util/deprecate.js';

type OAuthErrorSubclass = {
    new (message: string, errorUri?: string): OAuthError;
    /** @deprecated Use the instance `.code` property. */
    errorCode: string;
};

function sub(code: OAuthErrorCode, name: string): OAuthErrorSubclass {
    return class extends OAuthError {
        static errorCode = code as string;
        constructor(message: string, errorUri?: string) {
            deprecate(`OAuthError:${name}`, `${name} is deprecated; use \`new OAuthError('${code}', ...)\`. Removed in v3.`);
            super(code, message, errorUri);
            this.name = name;
        }
    };
}

/* eslint-disable @typescript-eslint/naming-convention */

/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidRequest, ...)`. Removed in v3. */
export const InvalidRequestError = sub(OAuthErrorCode.InvalidRequest, 'InvalidRequestError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidClient, ...)`. Removed in v3. */
export const InvalidClientError = sub(OAuthErrorCode.InvalidClient, 'InvalidClientError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidGrant, ...)`. Removed in v3. */
export const InvalidGrantError = sub(OAuthErrorCode.InvalidGrant, 'InvalidGrantError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.UnauthorizedClient, ...)`. Removed in v3. */
export const UnauthorizedClientError = sub(OAuthErrorCode.UnauthorizedClient, 'UnauthorizedClientError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.UnsupportedGrantType, ...)`. Removed in v3. */
export const UnsupportedGrantTypeError = sub(OAuthErrorCode.UnsupportedGrantType, 'UnsupportedGrantTypeError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidScope, ...)`. Removed in v3. */
export const InvalidScopeError = sub(OAuthErrorCode.InvalidScope, 'InvalidScopeError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.AccessDenied, ...)`. Removed in v3. */
export const AccessDeniedError = sub(OAuthErrorCode.AccessDenied, 'AccessDeniedError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.ServerError, ...)`. Removed in v3. */
export const ServerError = sub(OAuthErrorCode.ServerError, 'ServerError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.TemporarilyUnavailable, ...)`. Removed in v3. */
export const TemporarilyUnavailableError = sub(OAuthErrorCode.TemporarilyUnavailable, 'TemporarilyUnavailableError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.UnsupportedResponseType, ...)`. Removed in v3. */
export const UnsupportedResponseTypeError = sub(OAuthErrorCode.UnsupportedResponseType, 'UnsupportedResponseTypeError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.UnsupportedTokenType, ...)`. Removed in v3. */
export const UnsupportedTokenTypeError = sub(OAuthErrorCode.UnsupportedTokenType, 'UnsupportedTokenTypeError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidToken, ...)`. Removed in v3. */
export const InvalidTokenError = sub(OAuthErrorCode.InvalidToken, 'InvalidTokenError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.MethodNotAllowed, ...)`. Removed in v3. */
export const MethodNotAllowedError = sub(OAuthErrorCode.MethodNotAllowed, 'MethodNotAllowedError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.TooManyRequests, ...)`. Removed in v3. */
export const TooManyRequestsError = sub(OAuthErrorCode.TooManyRequests, 'TooManyRequestsError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidClientMetadata, ...)`. Removed in v3. */
export const InvalidClientMetadataError = sub(OAuthErrorCode.InvalidClientMetadata, 'InvalidClientMetadataError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InsufficientScope, ...)`. Removed in v3. */
export const InsufficientScopeError = sub(OAuthErrorCode.InsufficientScope, 'InsufficientScopeError');
/** @deprecated Use `new OAuthError(OAuthErrorCode.InvalidTarget, ...)`. Removed in v3. */
export const InvalidTargetError = sub(OAuthErrorCode.InvalidTarget, 'InvalidTargetError');

/**
 * @deprecated Construct {@link OAuthError} directly with a custom code string. Removed in v3.
 *
 * v1 pattern was `class MyErr extends CustomOAuthError { static errorCode = 'my_code' }`;
 * this wrapper preserves that by reading `static errorCode` from the concrete subclass.
 */
export class CustomOAuthError extends OAuthError {
    static errorCode: string;
    constructor(message: string, errorUri?: string) {
        deprecate('OAuthError:CustomOAuthError', 'CustomOAuthError is deprecated; extend OAuthError directly. Removed in v3.');
        super((new.target as typeof CustomOAuthError).errorCode, message, errorUri);
    }
}
