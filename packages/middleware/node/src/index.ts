export * from './streamableHttp.js';

// v1-compat re-exports — keep until v3.
export {
    /** @deprecated Use {@linkcode NodeStreamableHTTPServerTransport}. Removed in v3. */
    NodeStreamableHTTPServerTransport as StreamableHTTPServerTransport
} from './streamableHttp.js';
export type { EventId, EventStore, StreamId } from '@modelcontextprotocol/server';
