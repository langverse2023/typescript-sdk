import { _resetDeprecationWarnings, isStandardSchema } from '@modelcontextprotocol/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as z from 'zod/v4';
import { McpServer } from '../../src/index.js';

describe('v1 compat: registerTool/registerPrompt raw-shape auto-wrap', () => {
    beforeEach(() => {
        _resetDeprecationWarnings();
    });

    it('registerTool accepts a raw shape for inputSchema, auto-wraps, and warns once', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const server = new McpServer({ name: 't', version: '1.0.0' });

        server.registerTool('a', { inputSchema: { x: z.number() } }, async ({ x }) => ({
            content: [{ type: 'text' as const, text: String(x) }]
        }));
        server.registerTool('b', { inputSchema: { y: z.number() } }, async ({ y }) => ({
            content: [{ type: 'text' as const, text: String(y) }]
        }));

        const tools = (server as unknown as { _registeredTools: Record<string, { inputSchema?: unknown }> })._registeredTools;
        expect(Object.keys(tools)).toEqual(['a', 'b']);
        // raw shape was wrapped into a Standard Schema (z.object)
        expect(isStandardSchema(tools['a']?.inputSchema)).toBe(true);

        const rawShapeWarns = warn.mock.calls.filter(c => String(c[0]).includes('raw shape'));
        expect(rawShapeWarns.length).toBe(1);
        warn.mockRestore();
    });

    it('registerTool with z.object() inputSchema does not warn', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const server = new McpServer({ name: 't', version: '1.0.0' });

        server.registerTool('c', { inputSchema: z.object({ x: z.number() }) }, async ({ x }) => ({
            content: [{ type: 'text' as const, text: String(x) }]
        }));

        const rawShapeWarns = warn.mock.calls.filter(c => String(c[0]).includes('raw shape'));
        expect(rawShapeWarns.length).toBe(0);
        warn.mockRestore();
    });

    it('registerPrompt accepts a raw shape for argsSchema and warns', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const server = new McpServer({ name: 't', version: '1.0.0' });

        server.registerPrompt('p', { argsSchema: { topic: z.string() } }, async ({ topic }) => ({
            messages: [{ role: 'user' as const, content: { type: 'text' as const, text: topic } }]
        }));

        const prompts = (server as unknown as { _registeredPrompts: Record<string, { argsSchema?: unknown }> })._registeredPrompts;
        expect(Object.keys(prompts)).toContain('p');
        expect(isStandardSchema(prompts['p']?.argsSchema)).toBe(true);

        const rawShapeWarns = warn.mock.calls.filter(c => String(c[0]).includes('raw shape'));
        expect(rawShapeWarns.length).toBe(1);
        warn.mockRestore();
    });
});
