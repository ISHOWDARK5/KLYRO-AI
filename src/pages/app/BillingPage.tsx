import React, { useEffect, useState } from 'react';
import { CreditCard, Check, Sparkles, Shield, Download, AlertCircle, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiClient } from '../../lib/api.ts';
import { UpgradeModal } from '../../components/UpgradeModal.tsx';

export const BillingPage: React.FC = () => {
  const { user, subscription, refreshUser } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [targetTier, setTargetTier] = useState<'pro' | 'ultra'>('pro');
  const [canceling, setCanceling] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    loadBilling();
  }, [subscription?.plan_tier]);

  const loadBilling = async () => {
    try {
      const data = await ApiClient.getBillingInfo();
      setPayments(data.payments || []);
      setPlans(data.plans || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your recurring subscription?')) return;
    setCanceling(true);
    try {
      await ApiClient.cancelPlan();
      setMsg('Your subscription will not renew at the end of the billing period.');
      refreshUser();
    } catch (err: any) {
      alert(err.message || 'Cancellation failed');
    } finally {
      setCanceling(false);
    }
  };

  const planTier = subscription?.plan_tier || 'free';

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
          <CreditCard className="w-3.5 h-3.5" />
          <span>Financial Management</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Subscription & Billing</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Review your current plan tier, cycle status, payment methods, and invoice receipts.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          {msg}
        </div>
      )}

      {/* Active Subscription Status Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Current Active Plan
          </span>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">
              KLYRO {planTier}
            </h2>
            <span
              className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${
                subscription?.status === 'active'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {subscription?.status || 'Active'}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-400">
            <div>
              Billing Cycle: <strong className="text-white capitalize">{subscription?.billing_cycle || 'Monthly'}</strong>
            </div>
            <span>•</span>
            <div>
              Renewal Date:{' '}
              <strong className="text-white">
                {subscription?.current_period_end
                  ? new Date(subscription.current_period_end).toLocaleDateString()
                  : 'N/A'}
              </strong>
            </div>
            {subscription?.payment_method_last4 && (
              <>
                <span>•</span>
                <div>
                  Payment Method: <strong className="text-white">{subscription.payment_method_last4}</strong>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {planTier !== 'ultra' && (
            <button
              onClick={() => {
                setTargetTier(planTier === 'free' ? 'pro' : 'ultra');
                setModalOpen(true);
              }}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/25 transition-all cursor-pointer"
            >
              Upgrade Plan
            </button>
          )}

          {planTier !== 'free' && (
            <button
              onClick={handleCancel}
              disabled={canceling || subscription?.cancel_at_period_end}
              className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {subscription?.cancel_at_period_end ? 'Cancellation Pending' : 'Cancel Subscription'}
            </button>
          )}
        </div>
      </div>

      {/* Available Plans Selector */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">Compare & Switch Subscription Tiers</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrent = planTier === p.id;
            return (
              <div
                key={p.id}
                className={`glass-panel rounded-2xl p-6 flex flex-col justify-between border ${
                  isCurrent ? 'border-[#8B5CF6] shadow-lg shadow-[#8B5CF6]/20' : 'border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#A78BFA] uppercase tracking-wider">{p.name}</span>
                    {isCurrent && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-2xl font-black text-white">
                    ${p.price_monthly}
                    <span className="text-xs font-normal text-zinc-400"> / mo</span>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs text-zinc-300 border-t border-white/[0.06] pt-4">
                    {p.features?.map((f: string, fIdx: number) => (
                      <li key={fIdx} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <button
                    disabled={isCurrent}
                    onClick={() => {
                      if (p.id !== 'free') {
                        setTargetTier(p.id);
                        setModalOpen(true);
                      }
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                      isCurrent
                        ? 'bg-zinc-800 text-zinc-500 cursor-default'
                        : 'bg-white/10 hover:bg-white/15 text-white cursor-pointer'
                    }`}
                  >
                    {isCurrent ? 'Current Plan' : `Switch to ${p.name}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoices & Billing History */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-4 bg-[#10101A] border-b border-white/10 flex items-center justify-between text-xs text-zinc-400 font-semibold">
          <span>Billing & Payment History ({payments.length})</span>
          <span className="text-emerald-400">Verified Google Pay Receipts</span>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center text-zinc-500 text-xs">
            No billing charges recorded. Free plans do not incur fees.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
              <tr>
                <th className="p-3.5">Transaction ID</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono text-[11px]">
              {payments.map((pay) => (
                <tr key={pay.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5 text-white">{pay.transaction_id}</td>
                  <td className="p-3.5 text-zinc-200">${(pay.amount_cents / 100).toFixed(2)} USD</td>
                  <td className="p-3.5">
                    <span className="text-emerald-400 font-bold uppercase">{pay.status}</span>
                  </td>
                  <td className="p-3.5 text-zinc-400 font-sans text-xs">
                    {new Date(pay.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-3.5 text-right">
                    <a
                      href={pay.receipt_url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#A78BFA] hover:underline font-sans"
                    >
                      View Receipt
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <UpgradeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        requiredTier={targetTier}
        targetModelName={targetTier === 'ultra' ? 'KLYRO Ultra' : 'KLYRO Pro'}
        onSuccess={() => {
          loadBilling();
          refreshUser();
        }}
      />
    </div>
  );
};
