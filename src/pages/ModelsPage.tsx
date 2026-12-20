import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Zap,
  Layers,
  Cpu,
  Code2,
  Eye,
  Search,
  Check,
  Lock,
  ArrowRight,
  Shield,
  Gauge,
  Clock,
} from 'lucide-react';
import { ApiClient, ModelItem } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { UpgradeModal } from '../components/UpgradeModal.tsx';

interface ModelsPageProps {
  navigate: (path: string) => void;
}

export const ModelsPage: React.FC<ModelsPageProps> = ({ navigate }) => {
  const { user, subscription } = useAuth();
  const [models, setModels] = useState<ModelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgradeTarget, setUpgradeTarget] = useState<{ id: string; name: string; tier: string } | null>(null);

  useEffect(() => {
    ApiClient.getModels()
      .then((data) => setModels(data.models))
      .catch((err) => console.error('Failed to load models', err))
      .finally(() => setLoading(false));
  }, [subscription?.plan_tier]);

  const getModelIcon = (id: string) => {
    switch (id) {
      case 'klyro-flash':
        return Zap;
      case 'klyro-lite':
        return Layers;
      case 'klyro-pro':
        return Cpu;
      case 'klyro-ultra':
        return Sparkles;
      case 'klyro-code':
        return Code2;
      case 'klyro-vision':
        return Eye;
      case 'klyro-research':
        return Search;
      default:
        return Sparkles;
    }
  };

  const handleLaunchModel = (model: ModelItem) => {
    if (!user) {
      navigate('/auth/login');
      return;
    }
    if (!model.user_has_access) {
      setUpgradeTarget({
        id: model.id,
        name: model.display_name,
        tier: model.access_tier === 'ultra' ? 'ultra' : 'pro',
      });
      return;
    }
    // Set preferred model and navigate to chat
    localStorage.setItem('klyro_preferred_model', model.id);
    navigate('/app/chat');
  };

  return (
    <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-4">
            <Cpu className="w-3.5 h-3.5" />
            <span>KLYRO Model Registry</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Frontier AI Models Built for Real Work
          </h1>
          <p className="mt-4 text-zinc-400 text-base sm:text-lg leading-relaxed">
            Explore our specialized model suite calibrated for instantaneous flash inference, deep technical reasoning, code architecture, and grounded academic research.
          </p>
        </div>

        {/* Model Cards Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {models.map((m) => {
            const Icon = getModelIcon(m.id);
            const isPremium = m.access_tier === 'pro' || m.access_tier === 'ultra';
            const hasAccess = m.user_has_access;

            return (
              <div
                key={m.id}
                className={`glass-panel rounded-2xl p-7 flex flex-col justify-between border transition-all ${
                  hasAccess
                    ? 'border-white/10 hover:border-[#8B5CF6]/40 shadow-sm'
                    : 'border-white/[0.06] bg-[#0E0E18]/60 opacity-90'
                }`}
              >
                <div>
                  {/* Top Bar with Badges */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#8B5CF6]/20 to-[#3B82F6]/20 border border-white/10 flex items-center justify-center text-white">
                      <Icon className="w-6 h-6 text-[#A78BFA]" />
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          isPremium
                            ? m.access_tier === 'ultra'
                              ? 'bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/40'
                              : 'bg-[#8B5CF6]/20 text-[#A78BFA] border-[#8B5CF6]/40'
                            : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {m.access_tier.toUpperCase()}
                      </span>
                      {!hasAccess && (
                        <span className="p-1 rounded-full bg-zinc-800 text-zinc-400" title="Subscription Upgrade Required">
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Tagline */}
                  <h3 className="text-xl font-bold text-white tracking-tight">{m.display_name}</h3>
                  <div className="text-xs font-semibold text-[#8B5CF6] uppercase tracking-wider mt-0.5">
                    {m.category}
                  </div>
                  <p className="text-xs text-zinc-400 mt-3 leading-relaxed">{m.description}</p>

                  {/* Specifications */}
                  <div className="mt-5 space-y-2 border-t border-white/[0.06] pt-4 text-xs text-zinc-400 font-mono">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-500">
                        <Gauge className="w-3.5 h-3.5" /> Context Window
                      </span>
                      <span className="text-zinc-200">{(m.context_window / 1000).toLocaleString()}k tokens</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-500">
                        <Clock className="w-3.5 h-3.5" /> Daily Limit
                      </span>
                      <span className="text-zinc-200">
                        {m.user_daily_limit === -1 ? 'Unlimited' : `${m.user_daily_limit} req/day`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-500">
                        <Shield className="w-3.5 h-3.5" /> Rate Limit
                      </span>
                      <span className="text-zinc-200">{m.user_minute_limit} req/min</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action */}
                <div className="mt-6 pt-4 border-t border-white/10">
                  <button
                    onClick={() => handleLaunchModel(m)}
                    className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      hasAccess
                        ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white shadow-md'
                        : 'bg-white/[0.06] hover:bg-white/[0.1] text-zinc-300'
                    }`}
                  >
                    {hasAccess ? (
                      <>
                        <span>Launch in Chat</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[#A78BFA]" />
                        <span>Unlock with {m.access_tier === 'ultra' ? 'Ultra' : 'Pro'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upgrade Modal */}
      {upgradeTarget && (
        <UpgradeModal
          isOpen={Boolean(upgradeTarget)}
          onClose={() => setUpgradeTarget(null)}
          targetModelId={upgradeTarget.id}
          targetModelName={upgradeTarget.name}
          requiredTier={upgradeTarget.tier}
          onSuccess={() => {
            // refresh models after upgrade
            ApiClient.getModels().then((data) => setModels(data.models));
          }}
        />
      )}
    </div>
  );
};
