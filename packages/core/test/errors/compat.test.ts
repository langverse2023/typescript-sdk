import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    ErrorCode,
    InvalidTokenError,
    McpError,
    OAuthError,
    OAuthErrorCode,
    ProtocolError,
    ProtocolErrorCode,
    SdkErrorCode
} from '../../src/exports/public/index.js';
import { CustomOAuthError, ServerError } from '../../src/errors/oauthErrorsCompat.js';
import { _resetDeprecationWarnings } from '../../src/util/deprecate.js';

describe('v1-compat error aliases', () => {
    afterEach(() => _resetDeprecationWarnings());

    it('McpError / ErrorCode alias ProtocolError / ProtocolErrorCode (+ ConnectionClosed/RequestTimeout from SdkErrorCode)', () => {
        expect(McpError).toBe(ProtocolError);
        expect(ErrorCode.InvalidParams).toBe(ProtocolErrorCode.InvalidParams);
        expect(ErrorCode.ConnectionClosed).toBe(SdkErrorCode.ConnectionClosed);
        expect(ErrorCode.RequestTimeout).toBe(SdkErrorCode.RequestTimeout);
        const e = new McpError(ErrorCode.InvalidParams, 'x');
        expect(e).toBeInstanceOf(ProtocolError);
        expect(e.code).toBe(ProtocolErrorCode.InvalidParams);
    });

    it('OAuthError.errorCode getter returns .code and warns once', () => {
        const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const e = new OAuthError(OAuthErrorCode.InvalidToken, 'bad');
        expect(e.errorCode).toBe(OAuthErrorCode.InvalidToken);
        expect(e.errorCode).toBe('invalid_token'); // second access
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls[0]![0]).toContain('errorCode');
        spy.mockRestore();
    });

    it('InvalidTokenError is an OAuthError with .code = InvalidToken and warns once', () => {
        const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const e = new InvalidTokenError('expired');
        expect(e).toBeInstanceOf(OAuthError);
        expect(e.code).toBe(OAuthErrorCode.InvalidToken);
        expect(e.message).toBe('expired');
        // second construction — same key, no extra warn
        new InvalidTokenError('again');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls[0]![0]).toContain('InvalidTokenError');
        spy.mockRestore();
    });

    it('subclass static errorCode and toResponseObject() match v1 wire format', () => {
        const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(ServerError.errorCode).toBe('server_error');
        const e = new ServerError('boom');
        expect(e.toResponseObject()).toEqual({ error: 'server_error', error_description: 'boom' });
        spy.mockRestore();
    });

    it('CustomOAuthError reads static errorCode from concrete subclass', () => {
        const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        class MyError extends CustomOAuthError {
            static override errorCode = 'my_custom_code';
        }
        const e = new MyError('nope');
        expect(e).toBeInstanceOf(OAuthError);
        expect(e.code).toBe('my_custom_code');
        spy.mockRestore();
    });
});
