/* eslint-disable @typescript-eslint/no-deprecated */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { BaseContext, RequestHandlerExtra, ServerContext } from '../../src/shared/protocol.js';
import { Protocol } from '../../src/shared/protocol.js';
import type { Transport } from '../../src/shared/transport.js';
import type { JSONRPCMessage } from '../../src/types/index.js';
import { _resetDeprecationWarnings } from '../../src/util/deprecate.js';

class TestProtocolImpl extends Protocol<BaseContext> {
    protected assertCapabilityForMethod(): void {}
    protected assertNotificationCapability(): void {}
    protected assertRequestHandlerCapability(): void {}
    protected assertTaskCapability(): void {}
    protected assertTaskHandlerCapability(): void {}
    protected buildContext(ctx: BaseContext): BaseContext {
        return ctx;
    }
}

class MockTransport implements Transport {
    onclose?: () => void;
    onerror?: (error: Error) => void;
    onmessage?: (message: unknown) => void;

    async start(): Promise<void> {}
    async close(): Promise<void> {
        this.onclose?.();
    }
    async send(_message: JSONRPCMessage): Promise<void> {}
}

describe('v1-compat: flat ctx.* getters', () => {
    let protocol: Protocol<BaseContext>;
    let transport: MockTransport;
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        _resetDeprecationWarnings();
        warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        protocol = new TestProtocolImpl();
        transport = new MockTransport();
    });

    afterEach(() => {
        warnSpy.mockRestore();
    });

    test('ctx.signal forwards to ctx.mcpReq.signal and warns once', async () => {
        await protocol.connect(transport);

        let captured: BaseContext | undefined;
        const done = new Promise<void>(resolve => {
            protocol.setRequestHandler('ping', (_request, ctx) => {
                captured = ctx;
                resolve();
                return {};
            });
        });

        transport.onmessage?.({ jsonrpc: '2.0', id: 1, method: 'ping', params: {} });
        await done;

        expect(captured).toBeDefined();
        const ctx = captured as BaseContext;

        // Flat getters forward to nested fields
        expect(ctx.signal).toBe(ctx.mcpReq.signal);
        expect(ctx.requestId).toBe(ctx.mcpReq.id);
        expect(ctx._meta).toBe(ctx.mcpReq._meta);
        expect(ctx.authInfo).toBe(ctx.http?.authInfo);
        expect(ctx.sendNotification).toBeTypeOf('function');
        expect(ctx.sendRequest).toBeTypeOf('function');

        // Each key warns once; second access does not re-warn
        const before = warnSpy.mock.calls.length;
        expect(ctx.signal).toBe(ctx.mcpReq.signal);
        expect(warnSpy.mock.calls.length).toBe(before);

        // Exactly one warning per distinct key (6 keys touched above)
        expect(warnSpy).toHaveBeenCalledTimes(6);
        expect(warnSpy.mock.calls[0]?.[0]).toContain('ctx.signal is deprecated');
    });

    test('flat getters are non-enumerable (do not pollute spreads)', async () => {
        await protocol.connect(transport);

        let captured: BaseContext | undefined;
        const done = new Promise<void>(resolve => {
            protocol.setRequestHandler('ping', (_request, ctx) => {
                captured = ctx;
                resolve();
                return {};
            });
        });

        transport.onmessage?.({ jsonrpc: '2.0', id: 2, method: 'ping', params: {} });
        await done;

        const keys = Object.keys(captured as BaseContext);
        expect(keys).not.toContain('signal');
        expect(keys).not.toContain('requestId');
        // Spreading should not trigger the deprecated getter
        void { ...(captured as BaseContext) };
        expect(warnSpy).not.toHaveBeenCalled();
    });

    test('RequestHandlerExtra<R, N> is a ServerContext alias (type-level)', () => {
        // Compile-time assertion: RequestHandlerExtra is assignable to/from ServerContext.
        const check = (ctx: ServerContext): RequestHandlerExtra<unknown, unknown> => ctx;
        void check;
    });
});
