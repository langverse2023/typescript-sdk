import { describe, expect, expectTypeOf, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-deprecated -- testing the deprecated alias is the point
import { NodeStreamableHTTPServerTransport, StreamableHTTPServerTransport } from '../src/index.js';
import type { EventId, EventStore, StreamId } from '../src/index.js';

describe('v1 compat exports from @modelcontextprotocol/node', () => {
    it('StreamableHTTPServerTransport aliases NodeStreamableHTTPServerTransport', () => {
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        expect(StreamableHTTPServerTransport).toBe(NodeStreamableHTTPServerTransport);
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        expectTypeOf<StreamableHTTPServerTransport>().toEqualTypeOf<NodeStreamableHTTPServerTransport>();
    });

    it('re-exports EventStore / EventId / StreamId types', () => {
        // Type-level assertions: these compile only if the types are exported.
        expectTypeOf<EventId>().toBeString();
        expectTypeOf<StreamId>().toBeString();
        expectTypeOf<EventStore>().toHaveProperty('storeEvent');
        expectTypeOf<EventStore>().toHaveProperty('replayEventsAfter');
    });
});
