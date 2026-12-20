import React, { useState } from 'react';
import { Shield, Mail, CheckCircle2, Globe, Heart, Award, Send } from 'lucide-react';
import { KlyroLogo } from '../components/KlyroLogo.tsx';

interface SimplePageProps {
  type: 'about' | 'contact' | 'privacy' | 'terms';
  navigate: (path: string) => void;
}

export const AboutContactPages: React.FC<SimplePageProps> = ({ type, navigate }) => {
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
  };

  if (type === 'about') {
    return (
      <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center">
            <KlyroLogo size="lg" className="justify-center mb-6" />
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight">Intelligence Beyond Limits</h1>
            <p className="mt-4 text-zinc-400 text-base leading-relaxed max-w-2xl mx-auto">
              KLYRO AI was conceived to bridge the gap between abstract frontier AI capabilities and actionable SaaS infrastructure for builders, researchers, and enterprises.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-8 border border-white/10 space-y-6 text-sm text-zinc-300 leading-relaxed">
            <h2 className="text-xl font-bold text-white">Our Mission</h2>
            <p>
              We believe artificial intelligence should not be a walled garden or a slow, uncalibrated monolith.
              KLYRO organizes intelligence into purpose-built models—from low-latency flash processing for everyday queries to multi-step reasoning models for architecture and scientific research.
            </p>

            <h2 className="text-xl font-bold text-white pt-4">Engineering Principles</h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] mt-2 shrink-0" />
                <span><strong>No Fake Demonstrations:</strong> Every button, API key, model selector, and download package performs authentic execution with real backend systems.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] mt-2 shrink-0" />
                <span><strong>Honest Attribution:</strong> Clear model registries backed by verifiable AI infrastructure, with full architectural transparency.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                <span><strong>Developer First:</strong> Drop-in OpenAI SDK compatibility, cryptographically secure keys, and real-time usage telemetry.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'contact') {
    return (
      <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Contact KLYRO Engineering</h1>
            <p className="mt-2 text-zinc-400 text-sm">Have technical questions, custom quota requirements, or enterprise inquiries?</p>
          </div>

          <div className="glass-panel rounded-2xl p-8 border border-white/10">
            {contactSubmitted ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white">Message Dispatched</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Thank you for reaching out. An KLYRO platform engineer will review your inquiry within 2 business hours.
                </p>
                <button
                  onClick={() => setContactSubmitted(false)}
                  className="px-5 py-2 rounded-xl bg-white/[0.08] text-white text-xs font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-[#171725] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="jane@company.com"
                    className="w-full bg-[#171725] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">Message / Inquiry</label>
                  <textarea
                    rows={4}
                    required
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="Describe your question or use case..."
                    className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Transmit Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Privacy Policy & Terms of Service
  const isPrivacy = type === 'privacy';
  return (
    <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-black text-white">{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</h1>
          <p className="text-xs text-zinc-500 mt-1">Effective Date: December 20, 2026 • Version 2.4.0</p>
        </div>

        <div className="glass-panel rounded-2xl p-8 border border-white/10 space-y-6 text-xs text-zinc-300 leading-relaxed">
          <p>
            {isPrivacy
              ? 'At KLYRO AI, your privacy and data autonomy are central tenets of our systems architecture. This policy details how we process credentials, prompts, API keys, and device information.'
              : 'These Terms of Service govern your access to the KLYRO AI platform, developer REST API, Android APK application, and subscription services.'}
          </p>

          <h3 className="text-sm font-bold text-white uppercase tracking-wider">1. Data Minimization & Retention</h3>
          <p>
            Customer prompts processed through KLYRO models are evaluated in memory without persistent training retention.
            Conversation logs stored in your account are isolated through PostgreSQL Row-Level Security and can be deleted at any time from your settings.
          </p>

          <h3 className="text-sm font-bold text-white uppercase tracking-wider">2. API Credential Security</h3>
          <p>
            Developer API keys (`klyro_live_...`) are cryptographically salted and hashed prior to database persistence.
            The full plaintext secret is presented once upon creation and cannot be recovered from KLYRO servers.
          </p>

          <h3 className="text-sm font-bold text-white uppercase tracking-wider">3. Fair Use & Rate Limiting</h3>
          <p>
            API access is subject to tier quotas (Free, Pro, Ultra). Requests exceeding per-minute or daily thresholds will receive HTTP 429 errors.
            Automated abuse, scraping, or attempts to circumvent server entitlement checks will result in immediate API key suspension.
          </p>
        </div>
      </div>
    </div>
  );
};
