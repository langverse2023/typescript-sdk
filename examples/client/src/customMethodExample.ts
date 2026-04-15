#!/usr/bin/env node
/**
 * Demonstrates calling a vendor method via the three-arg `client.request(method, params, resultSchema)`
 * overload and registering a vendor notification handler with the three-arg `setNotificationHandler`
 * overload.
 *
 * Pair with: examples/server/src/customMethodExample.ts (which contains the in-memory pair).
 */

import { Client, InMemoryTransport, Protocol } from '@modelcontextprotocol/client';
import { z } from 'zod';

const SearchParams = z.object({ query: z.string() });
const SearchResult = z.object({ hits: z.array(z.string()) });
const ProgressParams = z.object({ stage: z.string(), pct: z.number() });

async function main() {
    const peer = new Protocol();
    peer.setRequestHandler('acme/search', SearchParams, async p => {
        await peer.notifyCustom('acme/searchProgress', { stage: 'started', pct: 0 }, { paramsSchema: ProgressParams });
        await peer.notifyCustom('acme/searchProgress', { stage: 'done', pct: 100 }, { paramsSchema: ProgressParams });
        return { hits: [p.query, p.query + '-2'] };
    });
    // The bare Protocol must respond to MCP initialize so Client.connect() completes.
    peer.setRequestHandler('initialize', req => ({
        protocolVersion: req.params.protocolVersion,
        capabilities: {},
        serverInfo: { name: 'peer', version: '1.0.0' }
    }));

    const client = new Client({ name: 'c', version: '1.0.0' }, { capabilities: {} });
    client.setNotificationHandler('acme/searchProgress', ProgressParams, p => {
        console.log(`[client] progress: ${p.stage} ${p.pct}%`);
    });

    const [t1, t2] = InMemoryTransport.createLinkedPair();
    await peer.connect(t2);
    await client.connect(t1);

    const r = await client.request('acme/search', { query: 'widgets' }, SearchResult);
    console.log('[client] hits=' + JSON.stringify(r.hits));

    await client.close();
    await peer.close();
}

await main();
