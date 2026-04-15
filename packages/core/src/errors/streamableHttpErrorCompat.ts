import { deprecate } from '../util/deprecate.js';

/**
 * @deprecated v1-compat shim. v2 no longer throws a dedicated `StreamableHTTPError`;
 * client transports throw {@linkcode SdkError} with a `SdkErrorCode.ClientHttp*` code
 * and the HTTP status under `data.status`. This shim preserves the v1 shape
 * (`code` is the HTTP status number) so existing `instanceof StreamableHTTPError`
 * and `.code` checks compile. It is not thrown by v2 internals. Removed in v3.
 */
export class StreamableHTTPError extends Error {
    constructor(
        public readonly code: number,
        message?: string
    ) {
        super(message ?? `HTTP ${code}`);
        this.name = 'StreamableHTTPError';
        deprecate(
            'StreamableHTTPError',
            'StreamableHTTPError is removed in v2; catch SdkError with a SdkErrorCode.ClientHttp* code instead.'
        );
    }
}
