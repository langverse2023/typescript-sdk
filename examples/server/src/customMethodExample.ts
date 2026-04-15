#!/usr/bin/env node
/**
 * Demonstrates registering vendor-specific JSON-RPC methods directly on a stock `Server`, and
 * calling them from a bare `Protocol` peer (which is role-agnostic and so can act as the client
 * side without depending on the client package).
 */

import { InMemoryTransport, Protocol, Server } from '@modelcontextprotocol/server';
import { z } from 'zod';

const SearchParams = z.object({ query: z.string() });
const SearchResult = z.object({ hits: z.array(z.string()) });
const TickParams = z.object({ n: z.number() });

async function main() {
    const server = new Server({ name: 'custom-method-server', version: '1.0.0' }, { capabilities: {} });

    server.setRequestHandler('acme/search', SearchParams, params => {
        console.log('[server] acme/search query=' + params.query);
        return { hits: [params.query, params.query + '-result'] };
    });

    server.setNotificationHandler('acme/tick', TickParams, p => {
        console.log('[server] acme/tick n=' + p.n);
    });

    const peer = new Protocol();

    const [peerTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    await peer.connect(peerTransport);
    await peer.request({
        method: 'initialize',
        params: { protocolVersion: '2025-11-25', clientInfo: { name: 'peer', version: '1.0.0' }, capabilities: {} }
    });

    const r = await peer.request('acme/search', { query: 'widgets' }, SearchResult);
    console.log('[peer] hits=' + JSON.stringify(r.hits));

    await peer.notifyCustom('acme/tick', { n: 1 });
    await peer.notifyCustom('acme/tick', { n: 2 });

    await peer.close();
    await server.close();
}

await main();
