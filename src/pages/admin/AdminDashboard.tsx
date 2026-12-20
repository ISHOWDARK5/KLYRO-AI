import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Users,
  Cpu,
  Smartphone,
  Activity,
  CreditCard,
  Download,
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  Check,
  Gift,
} from 'lucide-react';
import { ApiClient } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [modelsList, setModelsList] = useState<any[]>([]);
  const [releasesList, setReleasesList] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'models' | 'apk' | 'logs'>('overview');
  const [loading, setLoading] = useState(true);

  // New release modal state
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [newVersionName, setNewVersionName] = useState('v2.5.0');
  const [newVersionCode, setNewVersionCode] = useState('250');
  const [newChangelog, setNewChangelog] = useState('');

  // Edit model state
  const [editingModel, setEditingModel] = useState<any | null>(null);

  // Grant free subscription by email state
  const [giftEmail, setGiftEmail] = useState('');
  const [giftPlan, setGiftPlan] = useState<'free' | 'pro' | 'ultra'>('pro');
  const [giftDays, setGiftDays] = useState<number>(365);
  const [giftSubmitting, setGiftSubmitting] = useState(false);
  const [adminNotice, setAdminNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [ov, us, ms, rs] = await Promise.all([
        ApiClient.getAdminOverview(),
        ApiClient.getAdminUsers(),
        ApiClient.getModels(),
        ApiClient.getAdminApkReleases(),
      ]);
      setOverview(ov);
      setUsersList(us.users || []);
      setModelsList(ms.models || []);
      setReleasesList(rs.releases || []);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async (userId: string, data: { status?: string; role?: string; plan_tier?: string }) => {
    try {
      await ApiClient.updateAdminUser(userId, data);
      setAdminNotice({ type: 'ok', text: 'User updated successfully.' });
      loadAllAdminData();
    } catch (err: any) {
      setAdminNotice({ type: 'err', text: err.message || 'Update failed' });
    }
  };

  const handleGrantByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = giftEmail.trim();
    if (!email) return;
    setGiftSubmitting(true);
    setAdminNotice(null);
    try {
      const res = await ApiClient.grantAdminSubscriptionByEmail(email, giftPlan, giftDays);
      setAdminNotice({
        type: 'ok',
        text: res.message || `Granted ${giftPlan.toUpperCase()} free to ${email}.`,
      });
      setGiftEmail('');
      loadAllAdminData();
    } catch (err: any) {
      setAdminNotice({
        type: 'err',
        text: err.message || 'Failed to grant subscription.',
      });
    } finally {
      setGiftSubmitting(false);
    }
  };

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModel) return;
    try {
      await ApiClient.updateAdminModel(editingModel.id, editingModel);
      setEditingModel(null);
      setAdminNotice({ type: 'ok', text: 'Model updated successfully.' });
      loadAllAdminData();
    } catch (err: any) {
      setAdminNotice({ type: 'err', text: err.message || 'Model update failed' });
    }
  };

  const handlePublishApk = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ApiClient.createAdminApkRelease({
        version_name: newVersionName,
        version_code: Number(newVersionCode),
        changelog: newChangelog,
        is_latest: true,
      });
      setReleaseModalOpen(false);
      setNewChangelog('');
      setAdminNotice({ type: 'ok', text: 'Release published successfully.' });
      loadAllAdminData();
    } catch (err: any) {
      setAdminNotice({ type: 'err', text: err.message || 'Failed to publish release' });
    }
  };

  const metrics = overview?.metrics || {};

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Root Infrastructure Authority</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Admin Console</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Global governance over platform users, model routing identities, APK deployment builds, and revenue.
          </p>
        </div>

        <button
          onClick={loadAllAdminData}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.06] pb-4">
        {[
          { id: 'overview', label: 'Overview Metrics', icon: Activity },
          { id: 'users', label: `Users (${usersList.length})`, icon: Users },
          { id: 'models', label: `Model Registry (${modelsList.length})`, icon: Cpu },
          { id: 'apk', label: `Android Releases (${releasesList.length})`, icon: Smartphone },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-sm'
                  : 'bg-[#171725] text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW METRICS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="glass-panel rounded-2xl p-5 border border-white/10">
              <span className="text-xs text-zinc-400 font-semibold block mb-2">Total Registered Users</span>
              <div className="text-3xl font-black text-white">{metrics.total_users || 0}</div>
              <div className="text-[11px] text-zinc-500 mt-1">Active: {metrics.active_users || 0}</div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-white/10">
              <span className="text-xs text-zinc-400 font-semibold block mb-2">Paid Tier Subscribers</span>
              <div className="text-3xl font-black text-[#A78BFA]">{metrics.paid_subscribers || 0}</div>
              <div className="text-[11px] text-zinc-500 mt-1">Free: {metrics.free_subscribers || 0}</div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-white/10">
              <span className="text-xs text-zinc-400 font-semibold block mb-2">Total Gateway Calls</span>
              <div className="text-3xl font-black text-white">{(metrics.total_api_requests || 0).toLocaleString()}</div>
              <div className="text-[11px] text-zinc-500 mt-1">Errors: {metrics.error_requests || 0}</div>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-white/10">
              <span className="text-xs text-zinc-400 font-semibold block mb-2">Estimated MRR</span>
              <div className="text-3xl font-black text-emerald-400">${metrics.monthly_recurring_revenue || 0}</div>
              <div className="text-[11px] text-zinc-500 mt-1">Active recurring subscriptions</div>
            </div>
          </div>

          {/* Recent Registrations Table */}
          <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
            <div className="p-4 bg-[#10101A] border-b border-white/10 text-xs font-bold text-white uppercase tracking-wider">
              Recent Platform Registrations
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-3.5">User Email</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Plan</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {overview?.recent_users?.map((u: any) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-white">{u.email}</td>
                    <td className="p-3.5 uppercase font-mono text-[10px] text-zinc-300">{u.role}</td>
                    <td className="p-3.5">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        {u.plan}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right text-zinc-500 font-mono">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Grant Free Subscription by Email Card */}
          <div className="glass-panel rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.08] to-[#10101A] p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-1.5">
              <Gift className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Grant Free Subscription by Email
              </h2>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Enter any user email to immediately assign Free, Pro, or Ultra at $0 (creates their account slot automatically if they haven't signed in yet).
            </p>

            <form onSubmit={handleGrantByEmail} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="email"
                required
                value={giftEmail}
                onChange={(e) => setGiftEmail(e.target.value)}
                placeholder="user@example.com"
                className="sm:col-span-5 px-3.5 py-2.5 rounded-xl bg-[#0A0B12] border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400/60"
              />
              <select
                value={giftPlan}
                onChange={(e) => setGiftPlan(e.target.value as 'free' | 'pro' | 'ultra')}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#0A0B12] border border-white/15 text-xs text-white font-semibold uppercase focus:outline-none focus:border-emerald-400/60"
              >
                <option value="free">Free</option>
                <option value="pro">Pro (Free)</option>
                <option value="ultra">Ultra (Free)</option>
              </select>
              <select
                value={giftDays}
                onChange={(e) => setGiftDays(Number(e.target.value))}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#0A0B12] border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-400/60"
              >
                <option value={30}>30 Days</option>
                <option value={90}>90 Days</option>
                <option value={365}>1 Year</option>
                <option value={3650}>Lifetime</option>
              </select>
              <button
                type="submit"
                disabled={giftSubmitting}
                className="sm:col-span-3 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                <span>{giftSubmitting ? 'Granting...' : 'Grant Free Plan'}</span>
              </button>
            </form>

            {adminNotice && (
              <div
                className={`mt-3 px-3.5 py-2 rounded-xl text-xs font-medium border ${
                  adminNotice.type === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-red-500/15 border-red-500/35 text-red-300'
                }`}
              >
                {adminNotice.text}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-4 bg-[#10101A] border-b border-white/10 text-xs font-bold text-white uppercase tracking-wider">
            All Users &amp; Permissions ({usersList.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-3.5">User Email</th>
                  <th className="p-3.5">Full Name</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Plan Tier</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-white">{u.email}</td>
                    <td className="p-3.5 text-zinc-300">{u.profile?.full_name || 'N/A'}</td>
                    <td className="p-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                        className="bg-[#171725] border border-white/10 rounded px-2 py-1 text-xs text-white"
                      >
                        <option value="user">User</option>
                        <option value="developer">Developer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.plan}
                        onChange={(e) => handleUpdateUser(u.id, { plan_tier: e.target.value })}
                        className="bg-[#171725] border border-white/10 rounded px-2 py-1 text-xs text-white font-bold uppercase"
                      >
                        <option value="free">Free</option>
                        <option value="pro">Pro</option>
                        <option value="ultra">Ultra</option>
                      </select>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          u.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() =>
                          handleUpdateUser(u.id, {
                            status: u.status === 'active' ? 'suspended' : 'active',
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          u.status === 'active'
                            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* 3. MODEL MANAGEMENT */}
      {activeTab === 'models' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
            <div className="p-4 bg-[#10101A] border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Branded Model Identities & Backend Routing
              </span>
              <span className="text-[11px] text-zinc-400">Database Registered</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-3.5">Model ID</th>
                  <th className="p-3.5">Display Name</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Backend Engine Identifier</th>
                  <th className="p-3.5">Tier</th>
                  <th className="p-3.5">Active</th>
                  <th className="p-3.5 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {modelsList.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-mono text-[#A78BFA] font-bold">{m.id}</td>
                    <td className="p-3.5 font-bold text-white">{m.display_name}</td>
                    <td className="p-3.5 text-zinc-300">{m.category}</td>
                    <td className="p-3.5 font-mono text-emerald-400">{m.backend_model_identifier}</td>
                    <td className="p-3.5 uppercase font-bold text-[10px] text-zinc-300">{m.access_tier}</td>
                    <td className="p-3.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        {m.is_active ? 'ONLINE' : 'MAINT'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => setEditingModel({ ...m })}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Model Edit Modal */}
          {editingModel && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <form
                onSubmit={handleSaveModel}
                className="w-full max-w-lg bg-[#10101A] border border-white/20 rounded-2xl p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-bold text-white text-base">Configure Model: {editingModel.id}</h3>
                  <button onClick={() => setEditingModel(null)} className="text-zinc-400 hover:text-white">
                    ✕
                  </button>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Display Name</label>
                  <input
                    type="text"
                    value={editingModel.display_name}
                    onChange={(e) => setEditingModel({ ...editingModel, display_name: e.target.value })}
                    className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Backend Model Identifier</label>
                  <input
                    type="text"
                    value={editingModel.backend_model_identifier}
                    onChange={(e) =>
                      setEditingModel({ ...editingModel, backend_model_identifier: e.target.value })
                    }
                    className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-emerald-400 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">System Prompt / Brand Persona</label>
                  <textarea
                    rows={4}
                    value={editingModel.system_prompt || ''}
                    onChange={(e) => setEditingModel({ ...editingModel, system_prompt: e.target.value })}
                    className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setEditingModel(null)}
                    className="px-4 py-2 text-xs text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-xs font-bold"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 4. APK RELEASE PIPELINE MANAGEMENT */}
      {activeTab === 'apk' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-white">Android APK Releases</h2>
              <p className="text-xs text-zinc-400">Manage published mobile build packages and changelogs.</p>
            </div>
            <button
              onClick={() => setReleaseModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publish New APK Version</span>
            </button>
          </div>

          <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0C0C16] text-zinc-400 uppercase tracking-wider font-bold border-b border-white/[0.06]">
                <tr>
                  <th className="p-3.5">Version</th>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Package File</th>
                  <th className="p-3.5">SHA-256 Signature</th>
                  <th className="p-3.5">Downloads</th>
                  <th className="p-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {releasesList.map((rel) => (
                  <tr key={rel.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-white">{rel.version_name}</td>
                    <td className="p-3.5 font-mono text-zinc-400">{rel.version_code}</td>
                    <td className="p-3.5 font-mono text-zinc-300">{rel.file_name}</td>
                    <td className="p-3.5 font-mono text-zinc-500 truncate max-w-xs">{rel.sha256_checksum}</td>
                    <td className="p-3.5 font-bold text-emerald-400">{rel.download_count?.toLocaleString()}</td>
                    <td className="p-3.5 text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        {rel.is_latest ? 'LATEST' : 'PUBLISHED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* New APK Modal */}
          {releaseModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <form
                onSubmit={handlePublishApk}
                className="w-full max-w-md bg-[#10101A] border border-white/20 rounded-2xl p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-bold text-white text-base">Publish Android APK Release</h3>
                  <button onClick={() => setReleaseModalOpen(false)} className="text-zinc-400 hover:text-white">
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Version Name</label>
                    <input
                      type="text"
                      value={newVersionName}
                      onChange={(e) => setNewVersionName(e.target.value)}
                      className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Version Code</label>
                    <input
                      type="number"
                      value={newVersionCode}
                      onChange={(e) => setNewVersionCode(e.target.value)}
                      className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Release Changelog</label>
                  <textarea
                    rows={4}
                    value={newChangelog}
                    onChange={(e) => setNewChangelog(e.target.value)}
                    placeholder="Describe additions, bug fixes, or performance enhancements..."
                    className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setReleaseModalOpen(false)}
                    className="px-4 py-2 text-xs text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-xs font-bold"
                  >
                    Build & Publish Release
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
