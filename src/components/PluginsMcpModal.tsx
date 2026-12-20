import React, { useEffect, useState } from 'react';
import {
  Plug,
  Server,
  X,
  Plus,
  RefreshCw,
  Trash2,
  Globe,
  Calculator,
  Clock,
  Code2,
  CheckCircle2,
  AlertCircle,
  Wrench,
} from 'lucide-react';
import { ApiClient, McpServerItem, PluginItem } from '../lib/api.ts';

interface PluginsMcpModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'plugins' | 'mcp';
  onChanged?: (activeCount: number) => void;
}

export const PluginsMcpModal: React.FC<PluginsMcpModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'plugins',
  onChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'plugins' | 'mcp'>(initialTab);
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [servers, setServers] = useState<McpServerItem[]>([]);
  const [loading, setLoading] = useState(false);

  // New MCP server form
  const [mcpName, setMcpName] = useState('');
  const [mcpUrl, setMcpUrl] = useState('');
  const [mcpTransport, setMcpTransport] = useState<'http' | 'sse'>('http');
  const [mcpAuth, setMcpAuth] = useState('');
  const [addingMcp, setAddingMcp] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      loadData();
    }
  }, [isOpen, initialTab]);

  const notifyCount = (nextPlugins: PluginItem[], nextServers: McpServerItem[]) => {
    if (!onChanged) return;
    const count =
      nextPlugins.filter((p) => p.enabled).length +
      nextServers.filter((s) => s.enabled).length;
    onChanged(count);
  };

  const loadData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [pRes, mRes] = await Promise.all([
        ApiClient.getPlugins(),
        ApiClient.getMcpServers(),
      ]);
      const pList = pRes.plugins || [];
      const sList = mRes.servers || [];
      setPlugins(pList);
      setServers(sList);
      notifyCount(pList, sList);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load integrations.');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePlugin = async (plugin: PluginItem) => {
    try {
      const res = await ApiClient.togglePlugin(plugin.id, !plugin.enabled);
      setPlugins(res.plugins);
      notifyCount(res.plugins, servers);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to update plugin');
    }
  };

  const handleAddMcp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcpName.trim() || !mcpUrl.trim()) return;
    setAddingMcp(true);
    setErrorMsg('');
    try {
      const res = await ApiClient.addMcpServer({
        name: mcpName.trim(),
        url: mcpUrl.trim(),
        transport: mcpTransport,
        authHeader: mcpAuth.trim() || undefined,
      });
      const updated = [...servers, res.server];
      setServers(updated);
      notifyCount(plugins, updated);
      setMcpName('');
      setMcpUrl('');
      setMcpAuth('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register MCP server');
    } finally {
      setAddingMcp(false);
    }
  };

  const handleTestMcp = async (id: string) => {
    setTestingId(id);
    try {
      const res = await ApiClient.testMcpServer(id);
      const updated = servers.map((s) => (s.id === id ? res.server : s));
      setServers(updated);
    } catch (err: any) {
      setErrorMsg(err.message || 'Connection test failed');
    } finally {
      setTestingId(null);
    }
  };

  const handleToggleMcp = async (srv: McpServerItem) => {
    try {
      const res = await ApiClient.toggleMcpServer(srv.id, !srv.enabled);
      const updated = servers.map((s) => (s.id === srv.id ? res.server : s));
      setServers(updated);
      notifyCount(plugins, updated);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to toggle MCP server');
    }
  };

  const handleDeleteMcp = async (id: string) => {
    try {
      await ApiClient.deleteMcpServer(id);
      const updated = servers.filter((s) => s.id !== id);
      setServers(updated);
      notifyCount(plugins, updated);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete MCP server');
    }
  };

  if (!isOpen) return null;

  const getPluginIcon = (id: string) => {
    switch (id) {
      case 'url-reader':
        return Globe;
      case 'math-evaluator':
        return Calculator;
      case 'time-zone-oracle':
        return Clock;
      default:
        return Code2;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-2xl bg-[#10101A] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0C0C16] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#A78BFA]">
              <Plug className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Plugins & MCP Connections</h2>
              <p className="text-[11px] text-zinc-400">
                Extend KLYRO Chat with live tools and external Model Context Protocol servers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-white/10 flex items-center gap-2 bg-[#0C0C16]/60">
          <button
            onClick={() => setActiveTab('plugins')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'plugins'
                ? 'border-[#8B5CF6] text-white'
                : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Built-in Plugins ({plugins.filter((p) => p.enabled).length}/{plugins.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('mcp')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'mcp'
                ? 'border-[#3B82F6] text-white'
                : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>MCP Servers ({servers.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-xs text-zinc-400">Loading connections...</div>
          ) : activeTab === 'plugins' ? (
            <div className="space-y-3">
              {plugins.map((plugin) => {
                const Icon = getPluginIcon(plugin.id);
                return (
                  <div
                    key={plugin.id}
                    className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                      plugin.enabled
                        ? 'bg-[#171725] border-[#8B5CF6]/40'
                        : 'bg-[#12121D] border-white/[0.08] opacity-80'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{plugin.name}</h3>
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">
                            {plugin.category}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">{plugin.description}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={plugin.enabled}
                      onClick={() => handleTogglePlugin(plugin)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        plugin.enabled ? 'bg-[#8B5CF6]' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          plugin.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Connect New MCP Server Form */}
              <form
                onSubmit={handleAddMcp}
                className="p-4 rounded-xl bg-[#171725] border border-white/10 space-y-3"
              >
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Connect Custom MCP Server (JSON-RPC 2.0)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Server Name (e.g. Linear Workspace)"
                    value={mcpName}
                    onChange={(e) => setMcpName(e.target.value)}
                    required
                    className="bg-[#0C0C16] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#3B82F6]"
                  />
                  <select
                    value={mcpTransport}
                    onChange={(e) => setMcpTransport(e.target.value as 'http' | 'sse')}
                    className="bg-[#0C0C16] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                  >
                    <option value="http">Streamable HTTP (POST)</option>
                    <option value="sse">SSE / HTTP Endpoint</option>
                  </select>
                </div>
                <input
                  type="url"
                  placeholder="https://your-mcp-server.example.com/mcp"
                  value={mcpUrl}
                  onChange={(e) => setMcpUrl(e.target.value)}
                  required
                  className="w-full bg-[#0C0C16] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#3B82F6]"
                />
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="password"
                    placeholder="Optional Authorization Header (e.g. Bearer sk-...)"
                    value={mcpAuth}
                    onChange={(e) => setMcpAuth(e.target.value)}
                    className="flex-1 bg-[#0C0C16] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="submit"
                    disabled={addingMcp}
                    className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {addingMcp ? 'Connecting...' : 'Connect & Discover'}
                  </button>
                </div>
              </form>

              {/* Registered MCP Servers */}
              {servers.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-white/10 text-xs text-zinc-400">
                  No custom MCP servers connected yet. Add any HTTP JSON-RPC MCP endpoint above to discover its tools automatically.
                </div>
              ) : (
                <div className="space-y-3">
                  {servers.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-4 rounded-xl bg-[#141422] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white">{srv.name}</span>
                            {srv.status === 'connected' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <CheckCircle2 className="w-3 h-3" />
                                Connected ({srv.tools.length} tools)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                <AlertCircle className="w-3 h-3" />
                                {srv.lastError || 'Unreachable'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono truncate mt-0.5">
                            {srv.url}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleTestMcp(srv.id)}
                            disabled={testingId === srv.id}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                            title="Re-test MCP connection"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${testingId === srv.id ? 'animate-spin' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={srv.enabled}
                            onClick={() => handleToggleMcp(srv)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                              srv.enabled ? 'bg-[#3B82F6]' : 'bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                                srv.enabled ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                          <button
                            onClick={() => handleDeleteMcp(srv.id)}
                            className="p-1.5 rounded-lg hover:bg-red-500/15 text-red-400 cursor-pointer"
                            title="Remove MCP Server"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {srv.tools.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {srv.tools.map((t, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0C0C16] border border-white/10 text-zinc-300"
                              title={t.description}
                            >
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#0C0C16] border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
          <span>Active integrations are invoked automatically when Plugins mode is enabled.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
