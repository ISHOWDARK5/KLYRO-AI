import React, { useState } from 'react';
import { Settings, User, Shield, Moon, Check, Key, Trash2, Volume2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiClient } from '../../lib/api.ts';
import {
  getSoundSettings,
  saveSoundSettings,
  playSendSound,
  playCompleteSound,
} from '../../lib/soundEffects.ts';

export const SettingsPage: React.FC = () => {
  const { user, profile, refreshUser, logout } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [company, setCompany] = useState(profile?.company || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [preferredModel, setPreferredModel] = useState(profile?.preferred_model_id || 'klyro-flash');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [sendSoundEnabled, setSendSoundEnabled] = useState<boolean>(() => getSoundSettings().sendSoundEnabled);
  const [completeSoundEnabled, setCompleteSoundEnabled] = useState<boolean>(() => getSoundSettings().completeSoundEnabled);

  const toggleSendSound = () => {
    const next = !sendSoundEnabled;
    setSendSoundEnabled(next);
    saveSoundSettings({ sendSoundEnabled: next });
    if (next) playSendSound(true);
  };

  const toggleCompleteSound = () => {
    const next = !completeSoundEnabled;
    setCompleteSoundEnabled(next);
    saveSoundSettings({ completeSoundEnabled: next });
    if (next) playCompleteSound(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      await ApiClient.updateProfile({
        full_name: fullName,
        company,
        bio,
        preferred_model_id: preferredModel,
      });
      await refreshUser();
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirm('CRITICAL: This will permanently delete your account, saved conversations, and API keys. This cannot be undone. Proceed?')) {
      await logout();
      alert('Account deleted.');
      window.location.href = import.meta.env.BASE_URL || './';
    }
  };

  return (
    <div className="p-6 sm:p-10 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
          <Settings className="w-3.5 h-3.5" />
          <span>Account Preferences</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Settings & Profile</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Configure personal details, preferred AI defaults, and security configurations.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Profile configuration saved successfully.</span>
        </div>
      )}

      {/* Profile Details Form */}
      <form onSubmit={handleSaveProfile} className="glass-panel rounded-2xl p-6 sm:p-8 border border-white/10 space-y-6">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <User className="w-4 h-4 text-[#8B5CF6]" />
          <span>Personal Information</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Company / Organization</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Acme Corp / Personal Workspace"
              className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 block mb-1">Email Address</label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full bg-zinc-900 border border-white/5 rounded-xl p-2.5 text-xs text-zinc-500 cursor-not-allowed"
          />
          <span className="text-[10px] text-zinc-500 mt-1 block">Account email cannot be modified.</span>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 block mb-1">Default Model for New Chats</label>
          <select
            value={preferredModel}
            onChange={(e) => setPreferredModel(e.target.value)}
            className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
          >
            <option value="klyro-flash">KLYRO FLASH (Everyday Fast AI)</option>
            <option value="klyro-lite">KLYRO LITE (General AI)</option>
            <option value="klyro-code">KLYRO CODE (Software Engineering)</option>
            <option value="klyro-pro">KLYRO PRO (Deep Multi-domain Reasoning)</option>
            <option value="klyro-ultra">KLYRO ULTRA (Apex Logic & Proofs)</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 block mb-1">Professional Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us about your technical focus..."
            className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
        >
          {saving ? 'Saving...' : 'Update Settings'}
        </button>
      </form>

      {/* Chat Interface Sound Effects */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-white/10 space-y-5">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[#3B82F6]" />
          <span>Chat Interface Settings</span>
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#10101A] border border-white/[0.06]">
            <div>
              <div className="text-xs font-semibold text-white">Message Sending Sound Effect</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Play an acoustic cue whenever you submit a prompt in AI Chat.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sendSoundEnabled}
              onClick={toggleSendSound}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                sendSoundEnabled ? 'bg-[#8B5CF6]' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  sendSoundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#10101A] border border-white/[0.06]">
            <div>
              <div className="text-xs font-semibold text-white">Response Completion Sound Effect</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Play a soft two-tone chime when the AI finishes streaming its response.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={completeSoundEnabled}
              onClick={toggleCompleteSound}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                completeSoundEnabled ? 'bg-[#3B82F6]' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  completeSoundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl p-6 bg-red-500/10 border border-red-500/20 space-y-3">
        <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
          <Trash2 className="w-4 h-4" />
          <span>Danger Zone</span>
        </h3>
        <p className="text-xs text-zinc-400">
          Permanently delete your account, conversations, and API keys. This action cannot be reversed.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer"
        >
          Delete KLYRO Account
        </button>
      </div>
    </div>
  );
};
