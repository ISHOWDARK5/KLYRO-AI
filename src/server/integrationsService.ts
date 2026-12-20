/**
 * KLYRO AI — Plugins & MCP (Model Context Protocol) Registry Service
 * Manages user plugin toggles, custom MCP server connections, and tool execution.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const INTEGRATIONS_FILE = path.join(DATA_DIR, 'klyro_integrations.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface PluginDefinition {
  id: string;
  name: string;
  description: string;
  category: 'search' | 'compute' | 'web' | 'developer';
  toolType: 'builtin_url_context' | 'function';
  enabledByDefault?: boolean;
}

export interface McpToolSchema {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpServerConfig {
  id: string;
  userId: string;
  name: string;
  url: string;
  transport: 'http' | 'sse';
  authHeader?: string;
  enabled: boolean;
  status: 'connected' | 'error' | 'untested';
  lastError?: string;
  tools: McpToolSchema[];
  createdAt: string;
}

interface IntegrationsStore {
  userPlugins: Record<string, string[]>; // userId -> enabled plugin IDs
  mcpServers: McpServerConfig[];
}

export const BUILTIN_PLUGINS: PluginDefinition[] = [
  {
    id: 'url-reader',
    name: 'Web Page Reader',
    description: 'Fetches and reads live webpage URLs pasted into prompts.',
    category: 'web',
    toolType: 'function',
    enabledByDefault: true,
  },
  {
    id: 'math-evaluator',
    name: 'Precision Math & Unit Engine',
    description: 'Evaluates exact mathematical expressions, financial formulas, and unit conversions.',
    category: 'compute',
    toolType: 'function',
    enabledByDefault: true,
  },
  {
    id: 'time-zone-oracle',
    name: 'Live World Clock & Date',
    description: 'Provides exact UTC and regional timestamps for scheduling and time calculations.',
    category: 'compute',
    toolType: 'function',
    enabledByDefault: true,
  },
  {
    id: 'github-repo-lookup',
    name: 'GitHub Public Repo Inspector',
    description: 'Fetches real repository metadata, stars, language, and open issues via GitHub REST API.',
    category: 'developer',
    toolType: 'function',
    enabledByDefault: false,
  },
];

function loadStore(): IntegrationsStore {
  try {
    if (fs.existsSync(INTEGRATIONS_FILE)) {
      return JSON.parse(fs.readFileSync(INTEGRATIONS_FILE, 'utf-8'));
    }
  } catch {
    // ignore
  }
  const initial: IntegrationsStore = { userPlugins: {}, mcpServers: [] };
  fs.writeFileSync(INTEGRATIONS_FILE, JSON.stringify(initial, null, 2));
  return initial;
}

function saveStore(store: IntegrationsStore): void {
  fs.writeFileSync(INTEGRATIONS_FILE, JSON.stringify(store, null, 2));
}

export class IntegrationsService {
  public static getPluginsForUser(userId: string) {
    const store = loadStore();
    const enabledIds =
      store.userPlugins[userId] ||
      BUILTIN_PLUGINS.filter((p) => p.enabledByDefault).map((p) => p.id);

    return BUILTIN_PLUGINS.map((p) => ({
      ...p,
      enabled: enabledIds.includes(p.id),
    }));
  }

  public static togglePlugin(userId: string, pluginId: string, enabled: boolean) {
    const store = loadStore();
    const current =
      store.userPlugins[userId] ||
      BUILTIN_PLUGINS.filter((p) => p.enabledByDefault).map((p) => p.id);

    const next = enabled
      ? Array.from(new Set([...current, pluginId]))
      : current.filter((id) => id !== pluginId);

    store.userPlugins[userId] = next;
    saveStore(store);
    return this.getPluginsForUser(userId);
  }

  public static getMcpServers(userId: string): McpServerConfig[] {
    const store = loadStore();
    return store.mcpServers.filter((s) => s.userId === userId);
  }

  public static async addMcpServer(
    userId: string,
    input: { name: string; url: string; transport?: 'http' | 'sse'; authHeader?: string }
  ): Promise<McpServerConfig> {
    const store = loadStore();
    const server: McpServerConfig = {
      id: crypto.randomUUID(),
      userId,
      name: input.name.trim(),
      url: input.url.trim(),
      transport: input.transport || 'http',
      authHeader: input.authHeader?.trim() || undefined,
      enabled: true,
      status: 'untested',
      tools: [],
      createdAt: new Date().toISOString(),
    };

    // Attempt real MCP tools/list JSON-RPC discovery
    const probe = await this.probeMcpEndpoint(server.url, server.authHeader);
    server.status = probe.ok ? 'connected' : 'error';
    server.tools = probe.tools;
    server.lastError = probe.error;

    store.mcpServers.push(server);
    saveStore(store);
    return server;
  }

  public static async testMcpServer(userId: string, serverId: string): Promise<McpServerConfig | null> {
    const store = loadStore();
    const server = store.mcpServers.find((s) => s.id === serverId && s.userId === userId);
    if (!server) return null;

    const probe = await this.probeMcpEndpoint(server.url, server.authHeader);
    server.status = probe.ok ? 'connected' : 'error';
    server.tools = probe.tools;
    server.lastError = probe.error;
    saveStore(store);
    return server;
  }

  public static toggleMcpServer(userId: string, serverId: string, enabled: boolean): McpServerConfig | null {
    const store = loadStore();
    const server = store.mcpServers.find((s) => s.id === serverId && s.userId === userId);
    if (!server) return null;
    server.enabled = enabled;
    saveStore(store);
    return server;
  }

  public static deleteMcpServer(userId: string, serverId: string): boolean {
    const store = loadStore();
    const before = store.mcpServers.length;
    store.mcpServers = store.mcpServers.filter((s) => !(s.id === serverId && s.userId === userId));
    saveStore(store);
    return store.mcpServers.length < before;
  }

  private static async probeMcpEndpoint(
    url: string,
    authHeader?: string
  ): Promise<{ ok: boolean; tools: McpToolSchema[]; error?: string }> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (authHeader) {
        headers['Authorization'] = authHeader;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list',
          params: {},
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return { ok: false, tools: [], error: `HTTP ${res.status} from MCP server` };
      }

      const data = await res.json();
      const toolsList = data?.result?.tools;
      if (Array.isArray(toolsList)) {
        return {
          ok: true,
          tools: toolsList.map((t: any) => ({
            name: String(t.name),
            description: String(t.description || 'MCP Tool'),
            inputSchema: t.inputSchema || { type: 'object', properties: {} },
          })),
        };
      }
      return { ok: true, tools: [] };
    } catch (err: any) {
      return {
        ok: false,
        tools: [],
        error: err.name === 'AbortError' ? 'Connection timed out (5s)' : err.message || 'Unreachable MCP endpoint',
      };
    }
  }

  /**
   * Build OpenAI-compatible function tool declarations for active plugins & MCP servers.
   */
  public static getActiveToolsForUser(userId: string, enabledPluginOverrides?: string[]) {
    const userPlugins = this.getPluginsForUser(userId);
    const activePluginIds = enabledPluginOverrides || userPlugins.filter((p) => p.enabled).map((p) => p.id);
    const tools: any[] = [];

    if (activePluginIds.includes('url-reader')) {
      tools.push({
        type: 'function',
        function: {
          name: 'readWebPage',
          description: 'Fetch and extract readable text content from a public HTTP/HTTPS webpage URL.',
          parameters: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'Full http:// or https:// URL to read.',
              },
            },
            required: ['url'],
          },
        },
      });
    }

    if (activePluginIds.includes('math-evaluator')) {
      tools.push({
        type: 'function',
        function: {
          name: 'evaluateMath',
          description: 'Safely evaluate an arithmetic or mathematical expression (e.g., "(125 * 1.08) + sqrt(144)").',
          parameters: {
            type: 'object',
            properties: {
              expression: {
                type: 'string',
                description: 'Mathematical expression using numbers, + - * / ** ( ), sqrt, sin, cos, log.',
              },
            },
            required: ['expression'],
          },
        },
      });
    }

    if (activePluginIds.includes('time-zone-oracle')) {
      tools.push({
        type: 'function',
        function: {
          name: 'getCurrentTime',
          description: 'Get the exact current date and time in UTC and an optional IANA timezone (e.g. America/New_York).',
          parameters: {
            type: 'object',
            properties: {
              timezone: {
                type: 'string',
                description: 'Optional IANA timezone string such as UTC, America/Los_Angeles, Asia/Tokyo.',
              },
            },
          },
        },
      });
    }

    if (activePluginIds.includes('github-repo-lookup')) {
      tools.push({
        type: 'function',
        function: {
          name: 'inspectGithubRepo',
          description: 'Fetch real public repository statistics (stars, forks, open issues, description) from GitHub.',
          parameters: {
            type: 'object',
            properties: {
              owner: { type: 'string', description: 'Repository owner or org (e.g. facebook)' },
              repo: { type: 'string', description: 'Repository name (e.g. react)' },
            },
            required: ['owner', 'repo'],
          },
        },
      });
    }

    // Add connected MCP server tools
    const mcpServers = this.getMcpServers(userId).filter((s) => s.enabled && s.tools.length > 0);
    for (const srv of mcpServers) {
      for (const t of srv.tools) {
        tools.push({
          type: 'function',
          function: {
            name: `mcp_${srv.id.slice(0, 6)}_${t.name}`,
            description: `[MCP: ${srv.name}] ${t.description}`,
            parameters: t.inputSchema || { type: 'object', properties: {} },
          },
        });
      }
    }

    return tools;
  }

  /**
   * Execute a plugin or MCP function call requested by the model.
   */
  public static async executeFunctionCall(
    userId: string,
    name: string,
    args: Record<string, any>
  ): Promise<Record<string, unknown>> {
    if (name === 'readWebPage') {
      const targetUrl = String(args.url || '').trim();
      try {
        const parsed = new URL(targetUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return { error: 'Only http and https URLs are supported' };
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const res = await fetch(parsed.toString(), {
          headers: { 'User-Agent': 'KLYRO-AI-WebReader/2.4' },
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) {
          return { error: `Failed to fetch URL: HTTP ${res.status}` };
        }
        const html = await res.text();
        const stripped = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 6000);
        return { url: parsed.toString(), excerpt: stripped };
      } catch (err: any) {
        return { error: err.message || 'Unable to read webpage' };
      }
    }

    if (name === 'evaluateMath') {
      const expr = String(args.expression || '').trim();
      try {
        // Whitelist-only math expression evaluator
        const sanitized = expr
          .replace(/sqrt/g, 'Math.sqrt')
          .replace(/sin/g, 'Math.sin')
          .replace(/cos/g, 'Math.cos')
          .replace(/tan/g, 'Math.tan')
          .replace(/log/g, 'Math.log')
          .replace(/abs/g, 'Math.abs')
          .replace(/PI/gi, 'Math.PI');

        if (!/^[0-9+\-*/().,\sMathsqrtincoalgbPI]+$/.test(sanitized)) {
          return { error: 'Unsupported characters in math expression' };
        }
        const value = Function(`"use strict"; return (${sanitized})`)();
        return { expression: expr, result: value };
      } catch (err: any) {
        return { error: err.message || 'Failed to evaluate expression' };
      }
    }

    if (name === 'getCurrentTime') {
      const tz = String(args.timezone || 'UTC');
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          dateStyle: 'full',
          timeStyle: 'long',
        }).format(now);
        return { iso: now.toISOString(), timezone: tz, formatted };
      } catch {
        return { iso: new Date().toISOString(), timezone: 'UTC', note: 'Fell back to UTC due to invalid timezone' };
      }
    }

    if (name === 'inspectGithubRepo') {
      const owner = encodeURIComponent(String(args.owner || ''));
      const repo = encodeURIComponent(String(args.repo || ''));
      try {
        const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
          headers: { 'User-Agent': 'KLYRO-AI-Platform' },
        });
        if (!res.ok) {
          return { error: `GitHub returned HTTP ${res.status}` };
        }
        const data = await res.json();
        return {
          full_name: data.full_name,
          description: data.description,
          stars: data.stargazers_count,
          forks: data.forks_count,
          open_issues: data.open_issues_count,
          language: data.language,
          html_url: data.html_url,
          updated_at: data.updated_at,
        };
      } catch (err: any) {
        return { error: err.message || 'Failed to query GitHub API' };
      }
    }

    // Handle MCP tool calls: mcp_<6charServerId>_<toolName>
    if (name.startsWith('mcp_')) {
      const parts = name.split('_');
      const shortId = parts[1];
      const toolName = parts.slice(2).join('_');
      const server = this.getMcpServers(userId).find((s) => s.id.startsWith(shortId) && s.enabled);
      if (!server) {
        return { error: 'MCP server no longer connected or disabled' };
      }
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (server.authHeader) headers['Authorization'] = server.authHeader;
        const res = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: Date.now(),
            method: 'tools/call',
            params: { name: toolName, arguments: args },
          }),
        });
        const json = await res.json();
        return json?.result ?? json;
      } catch (err: any) {
        return { error: `MCP tool call failed: ${err.message}` };
      }
    }

    return { error: `Unknown tool: ${name}` };
  }
}
