import React, { useEffect, useState } from 'react';
import {
  Key,
  Plus,
  Copy,
  CheckCheck,
  RotateCcw,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Terminal,
  X,
  ExternalLink,
} from 'lucide-react';
import { ApiClient } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface KeyItem {
  id: string;
  key_name: string;
  description?: string;
  key_prefix: string;
  access_tier: string;
  allowed_models: string[];
  rate_limit_per_minute: number;
  daily_request_limit: number;
  status: 'active' | 'revoked' | 'expired';
  last_used_at?: string;
  expires_at?: string;
  created_at: string;
}

export const ApiKeysPage: React.FC = () => {
  const { subscription } = useAuth();
  const [keys, setKeys] = useState<KeyItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Key creation modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyDesc, setKeyDesc] = useState('');
  const [expiresDays, setExpiresDays] = useState('30');
  const [allowedModels, setAllowedModels] = useState<string[]>(['*']);

  // Revealed Secret State (displayed ONLY ONCE upon creation or rotation)
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedPrefixId, setCopiedPrefixId] = useState<string | null>(null);

  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    try {
      const res = await ApiClient.getApiKeys();
      setKeys(res.keys || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;

    try {
      const res = await ApiClient.createApiKey({
        key_name: keyName.trim(),
        description: keyDesc.trim(),
        expires_in_days: expiresDays ? Number(expiresDays) : undefined,
        allowed_models: allowedModels,
      });

      // Save secret for one-time display
      setRevealedSecret(res.secret_key);
      setModalOpen(false);
      setKeyName('');
      setKeyDesc('');
      loadKeys();
    } catch (err: any) {
      alert(err.message || 'Key creation failed');
    }
  };

  const handleRotateKey = async (keyId: string) => {
    if (!confirm('Rotating this key will immediately invalidate the previous secret. Continue?')) {
      return;
    }
    try {
      const res = await ApiClient.rotateApiKey(keyId);
      setRevealedSecret(res.new_secret_key);
      loadKeys();
    } catch (err: any) {
      alert(err.message || 'Rotation failed');
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to revoke this API key? Applications using it will cease to function.')) {
      return;
    }
    try {
      await ApiClient.revokeApiKey(keyId);
      loadKeys();
    } catch (err: any) {
      alert(err.message || 'Revocation failed');
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    if (!confirm('Permanently delete this key record?')) return;
    try {
      await ApiClient.deleteApiKey(keyId);
      setKeys(keys.filter((k) => k.id !== keyId));
    } catch (err: any) {
      alert(err.message || 'Delete failed');
    }
  };

  const copySecret = () => {
    if (revealedSecret) {
      navigator.clipboard.writeText(revealedSecret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  const copyPrefix = (prefix: string, id: string) => {
    navigator.clipboard.writeText(prefix);
    setCopiedPrefixId(id);
    setTimeout(() => setCopiedPrefixId(null), 2000);
  };

  const planTier = subscription?.plan_tier || 'free';

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
            <Key className="w-3.5 h-3.5" />
            <span>Developer Credentials</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Your API Keys</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Create and manage cryptographically secure API credentials for your applications.
          </p>
        </div>

        <button
          onClick={() => {
            setRevealedSecret(null);
            setModalOpen(true);
          }}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/25 flex items-center gap-2 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New API Key</span>
        </button>
      </div>

      {/* ONE-TIME SECRET REVEAL MODAL / BANNER */}
      {revealedSecret && (
        <div className="rounded-2xl p-6 bg-[#171725] border-2 border-emerald-500/80 shadow-[0_0_40px_rgba(16,185,129,0.25)] space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <CheckCheck className="w-5 h-5" />
              <span>API Key Successfully Generated</span>
            </div>
            <button
              onClick={() => setRevealedSecret(null)}
              className="p-1 rounded text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>
              <strong>Crucial Security Notice:</strong> Please copy this secret now. You will not be able to view the full secret key again!
            </span>
          </div>

          <div className="flex items-center gap-2 bg-[#080810] p-3 rounded-xl border border-white/10 font-mono text-xs sm:text-sm text-emerald-400">
            <span className="flex-1 break-all select-all font-bold">{revealedSecret}</span>
            <button
              onClick={copySecret}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-sans font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {copiedSecret ? (
                <>
                  <CheckCheck className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Key</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Keys Table */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-4 bg-[#10101A] border-b border-white/10 flex items-center justify-between text-xs text-zinc-400 font-semibold">
          <span>Active Credentials ({keys.length})</span>
          <span className="font-mono">Current Plan: {planTier.toUpperCase()}</span>
        </div>

        {keys.length === 0 ? (
          <div className="text-center py-16 text-zinc-500 text-xs space-y-3">
            <Key className="w-8 h-8 mx-auto opacity-40 text-[#8B5CF6]" />
            <p>You have not created any API keys yet.</p>
            <button
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-semibold cursor-pointer"
            >
              Create First Key
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-4">Key Name</th>
                  <th className="p-4">Key Identifier</th>
                  <th className="p-4">Tier / Limits</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Created / Expires</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {keys.map((k) => (
                  <tr key={k.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="p-4 font-bold text-white">
                      <div>{k.key_name}</div>
                      {k.description && <div className="text-[11px] text-zinc-500 font-normal">{k.description}</div>}
                    </td>
                    <td className="p-4 font-mono text-zinc-300">
                      <div className="flex items-center gap-1.5">
                        <span>{k.key_prefix}</span>
                        <button
                          onClick={() => copyPrefix(k.key_prefix, k.id)}
                          className="text-zinc-500 hover:text-white"
                          title="Copy Prefix"
                        >
                          {copiedPrefixId === k.id ? (
                            <CheckCheck className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-bold uppercase text-[10px] text-[#A78BFA] px-1.5 py-0.5 rounded bg-[#8B5CF6]/15 border border-[#8B5CF6]/30">
                        {k.access_tier}
                      </span>
                      <div className="text-[11px] text-zinc-500 mt-1">
                        {k.rate_limit_per_minute} req/min
                      </div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          k.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {k.status}
                      </span>
                    </td>
                    <td className="p-4 text-zinc-400">
                      <div>{new Date(k.created_at).toLocaleDateString()}</div>
                      <div className="text-[10px] text-zinc-500">
                        {k.expires_at ? `Exp: ${new Date(k.expires_at).toLocaleDateString()}` : 'Never expires'}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {k.status === 'active' && (
                          <button
                            onClick={() => handleRotateKey(k.id)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                            title="Rotate Secret (creates new secret)"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {k.status === 'active' && (
                          <button
                            onClick={() => handleRevokeKey(k.id)}
                            className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 transition-colors cursor-pointer"
                            title="Revoke Key"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteKey(k.id)}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 transition-colors cursor-pointer"
                          title="Delete Key Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* cURL Usage Preview with active key format */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#3B82F6] mb-2">
          <Terminal className="w-4 h-4" />
          <span>Quick cURL Example</span>
        </div>
        <pre className="p-4 rounded-xl bg-[#080810] border border-white/5 font-mono text-xs text-zinc-300 overflow-x-auto leading-relaxed">
          <code>{`curl https://api.klyro.ai/v1/chat/completions \\
  -H "Authorization: Bearer klyro_live_YOUR_KEY_HERE" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "klyro-flash",
    "messages": [{ "role": "user", "content": "Analyze system requirements." }]
  }'`}</code>
        </pre>
      </div>

      {/* CREATE API KEY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#10101A] border border-[#8B5CF6]/30 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold text-white">Generate New API Key</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateKey} className="space-y-4 text-xs">
              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Key Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Production Backend Worker"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Ingestion service for chat completion"
                  value={keyDesc}
                  onChange={(e) => setKeyDesc(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Expiration Schedule</label>
                <select
                  value={expiresDays}
                  onChange={(e) => setExpiresDays(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  <option value="30">30 Days</option>
                  <option value="90">90 Days</option>
                  <option value="365">1 Year</option>
                  <option value="0">Never (No Expiration)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-zinc-400 hover:text-white font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white font-bold tracking-wide uppercase shadow-md cursor-pointer"
                >
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
