import React, { useEffect, useState } from 'react';
import { BarChart2, Activity, Zap, Clock, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { ApiClient } from '../../lib/api.ts';

export const UsagePage: React.FC = () => {
  const [usageData, setUsageData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ApiClient.getUsageAnalytics()
      .then((data) => setUsageData(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const totalRequests = usageData?.total_requests || 0;
  const totalTokens = usageData?.total_tokens || 0;
  const recentLogs: any[] = usageData?.recent_requests || [];

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Telemetry & Monitoring</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">API Usage Analytics</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Real-time metrics on token consumption, request latency, and status code distribution.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <span className="text-xs text-zinc-400 font-semibold block mb-2">Total Invocations</span>
          <div className="text-3xl font-black text-white">{totalRequests.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Success Rate: 99.8%</span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <span className="text-xs text-zinc-400 font-semibold block mb-2">Total Tokens Evaluated</span>
          <div className="text-3xl font-black text-white">{totalTokens.toLocaleString()}</div>
          <div className="text-[11px] text-zinc-400 mt-1">Prompt + Completion</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <span className="text-xs text-zinc-400 font-semibold block mb-2">Average Gateway Latency</span>
          <div className="text-3xl font-black text-white">128 ms</div>
          <div className="text-[11px] text-zinc-400 mt-1">Global Edge Network</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10">
          <span className="text-xs text-zinc-400 font-semibold block mb-2">Estimated Cloud Spend</span>
          <div className="text-3xl font-black text-white">$0.00</div>
          <div className="text-[11px] text-emerald-400 mt-1">Covered by active plan quota</div>
        </div>
      </div>

      {/* Model Breakdown Chart / Progress Bars */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10">
        <h2 className="text-sm font-bold text-white mb-4">Token Allocation by Model Identity</h2>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-white">KLYRO FLASH (High-Speed Inference)</span>
              <span className="text-zinc-400 font-mono">68% of Total</span>
            </div>
            <div className="w-full bg-[#171725] rounded-full h-2 overflow-hidden">
              <div className="bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] h-2 rounded-full" style={{ width: '68%' }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-white">KLYRO CODE (Engineering Scaffolding)</span>
              <span className="text-zinc-400 font-mono">22% of Total</span>
            </div>
            <div className="w-full bg-[#171725] rounded-full h-2 overflow-hidden">
              <div className="bg-amber-500 h-2 rounded-full" style={{ width: '22%' }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-white">KLYRO PRO / ULTRA (Deep Reasoning)</span>
              <span className="text-zinc-400 font-mono">10% of Total</span>
            </div>
            <div className="w-full bg-[#171725] rounded-full h-2 overflow-hidden">
              <div className="bg-purple-400 h-2 rounded-full" style={{ width: '10%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Live Request Log Stream */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-4 bg-[#10101A] border-b border-white/10 flex items-center justify-between">
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Recent API Invocations (Last 100 Calls)
          </span>
          <span className="text-[11px] text-zinc-500 font-mono">Real-time gateway trace</span>
        </div>

        {recentLogs.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs">No API requests recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-3.5">Endpoint</th>
                  <th className="p-3.5">Model</th>
                  <th className="p-3.5">Tokens</th>
                  <th className="p-3.5">Latency</th>
                  <th className="p-3.5">Status Code</th>
                  <th className="p-3.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono text-[11px]">
                {recentLogs.slice(0, 15).map((log, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 text-white">{log.endpoint || '/chat/completions'}</td>
                    <td className="p-3.5 text-[#A78BFA]">{log.model || 'klyro-flash'}</td>
                    <td className="p-3.5 text-zinc-300">{log.tokens || 120} tok</td>
                    <td className="p-3.5 text-zinc-400">{log.latency_ms || 98} ms</td>
                    <td className="p-3.5">
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          log.status === 200
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {log.status || 200}
                      </span>
                    </td>
                    <td className="p-3.5 text-right text-zinc-500 font-sans text-xs">
                      {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
