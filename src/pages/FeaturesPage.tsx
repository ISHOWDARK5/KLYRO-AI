import React from 'react';
import {
  Sparkles,
  Zap,
  Code2,
  Eye,
  Search,
  Cpu,
  Layers,
  Terminal,
  Shield,
  Smartphone,
  ArrowRight,
} from 'lucide-react';

interface FeaturesPageProps {
  navigate: (path: string) => void;
}

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ navigate }) => {
  return (
    <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Platform Overview</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Architecture & Capabilities
          </h1>
          <p className="mt-4 text-zinc-400 text-base sm:text-lg leading-relaxed">
            Discover how KLYRO AI powers high-performance teams, developers, and institutions with specialized model identities and enterprise services.
          </p>
        </div>

        {/* Feature Sections */}
        <div className="mt-16 space-y-12">
          {/* 1. Fast AI & Everyday Intelligence */}
          <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                <Zap className="w-6 h-6" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                KLYRO FLASH: Sub-100ms Inference
              </h2>
              <p className="mt-3 text-zinc-400 text-sm leading-relaxed">
                Calibrated for instant feedback loops, quick drafting, and conversational queries. KLYRO FLASH processes streaming tokens with virtually zero latency, making it the ideal engine for interactive agents and live autocomplete.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                <li className="flex items-center gap-2">✓ 1M token context window for massive documents</li>
                <li className="flex items-center gap-2">✓ Free access for all registered developers</li>
                <li className="flex items-center gap-2">✓ High-speed token generation over SSE</li>
              </ul>
            </div>
            <div className="p-6 rounded-2xl bg-[#0C0C16] border border-white/5 font-mono text-xs text-zinc-300">
              <div className="text-zinc-500 mb-2">// Benchmark Response Profile</div>
              <div className="text-emerald-400 font-bold mb-1">Time to First Token: 82ms</div>
              <div className="text-zinc-400">Tokens/sec: 142 tok/s</div>
              <div className="text-zinc-400">Architecture: Edge Distributed Low-Latency Gateway</div>
            </div>
          </div>

          {/* 2. Apex Cognitive Reasoning */}
          <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="order-2 lg:order-1 p-6 rounded-2xl bg-[#0C0C16] border border-white/5 font-mono text-xs text-zinc-300">
              <div className="text-zinc-500 mb-2">// Cognitive Reasoning Flow</div>
              <div className="text-[#A78BFA] font-bold mb-1">Phase 1: Hypothesis Decomposition</div>
              <div className="text-zinc-400">Phase 2: Formal Proof Step Validation</div>
              <div className="text-zinc-400">Phase 3: Multi-scenario Tradeoff Analysis</div>
            </div>
            <div className="order-1 lg:order-2">
              <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA] mb-4">
                <Cpu className="w-6 h-6" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                KLYRO PRO & ULTRA: Apex Multi-Step Logic
              </h2>
              <p className="mt-3 text-zinc-400 text-sm leading-relaxed">
                When answers demand rigorous analysis, edge-case evaluations, and deep domain synthesis, KLYRO PRO and ULTRA leverage expanded cognitive reasoning steps before outputting authoritative solutions.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                <li className="flex items-center gap-2">✓ Multi-domain reasoning for STEM, legal, and financial modeling</li>
                <li className="flex items-center gap-2">✓ Extended 2M token context for whole-codebase analysis</li>
                <li className="flex items-center gap-2">✓ Configurable system persona instructions</li>
              </ul>
            </div>
          </div>

          {/* 3. Developer Gateway & APK Distribution */}
          <div className="glass-panel rounded-3xl p-8 sm:p-12 border border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#3B82F6]/10 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] mb-4">
                <Terminal className="w-6 h-6" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Developer API & Native Android APK
              </h2>
              <p className="mt-3 text-zinc-400 text-sm leading-relaxed">
                Generate live, hashed API keys (`klyro_live_...`) to embed KLYRO into existing apps. Plus, download our official signed Android application package (`klyro-ai-v2.4.0-universal.apk`) with SHA-256 integrity verification.
              </p>
              <div className="mt-6 flex items-center gap-4">
                <button
                  onClick={() => navigate('/download')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-xs font-semibold cursor-pointer"
                >
                  Download APK
                </button>
                <button
                  onClick={() => navigate('/developers')}
                  className="px-5 py-2.5 rounded-xl bg-white/[0.08] text-white text-xs font-semibold cursor-pointer"
                >
                  Developer Portal
                </button>
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-[#0C0C16] border border-white/5 space-y-3 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>API Endpoint:</span>
                <span className="font-mono text-emerald-400">POST /v1/chat/completions</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Android Package:</span>
                <span className="font-mono text-zinc-300">com.klyro.ai.mobile</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Database Engine:</span>
                <span className="font-mono text-zinc-300">PostgreSQL (Relational DDL)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
