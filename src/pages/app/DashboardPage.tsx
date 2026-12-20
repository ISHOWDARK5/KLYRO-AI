import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Zap,
  Code2,
  Key,
  BarChart2,
  Download,
  ArrowRight,
  Clock,
  Plus,
  MessageSquare,
  Shield,
  Layers,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiClient } from '../../lib/api.ts';

interface DashboardPageProps {
  navigate: (path: string) => void;
  onOpenUpgrade: (tier?: 'pro' | 'ultra') => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigate, onOpenUpgrade }) => {
  const { user, profile, subscription } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [keysCount, setKeysCount] = useState<number>(0);
  const [totalTokens, setTotalTokens] = useState<number>(0);
  const [models, setModels] = useState<any[]>([]);

  useEffect(() => {
    ApiClient.getConversations()
      .then((res) => setConversations(res.conversations || []))
      .catch((err) => console.error(err));

    ApiClient.getApiKeys()
      .then((res) => setKeysCount(res.keys?.length || 0))
      .catch((err) => console.error(err));

    ApiClient.getModels()
      .then((res) => setModels(res.models || []))
      .catch((err) => console.error(err));

    ApiClient.getUsageAnalytics()
      .then((res) => setTotalTokens(res.total_tokens || 0))
      .catch(() => {});
  }, []);

  const planTier = subscription?.plan_tier || 'free';

  return (
    <div className="p-6 sm:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="relative rounded-3xl p-8 sm:p-10 overflow-hidden border border-[#8B5CF6]/30 bg-gradient-to-r from-[#171725] via-[#10101A] to-[#0A0A14] shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-[#8B5CF6]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300 mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>KLYRO SaaS Workspace</span>
            <span className="text-zinc-500">•</span>
            <span className="text-[#A78BFA] font-bold uppercase">{planTier} Plan</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Welcome back, {profile?.full_name || user?.email?.split('@')[0] || 'Explorer'}
          </h1>
          <p className="mt-2 text-zinc-400 text-sm leading-relaxed">
            Your centralized console for multi-model conversational reasoning, developer credentials, and usage analytics.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate('/app/chat')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-semibold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/25 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Launch New Chat</span>
            </button>

            {planTier === 'free' && (
              <button
                onClick={() => onOpenUpgrade('pro')}
                className="px-5 py-2.5 rounded-xl bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/40 text-[#A78BFA] font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                Upgrade to Pro
              </button>
            )}

            <button
              onClick={() => navigate('/download')}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Android APK</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
            <span>Current Subscription</span>
            <Shield className="w-4 h-4 text-[#8B5CF6]" />
          </div>
          <div className="text-2xl font-black text-white uppercase tracking-tight">{planTier}</div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {planTier === 'free' ? 'Standard Quotas' : 'Unlimited Flash & Lite'}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
            <span>Conversations Stored</span>
            <MessageSquare className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-2xl font-black text-white">{conversations.length}</div>
          <div className="text-[11px] text-zinc-500 mt-1">PostgreSQL Persisted</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
            <span>Active API Keys</span>
            <Key className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">{keysCount}</div>
          <div className="text-[11px] text-zinc-500 mt-1">Hashed credentials</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
            <span>Total Tokens Evaluated</span>
            <BarChart2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">{totalTokens.toLocaleString()}</div>
          <div className="text-[11px] text-zinc-500 mt-1">Prompt & Completion</div>
        </div>
      </div>

      {/* Models Quick Launch Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white tracking-tight">Available Model Identities</h2>
          <button
            onClick={() => navigate('/app/models')}
            className="text-xs font-semibold text-[#A78BFA] hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>View Full Registry</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {models.slice(0, 4).map((m) => {
            const hasAccess = m.user_has_access;
            return (
              <div
                key={m.id}
                onClick={() => {
                  if (hasAccess) {
                    localStorage.setItem('klyro_preferred_model', m.id);
                    navigate('/app/chat');
                  } else {
                    onOpenUpgrade(m.access_tier === 'ultra' ? 'ultra' : 'pro');
                  }
                }}
                className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B5CF6]">
                      {m.category}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                        hasAccess
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-[#8B5CF6]/20 text-[#A78BFA]'
                      }`}
                    >
                      {hasAccess ? 'READY' : 'UPGRADE'}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-base">{m.display_name}</h3>
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{m.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-500">
                  <span>{(m.context_window / 1000).toLocaleString()}k context</span>
                  <span className="text-[#A78BFA] font-medium flex items-center gap-0.5">
                    Launch <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Conversations & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Conversations */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white">Recent Conversations</h2>
            <button
              onClick={() => navigate('/app/history')}
              className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              View All
            </button>
          </div>

          {conversations.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-xs">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>No conversations yet. Start a new chat to begin.</p>
              <button
                onClick={() => navigate('/app/chat')}
                className="mt-3 px-4 py-2 rounded-xl bg-[#8B5CF6] text-white font-semibold text-xs cursor-pointer"
              >
                Start First Session
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.slice(0, 5).map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => {
                    localStorage.setItem('klyro_active_conv', conv.id);
                    navigate('/app/chat');
                  }}
                  className="p-3.5 rounded-xl bg-[#10101A] hover:bg-[#171725] border border-white/5 hover:border-white/10 flex items-center justify-between transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 truncate">
                    <MessageSquare className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                    <span className="text-xs font-medium text-white truncate">{conv.title}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-zinc-500 shrink-0">
                    <span className="font-mono">{conv.total_tokens || 0} tokens</span>
                    <Clock className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Tools & Developer Access */}
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-3">
            <h3 className="text-sm font-bold text-white">AI Tools Suite</h3>
            <p className="text-xs text-zinc-400">
              Specialized workspaces for copywriting, code generation, vision inspections, and research.
            </p>
            <button
              onClick={() => navigate('/app/tools')}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Open AI Tools</span>
            </button>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-3">
            <h3 className="text-sm font-bold text-white">Developer API Key</h3>
            <p className="text-xs text-zinc-400">
              Generate credentials to route through our OpenAI-compatible `/v1/chat/completions` endpoint.
            </p>
            <button
              onClick={() => navigate('/app/api-keys')}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Manage API Keys</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
