import React, { useState, useEffect } from 'react';
import { Check, Sparkles, X, CheckCircle2, CreditCard, ShieldCheck, Crown } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetModelId?: string;
  targetModelName?: string;
  requiredTier?: string;
  onSuccess?: () => void;
}

const PRICES: Record<'free' | 'pro' | 'ultra', { monthly: number; yearly: number }> = {
  free: { monthly: 0, yearly: 0 },
  pro: { monthly: 29, yearly: 290 },
  ultra: { monthly: 79, yearly: 790 },
};

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  targetModelName = 'KLYRO Pro',
  requiredTier = 'pro',
  onSuccess,
}) => {
  const { user, isAdmin, upgradePlan, subscription } = useAuth();
  const [selectedTier, setSelectedTier] = useState<'free' | 'pro' | 'ultra'>(
    requiredTier === 'ultra' ? 'ultra' : requiredTier === 'free' ? 'free' : 'pro'
  );
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'google_pay' | 'card_checkout'>('card_checkout');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedTier(requiredTier === 'ultra' ? 'ultra' : requiredTier === 'free' ? 'free' : 'pro');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, requiredTier]);

  if (!isOpen) return null;

  const isFreeAction = selectedTier === 'free' || isAdmin;
  const price = PRICES[selectedTier][billingCycle];

  const handleSubmit = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google (Gmail) first so your subscription is saved to your account.');
      return;
    }

    let details: {
      payment_method?: 'google_pay' | 'card_checkout' | 'admin_free';
      google_pay_token?: string;
      card_last4?: string;
    } = {};

    if (selectedTier === 'free') {
      details = { card_last4: 'Free Plan' };
    } else if (isAdmin) {
      details = { payment_method: 'admin_free', card_last4: 'Admin Free Access' };
    } else if (paymentMethod === 'google_pay') {
      details = {
        payment_method: 'google_pay',
        google_pay_token: `gpay_tok_${Date.now()}`,
        card_last4: '4242',
      };
    } else {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setErrorMsg('Please enter a valid card number to complete checkout.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setErrorMsg('Enter card expiry as MM/YY.');
        return;
      }
      if (cardCvc.replace(/\D/g, '').length < 3) {
        setErrorMsg('Enter a valid 3- or 4-digit security code.');
        return;
      }
      details = {
        payment_method: 'card_checkout',
        card_last4: digits.slice(-4),
      };
    }

    setIsUpgrading(true);
    try {
      await upgradePlan(selectedTier, billingCycle, details);
      setSuccessMsg(
        selectedTier === 'free'
          ? 'Switched to KLYRO Free.'
          : isAdmin
          ? `KLYRO ${selectedTier.toUpperCase()} activated free (Admin access) and saved to ${user.email}.`
          : `Subscribed to KLYRO ${selectedTier.toUpperCase()}! Saved to ${user.email}.`
      );
      if (onSuccess) onSuccess();
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 900);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not complete subscription. Please retry.');
    } finally {
      setIsUpgrading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#10101A] border border-white/15 rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.75)]">
        {/* Top Banner */}
        <div className="relative p-6 pb-4 bg-gradient-to-r from-[#8B5CF6]/18 via-[#3B82F6]/10 to-transparent border-b border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {isAdmin ? (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold w-fit mb-3">
              <Crown className="w-3.5 h-3.5" />
              <span>Admin Free Access • $0</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/12 text-zinc-200 text-xs font-semibold w-fit mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>Saved to your signed-in Gmail</span>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3 pr-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {isAdmin ? `Unlock ${targetModelName} Free` : `Upgrade to ${targetModelName}`}
              </h2>
              <p className="text-zinc-400 text-xs sm:text-sm mt-1">
                Current tier:{' '}
                <span className="text-zinc-200 uppercase font-semibold">
                  {subscription?.plan_tier || 'Free'}
                </span>
                {user?.email ? ` • ${user.email}` : ''}
              </p>
            </div>

            {!isAdmin && (
              <div className="inline-flex items-center bg-black/40 border border-white/10 rounded-full p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3 py-1 rounded-full font-medium cursor-pointer transition-colors ${
                    billingCycle === 'monthly' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-3 py-1 rounded-full font-medium cursor-pointer transition-colors ${
                    billingCycle === 'yearly' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Yearly (Save 17%)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tier Cards */}
        <div className="p-6 pb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['free', 'pro', 'ultra'] as const).map((tier) => {
            const selected = selectedTier === tier;
            const tierPrice = PRICES[tier][billingCycle];
            const accent =
              tier === 'free'
                ? 'border-emerald-400/70 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
                : tier === 'pro'
                ? 'border-[#8B5CF6] shadow-[0_0_20px_rgba(139,92,246,0.22)]'
                : 'border-[#3B82F6] shadow-[0_0_20px_rgba(59,130,246,0.22)]';

            return (
              <button
                type="button"
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={`text-left cursor-pointer rounded-xl p-4 border transition-all ${
                  selected ? `bg-[#171725] ${accent}` : 'bg-[#171725]/50 border-white/10 hover:border-white/20'
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {tier === 'free' ? 'Starter' : tier === 'pro' ? 'Pro Intelligence' : 'Apex Scale'}
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5 capitalize">KLYRO {tier}</h3>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-white">
                    {isAdmin || tier === 'free' ? '$0' : `$${tierPrice}`}
                  </span>
                  {isAdmin && tier !== 'free' ? (
                    <span className="text-xs text-zinc-500 line-through">${tierPrice}</span>
                  ) : (
                    <span className="text-[11px] text-zinc-400">
                      {tier === 'free' ? '/ forever' : billingCycle === 'yearly' ? '/ year' : '/ month'}
                    </span>
                  )}
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-zinc-300">
                  {tier === 'free' ? (
                    <>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>KLYRO-2.0 FLASH &amp; LITE</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Auto Web Search &amp; Thinking</span>
                      </li>
                    </>
                  ) : tier === 'pro' ? (
                    <>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>KLYRO-2.0 PRO &amp; VISION</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Code Canvas &amp; MCP Tools</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>KLYRO-2.0 ULTRA &amp; RESEARCH</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Full Priority Throughput</span>
                      </li>
                    </>
                  )}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Paid Checkout Section (only shown to non-admins purchasing Pro/Ultra) */}
        {!isFreeAction && (
          <div className="px-6 pb-4">
            <div className="rounded-xl bg-[#0C0C16] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Payment Method</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_checkout')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium border cursor-pointer flex items-center gap-1.5 ${
                      paymentMethod === 'card_checkout'
                        ? 'bg-white/10 border-white/30 text-white'
                        : 'border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('google_pay')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      paymentMethod === 'google_pay'
                        ? 'bg-white text-black border-white'
                        : 'border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Google Pay
                  </button>
                </div>
              </div>

              {paymentMethod === 'card_checkout' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Card number (16 digits)"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/[^\d\s]/g, '').slice(0, 19))}
                    className="sm:col-span-3 bg-[#151624] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
                  />
                  <input
                    type="text"
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => {
                      let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                      setCardExpiry(v);
                    }}
                    className="sm:col-span-2 bg-[#151624] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="CVC"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="bg-[#151624] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
                  />
                </div>
              ) : (
                <div className="text-xs text-zinc-400 flex items-center gap-2 py-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Instant Google Pay checkout linked to <strong className="text-zinc-200">{user?.email || 'your Gmail'}</strong>. Only tokenized receipt metadata is stored.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-lg mx-6 mb-3">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded-lg mx-6 mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Footer */}
        <div className="p-5 bg-[#0C0C16] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {isAdmin
                ? 'Admin accounts get free access to all tiers.'
                : 'Subscription & receipt saved to your signed-in Gmail.'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isUpgrading}
              className="px-6 py-2.5 rounded-full bg-white hover:bg-zinc-200 text-black font-bold text-xs tracking-wide shadow-lg flex items-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isUpgrading
                ? 'Processing...'
                : selectedTier === 'free'
                ? 'Switch to Free'
                : isAdmin
                ? `Activate ${selectedTier.toUpperCase()} Free`
                : `Pay $${price} & Subscribe`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
