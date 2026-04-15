import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { JSONRPCMessage } from '@modelcontextprotocol/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-deprecated
import { _resetSSEDeprecationWarning, SSEServerTransport } from '../src/sse.js';

describe('SSEServerTransport (deprecated compat shim)', () => {
    let httpServer: Server;
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    let transport: SSEServerTransport;
    let baseUrl: string;
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        _resetSSEDeprecationWarning();
        warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(async () => {
        warnSpy.mockRestore();
        await transport?.close().catch(() => {});
        await new Promise<void>(resolve => httpServer?.close(() => resolve()) ?? resolve());
    });

    async function startServer(): Promise<void> {
        await new Promise<void>(resolve => {
            httpServer = createServer((req, res) => {
                if (req.method === 'GET') {
                    // eslint-disable-next-line @typescript-eslint/no-deprecated
                    transport = new SSEServerTransport('/messages', res);
                    void transport.start();
                } else if (req.method === 'POST') {
                    void transport.handlePostMessage(req, res);
                }
            });
            httpServer.listen(0, '127.0.0.1', resolve);
        });
        const { port } = httpServer.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${port}`;
    }

    it('emits a deprecation warning exactly once', async () => {
        await startServer();

        // Open the SSE stream (constructs the first transport)
        const ctrl = new AbortController();
        const ssePromise = fetch(`${baseUrl}/sse`, {
            headers: { Accept: 'text/event-stream' },
            signal: ctrl.signal
        });
        const sseRes = await ssePromise;
        expect(sseRes.status).toBe(200);
        expect(sseRes.headers.get('content-type')).toBe('text/event-stream');

        // Second instantiation on a fake response — should not warn again.
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        new SSEServerTransport('/messages', {
            writeHead: () => ({ end: () => {} }),
            write: () => {},
            on: () => {},
            end: () => {}
        } as never);

        const deprecationCalls = warnSpy.mock.calls.filter((args: unknown[]) =>
            String(args[0]).includes('SSEServerTransport is deprecated')
        );
        expect(deprecationCalls).toHaveLength(1);

        ctrl.abort();
        await sseRes.body?.cancel().catch(() => {});
    });

    it('start() sends endpoint event and handlePostMessage routes JSON-RPC', async () => {
        await startServer();

        const received: JSONRPCMessage[] = [];

        // Open SSE stream and read the endpoint event
        const ctrl = new AbortController();
        const sseRes = await fetch(`${baseUrl}/sse`, {
            headers: { Accept: 'text/event-stream' },
            signal: ctrl.signal
        });
        expect(sseRes.ok).toBe(true);

        transport.onmessage = msg => received.push(msg);

        const reader = sseRes.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        // Read until we see the endpoint event
        while (!buffer.includes('event: endpoint')) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
        }
        expect(buffer).toContain('event: endpoint');
        expect(buffer).toContain(`sessionId=${transport.sessionId}`);

        // POST a JSON-RPC message
        const postRes = await fetch(`${baseUrl}/messages?sessionId=${transport.sessionId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', method: 'ping', id: 1 })
        });
        expect(postRes.status).toBe(202);
        expect(received).toEqual([{ jsonrpc: '2.0', method: 'ping', id: 1 }]);

        // send() writes to the SSE stream
        await transport.send({ jsonrpc: '2.0', id: 1, result: {} });
        while (!buffer.includes('event: message')) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
        }
        expect(buffer).toContain('event: message');
        expect(buffer).toContain('"result":{}');

        ctrl.abort();
        await reader.cancel().catch(() => {});
    });
});
