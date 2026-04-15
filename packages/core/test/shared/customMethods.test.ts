import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import type { BaseContext, ProtocolSpec, SpecRequests } from '../../src/shared/protocol.js';
import { Protocol } from '../../src/shared/protocol.js';
import type { StandardSchemaV1 } from '../../src/util/standardSchema.js';
import { InMemoryTransport } from '../../src/util/inMemory.js';

async function makePair() {
    const [t1, t2] = InMemoryTransport.createLinkedPair();
    const a = new Protocol();
    const b = new Protocol();
    await a.connect(t1);
    await b.connect(t2);
    return { a, b };
}

describe('Protocol — concrete and role-agnostic', () => {
    it('can be instantiated directly', () => {
        const p = new Protocol();
        expect(p).toBeInstanceOf(Protocol);
        expect(p.transport).toBeUndefined();
    });

    it('connects, exchanges ping, and closes', async () => {
        const { a, b } = await makePair();
        await expect(a.request({ method: 'ping' })).resolves.toEqual({});
        await a.close();
        await b.close();
    });
});

describe('setRequestHandler — three-arg paramsSchema form', () => {
    it('round-trips a custom request with validated params', async () => {
        const { a, b } = await makePair();
        b.setRequestHandler('acme/echo', z.object({ msg: z.string() }), params => ({ reply: params.msg.toUpperCase() }));
        const result = await a.request('acme/echo', { msg: 'hi' }, z.object({ reply: z.string() }));
        expect(result).toEqual({ reply: 'HI' });
    });

    it('rejects invalid params with InvalidParams', async () => {
        const { a, b } = await makePair();
        b.setRequestHandler('acme/echo', z.object({ msg: z.string() }), p => ({ reply: p.msg }));
        await expect(a.request('acme/echo', { msg: 42 } as never, z.object({ reply: z.string() }))).rejects.toThrow(
            /Invalid params for acme\/echo/
        );
    });

    it('normalizes absent params to {} and strips _meta', async () => {
        const { a, b } = await makePair();
        let seen: unknown;
        b.setRequestHandler('acme/noop', z.object({}).strict(), p => {
            seen = p;
            return {};
        });
        await a.request('acme/noop', undefined, z.object({}));
        expect(seen).toEqual({});
    });

    it('passes ctx (signal) to the handler', async () => {
        const { a, b } = await makePair();
        let ctx: BaseContext | undefined;
        b.setRequestHandler('acme/ctx', z.object({}), (_p, c) => {
            ctx = c;
            return {};
        });
        await a.request('acme/ctx', {}, z.object({}));
        expect(ctx?.mcpReq.signal).toBeInstanceOf(AbortSignal);
    });

    it('removeRequestHandler works for any method string', async () => {
        const { a, b } = await makePair();
        b.setRequestHandler('acme/tmp', z.object({}), () => ({}));
        await expect(a.request('acme/tmp', {}, z.object({}))).resolves.toEqual({});
        b.removeRequestHandler('acme/tmp');
        await expect(a.request('acme/tmp', {}, z.object({}))).rejects.toThrow(/Method not found/);
    });

    it('two-arg spec-method form still works on bare Protocol', async () => {
        const { a, b } = await makePair();
        let pinged = false;
        b.setRequestHandler('ping', () => {
            pinged = true;
            return {};
        });
        await a.request({ method: 'ping' });
        expect(pinged).toBe(true);
    });
});

describe('setNotificationHandler — three-arg paramsSchema form', () => {
    it('receives a custom notification', async () => {
        const { a, b } = await makePair();
        const received: unknown[] = [];
        b.setNotificationHandler('acme/tick', z.object({ n: z.number() }), p => {
            received.push(p);
        });
        await a.notifyCustom('acme/tick', { n: 1 });
        await a.notifyCustom('acme/tick', { n: 2 });
        await new Promise(r => setTimeout(r, 0));
        expect(received).toEqual([{ n: 1 }, { n: 2 }]);
    });

    it('object-form notification still works', async () => {
        const { a, b } = await makePair();
        let got = false;
        b.setNotificationHandler('notifications/initialized', () => {
            got = true;
        });
        await a.notification({ method: 'notifications/initialized' });
        await new Promise(r => setTimeout(r, 0));
        expect(got).toBe(true);
    });
});

describe('ProtocolSpec typing', () => {
    type AppSpec = {
        requests: {
            'ui/open-link': { params: { url: string }; result: { opened: boolean } };
            'tools/call': { params: { name: string; arguments?: Record<string, unknown> }; result: Record<string, unknown> };
        };
        notifications: {
            'ui/size-changed': { params: { width: number; height: number } };
        };
    };

    type _Assert<T extends true> = T;
    type _Eq<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
    type _t1 = _Assert<_Eq<SpecRequests<AppSpec>, 'ui/open-link' | 'tools/call'>>;
    type _t2 = _Assert<_Eq<SpecRequests<ProtocolSpec>, never>>;
    void (undefined as unknown as [_t1, _t2]);

    it('typed overloads infer params/result from S; string fallback still works', async () => {
        const [t1, t2] = InMemoryTransport.createLinkedPair();
        const app = new Protocol<AppSpec>();
        const host = new Protocol<AppSpec>();
        await app.connect(t1);
        await host.connect(t2);

        host.setRequestHandler('ui/open-link', z.object({ url: z.string() }), p => {
            const _p: { url: string } = p;
            void _p;
            return { opened: true };
        });
        const r1 = await app.request('ui/open-link', { url: 'https://x' }, z.object({ opened: z.boolean() }));
        const _r1: { opened: boolean } = r1;
        void _r1;
        expect(r1.opened).toBe(true);

        host.setRequestHandler('not/in-spec', z.object({ n: z.number() }), p => ({ doubled: p.n * 2 }));
        const r2 = await app.request('not/in-spec', { n: 3 }, z.object({ doubled: z.number() }));
        expect(r2.doubled).toBe(6);

        const bare = new Protocol();
        const peer = new Protocol();
        const [t3, t4] = InMemoryTransport.createLinkedPair();
        await bare.connect(t3);
        await peer.connect(t4);
        peer.setRequestHandler('anything', z.object({}), () => ({ ok: true }));
        const r3 = await bare.request('anything', {}, z.object({ ok: z.boolean() }));
        expect(r3.ok).toBe(true);
    });

    it('Protocol<AppSpec> instantiates and routes ui/* alongside spec-shaped methods', async () => {
        const [t1, t2] = InMemoryTransport.createLinkedPair();
        const app = new Protocol<AppSpec>();
        const host = new Protocol<AppSpec>();
        await app.connect(t1);
        await host.connect(t2);

        host.setRequestHandler('ui/open-link', z.object({ url: z.string() }), params => {
            const _typed: string = params.url;
            void _typed;
            return { opened: true };
        });
        const r = await app.request('ui/open-link', { url: 'https://x' }, z.object({ opened: z.boolean() }));
        expect(r.opened).toBe(true);

        let size: { width: number; height: number } | undefined;
        host.setNotificationHandler('ui/size-changed', z.object({ width: z.number(), height: z.number() }), p => {
            size = p;
        });
        await app.notifyCustom('ui/size-changed', { width: 800, height: 600 });
        await new Promise(r => setTimeout(r, 0));
        expect(size).toEqual({ width: 800, height: 600 });
    });

    it('spec-shaped methods (tools/call) work without role enforcement', async () => {
        const [t1, t2] = InMemoryTransport.createLinkedPair();
        const app = new Protocol<AppSpec>();
        const host = new Protocol<AppSpec>();
        await app.connect(t1);
        await host.connect(t2);

        host.setRequestHandler(
            'tools/call',
            z.object({ name: z.string(), arguments: z.record(z.string(), z.unknown()).optional() }),
            p => ({ content: [{ type: 'text', text: `called ${p.name}` }] })
        );
        const r = await app.request('tools/call', { name: 'weather' }, z.object({ content: z.array(z.unknown()) }));
        expect(r.content).toHaveLength(1);
    });
});

describe('non-Zod StandardSchemaV1', () => {
    function makeStandardSchema<T>(check: (v: unknown) => v is T): StandardSchemaV1<T> {
        return {
            '~standard': {
                version: 1 as const,
                vendor: 'test',
                types: undefined as unknown as { input: T; output: T },
                validate: (v: unknown) => (check(v) ? { value: v } : { issues: [{ message: 'invalid', path: [] }] })
            }
        };
    }

    it('accepts a hand-rolled StandardSchemaV1', async () => {
        const { a, b } = await makePair();
        type Params = { n: number };
        const Params = makeStandardSchema<Params>((v): v is Params => typeof (v as Params)?.n === 'number');
        const Result = makeStandardSchema<{ doubled: number }>(
            (v): v is { doubled: number } => typeof (v as { doubled: number })?.doubled === 'number'
        );
        b.setRequestHandler('acme/double', Params, (p: Params) => ({ doubled: p.n * 2 }));
        const r = await a.request('acme/double', { n: 21 }, Result);
        expect(r.doubled).toBe(42);
    });

    it('typed-S overload types handler from passed schema, not S (regression)', () => {
        type Spec = { requests: { 'x/y': { params: { a: string; b: string }; result: { ok: boolean } } } };
        const p = new Protocol<Spec>();
        const Narrow = z.object({ a: z.string() });
        p.setRequestHandler('x/y', Narrow, params => {
            const _a: string = params.a;
            // @ts-expect-error -- params is SchemaOutput<Narrow>, has no 'b' even though Spec does
            const _b: string = params.b;
            void _a;
            void _b;
            return { ok: true };
        });
    });
});

describe('notification() mock-assignability', () => {
    it('single-signature notification() is assignable from a simple mock (compile-time check)', () => {
        const p = new Protocol();
        // The point of this test is that the next line typechecks. If notification() were
        // overloaded, TS would require the mock to match the intersection of all overloads
        // and this assignment would fail (the fastmcp regression).
        p.notification = async (_n: { method: string }) => {};
        expect(typeof p.notification).toBe('function');
    });

    it('notifyCustom validates params when paramsSchema is provided', async () => {
        const { a, b } = await makePair();
        const received: unknown[] = [];
        b.setNotificationHandler('acme/v', z.object({ n: z.number() }), p => {
            received.push(p);
        });
        await a.notifyCustom('acme/v', { n: 1 }, { paramsSchema: z.object({ n: z.number() }) });
        await expect(a.notifyCustom('acme/v', { n: 'bad' }, { paramsSchema: z.object({ n: z.number() }) })).rejects.toThrow();
        await new Promise(r => setTimeout(r, 0));
        expect(received).toEqual([{ n: 1 }]);
    });
});
