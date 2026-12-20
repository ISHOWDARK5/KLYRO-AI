import React, { useState } from 'react';
import { Check, Crown, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { UpgradeModal } from '../components/UpgradeModal.tsx';

interface PricingPageProps {
  navigate: (path: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ navigate }) => {
  const { user, isAdmin, subscription, upgradePlan } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [targetTier, setTargetTier] = useState<'free' | 'pro' | 'ultra'>('pro');
  const [activatingTier, setActivatingTier] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSelectPlan = async (tier: 'free' | 'pro' | 'ultra') => {
    if (!user) {
      navigate('/auth/login');
      return;
    }

    if (tier === 'free' || isAdmin) {
      setActivatingTier(tier);
      setStatusMsg(null);
      try {
        await upgradePlan(tier, 'yearly', {
          payment_method: isAdmin && tier !== 'free' ? 'admin_free' : undefined,
          card_last4: isAdmin && tier !== 'free' ? 'Admin Free Access' : 'Free Plan',
        });
        setStatusMsg({
          type: 'ok',
          text:
            isAdmin && tier !== 'free'
              ? `KLYRO ${tier.toUpperCase()} activated free (Admin access) and saved to ${user.email}.`
              : `KLYRO FREE is now active on ${user.email}.`,
        });
      } catch (err: any) {
        setStatusMsg({
          type: 'err',
          text: err.message || 'Could not update plan.',
        });
      } finally {
        setActivatingTier(null);
      }
      return;
    }

    // Regular users must purchase Pro / Ultra via checkout modal
    setTargetTier(tier);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-transparent text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-zinc-200 text-xs font-semibold mb-4">
            {isAdmin ? (
              <>
                <Crown className="w-3.5 h-3.5 text-emerald-400" />
                <span>Admin Account • Free Access Unlocked</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-[#A78BFA]" />
                <span>Subscriptions saved securely to your signed-in Gmail</span>
              </>
            )}
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Choose Your KLYRO Plan
          </h1>
          <p className="mt-4 text-zinc-400 text-base sm:text-lg leading-relaxed">
            {isAdmin
              ? 'As an Admin, you can activate Free, Pro, or Ultra for $0 and grant free plans by email in the Admin Console.'
              : 'Start free with KLYRO-2.0 FLASH & LITE, or purchase Pro or Ultra to unlock every flagship model across all your devices.'}
          </p>
        </div>

        {statusMsg && (
          <div
            className={`mt-8 max-w-xl mx-auto px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-red-500/15 border-red-500/35 text-red-300'
            }`}
          >
            {statusMsg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Pricing Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Free Plan */}
          <div className="glass-panel rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Free Exploration</span>
              <h3 className="text-2xl font-bold text-white mt-1">Community Free</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white">$0</span>
                <span className="text-zinc-500 text-xs">/ forever</span>
              </div>
              <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                Everyday writing, questions, and fast KLYRO-1.0 &amp; 2.0 responses.
              </p>

              <div className="mt-6 border-t border-white/[0.08] pt-6 space-y-3 text-xs text-zinc-300">
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>KLYRO-2.0 FLASH &amp; LITE</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Automatic Web Search &amp; Thinking</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>1 Free Developer API Key</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('free')}
              disabled={activatingTier === 'free' || subscription?.plan_tier === 'free'}
              className="mt-8 w-full py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-60 text-white font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
            >
              {subscription?.plan_tier === 'free'
                ? 'Current Plan'
                : activatingTier === 'free'
                ? 'Activating...'
                : 'Use Free Plan'}
            </button>
          </div>

          {/* Pro Plan */}
          <div className="relative rounded-2xl p-8 flex flex-col justify-between bg-[#171725] border-2 border-[#8B5CF6] shadow-[0_0_50px_rgba(139,92,246,0.22)]">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#8B5CF6] text-white text-[10px] font-black uppercase tracking-wider">
              {isAdmin ? 'Admin Free' : 'Most Popular'}
            </div>

            <div>
              <span className="text-xs font-bold text-[#A78BFA] uppercase tracking-wider">Pro Intelligence</span>
              <h3 className="text-2xl font-bold text-white mt-1">KLYRO Pro</h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-white">{isAdmin ? '$0' : '$29'}</span>
                {isAdmin ? (
                  <>
                    <span className="text-lg text-zinc-500 line-through">$29</span>
                    <span className="text-emerald-400 text-xs font-semibold">ADMIN FREE</span>
                  </>
                ) : (
                  <span className="text-zinc-400 text-xs">/ month</span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                Unlock vision, code canvas, deep reasoning, and higher API throughput.
              </p>

              <div className="mt-6 border-t border-white/[0.08] pt-6 space-y-3 text-xs text-zinc-200">
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>All Free Models (Unlimited)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>KLYRO-2.0 PRO &amp; VISION</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>KLYRO-2.0 CODE High Capacity</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Synced to your signed-in Gmail</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('pro')}
              disabled={activatingTier === 'pro' || subscription?.plan_tier === 'pro'}
              className="mt-8 w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 disabled:opacity-60 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/30 transition-all cursor-pointer"
            >
              {subscription?.plan_tier === 'pro'
                ? 'Current Plan'
                : activatingTier === 'pro'
                ? 'Activating...'
                : isAdmin
                ? 'Claim Pro Free (Admin)'
                : 'Buy Pro • $29/mo'}
            </button>
          </div>

          {/* Ultra Plan */}
          <div className="relative glass-panel rounded-2xl p-8 flex flex-col justify-between border border-[#3B82F6]/40">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-sky-500 text-black text-[10px] font-black uppercase tracking-wider">
              {isAdmin ? 'Admin Free' : 'Apex Scale'}
            </div>

            <div>
              <span className="text-xs font-bold text-[#60A5FA] uppercase tracking-wider">Apex Scale</span>
              <h3 className="text-2xl font-bold text-white mt-1">KLYRO Ultra</h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-white">{isAdmin ? '$0' : '$79'}</span>
                {isAdmin ? (
                  <>
                    <span className="text-lg text-zinc-500 line-through">$79</span>
                    <span className="text-sky-400 text-xs font-semibold">ADMIN FREE</span>
                  </>
                ) : (
                  <span className="text-zinc-400 text-xs">/ month</span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                Peak reasoning, grounded research citations, and priority routing.
              </p>

              <div className="mt-6 border-t border-white/[0.08] pt-6 space-y-3 text-xs text-zinc-300">
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>All Free and Pro Models Unlocked</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>KLYRO-2.0 ULTRA &amp; RESEARCH</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>240 req/min High-Throughput API</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Synced to your signed-in Gmail</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('ultra')}
              disabled={activatingTier === 'ultra' || subscription?.plan_tier === 'ultra'}
              className="mt-8 w-full py-3 rounded-xl bg-[#171725] hover:bg-[#202035] disabled:opacity-60 border border-[#3B82F6]/50 text-[#60A5FA] hover:text-white font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
            >
              {subscription?.plan_tier === 'ultra'
                ? 'Current Plan'
                : activatingTier === 'ultra'
                ? 'Activating...'
                : isAdmin
                ? 'Claim Ultra Free (Admin)'
                : 'Buy Ultra • $79/mo'}
            </button>
          </div>
        </div>
      </div>

      <UpgradeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        requiredTier={targetTier}
        targetModelName={targetTier === 'ultra' ? 'KLYRO Ultra' : 'KLYRO Pro'}
      />
    </div>
  );
};
