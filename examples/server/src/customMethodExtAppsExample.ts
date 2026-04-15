#!/usr/bin/env node
/**
 * Demonstrates the ext-apps pattern on top of a concrete, role-agnostic `Protocol<S>`.
 *
 * `App` and `Host` each extend `Protocol<AppSpec>`. The vocabulary mixes spec-named methods
 * (`tools/call`, `notifications/message`) and custom `ui/*` methods on a single object — no
 * `ui.*`/`client.*` split, no wire renames, no direction enforcement.
 */

import { InMemoryTransport, Protocol } from '@modelcontextprotocol/server';
import { z } from 'zod';

type AppSpec = {
    requests: {
        'ui/initialize': {
            params: { protocolVersion: string; appInfo: { name: string; version: string } };
            result: { hostInfo: { name: string; version: string }; hostContext: { theme: 'light' | 'dark' } };
        };
        'ui/open-link': { params: { url: string }; result: { opened: boolean } };
        'tools/call': { params: { name: string; arguments?: Record<string, unknown> }; result: { content: unknown[] } };
    };
    notifications: {
        'ui/tool-result': { params: { toolName: string; text: string } };
        'ui/size-changed': { params: { width: number; height: number } };
        'notifications/message': { params: { level: string; data: unknown } };
    };
};

const InitializeParams = z.object({
    protocolVersion: z.string(),
    appInfo: z.object({ name: z.string(), version: z.string() })
});
const InitializeResult = z.object({
    hostInfo: z.object({ name: z.string(), version: z.string() }),
    hostContext: z.object({ theme: z.enum(['light', 'dark']) })
});
const OpenLinkParams = z.object({ url: z.string() });
const OpenLinkResult = z.object({ opened: z.boolean() });
const CallToolParams = z.object({ name: z.string(), arguments: z.record(z.string(), z.unknown()).optional() });
const CallToolResult = z.object({ content: z.array(z.unknown()) });
const ToolResultParams = z.object({ toolName: z.string(), text: z.string() });
const SizeChangedParams = z.object({ width: z.number(), height: z.number() });
const LogParams = z.object({ level: z.string(), data: z.unknown() });

class App extends Protocol<AppSpec> {
    private _hostContext?: { theme: 'light' | 'dark' };

    constructor() {
        super();
        this.setNotificationHandler('ui/tool-result', ToolResultParams, p => {
            console.log(`[app] tool-result ${p.toolName}: "${p.text}"`);
        });
    }

    async initialize() {
        const r = await this.request(
            'ui/initialize',
            { protocolVersion: '2026-01-26', appInfo: { name: 'demo-ui', version: '1.0.0' } },
            InitializeResult
        );
        this._hostContext = r.hostContext;
        console.log('[app] hostContext=' + JSON.stringify(this._hostContext));
    }

    openLink(url: string) {
        return this.request('ui/open-link', { url }, OpenLinkResult);
    }

    callServerTool(name: string, args?: Record<string, unknown>) {
        return this.request('tools/call', { name, arguments: args }, CallToolResult);
    }

    sendLog(level: string, data: unknown) {
        return this.notification({ method: 'notifications/message', params: { level, data } });
    }

    notifySize(width: number, height: number) {
        return this.notifyCustom('ui/size-changed', { width, height });
    }
}

class Host extends Protocol<AppSpec> {
    constructor() {
        super();
        this.setRequestHandler('ui/initialize', InitializeParams, p => {
            console.log(`[host] ui/initialize from ${p.appInfo.name}@${p.appInfo.version}`);
            return { hostInfo: { name: 'demo-host', version: '1.0.0' }, hostContext: { theme: 'dark' as const } };
        });
        this.setRequestHandler('ui/open-link', OpenLinkParams, p => {
            console.log('[host] open-link url=' + p.url);
            return { opened: true };
        });
        this.setRequestHandler('tools/call', CallToolParams, p => {
            console.log('[host] tools/call name=' + p.name);
            return { content: [{ type: 'text', text: `result for ${p.name}` }] };
        });
        this.setNotificationHandler('ui/size-changed', SizeChangedParams, p => {
            console.log(`[host] size-changed ${p.width}x${p.height}`);
        });
        this.setNotificationHandler('notifications/message', LogParams, p => {
            console.log(`[host] log [${p.level}]`, p.data);
        });
    }

    notifyToolResult(toolName: string, text: string) {
        return this.notifyCustom('ui/tool-result', { toolName, text });
    }
}

async function main() {
    const [t1, t2] = InMemoryTransport.createLinkedPair();
    const host = new Host();
    const app = new App();
    await host.connect(t2);
    await app.connect(t1);

    await app.initialize();

    const { opened } = await app.openLink('https://example.com');
    console.log('[app] openLink -> opened=' + opened);

    const tool = await app.callServerTool('weather', { city: 'Tokyo' });
    console.log('[app] tools/call ->', tool.content);

    await app.sendLog('info', { msg: 'iframe ready' });
    await app.notifySize(800, 600);
    await host.notifyToolResult('weather', '18°C, rain');

    await new Promise(r => setTimeout(r, 0));
    await app.close();
    await host.close();
}

await main();
