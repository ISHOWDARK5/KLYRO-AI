import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Zap,
  Shield,
  Code2,
  Eye,
  Search,
  Cpu,
  Layers,
  Terminal,
  Download,
  Check,
  ChevronDown,
  Copy,
  CheckCheck,
  Send,
  Smartphone,
  Server,
  Star,
  ExternalLink,
} from 'lucide-react';
import { KlyroLogo } from '../components/KlyroLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiClient } from '../lib/api.ts';

interface HomeProps {
  navigate: (path: string) => void;
  onOpenUpgrade?: () => void;
}

export const Home: React.FC<HomeProps> = ({ navigate, onOpenUpgrade }) => {
  const { user } = useAuth();

  // Interactive Live Chat Preview state
  const [previewInput, setPreviewInput] = useState('');
  const [previewMessages, setPreviewMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Greetings. I am KLYRO FLASH. How can I accelerate your thinking, engineering, or research today?',
    },
  ]);
  const [isPreviewStreaming, setIsPreviewStreaming] = useState(false);

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Developer code tab state
  const [codeTab, setCodeTab] = useState<'curl' | 'node' | 'python'>('curl');
  const [codeCopied, setCodeCopied] = useState(false);

  // Send sample message in interactive hero preview
  const handleSendPreview = async (promptText?: string) => {
    const textToSend = promptText || previewInput;
    if (!textToSend.trim() || isPreviewStreaming) return;

    const newMsgs = [...previewMessages, { role: 'user' as const, text: textToSend }];
    setPreviewMessages(newMsgs);
    setPreviewInput('');
    setIsPreviewStreaming(true);

    try {
      // Direct call to public/stream endpoint
      let assistantText = '';
      setPreviewMessages([...newMsgs, { role: 'assistant', text: 'Thinking...' }]);

      await ApiClient.streamChat(
        'klyro-flash',
        newMsgs.map((m) => ({ role: m.role, content: m.text })),
        (delta) => {
          assistantText += delta;
          setPreviewMessages([...newMsgs, { role: 'assistant', text: assistantText }]);
        },
        () => {
          setIsPreviewStreaming(false);
        },
        (err) => {
          // If unauthenticated or quota, fallback gracefully
          setIsPreviewStreaming(false);
          setPreviewMessages([
            ...newMsgs,
            {
              role: 'assistant',
              text: `KLYRO FLASH: ${err.message || 'Ready to assist. Sign in to start unlimited private sessions.'}`,
            },
          ]);
        }
      );
    } catch {
      setIsPreviewStreaming(false);
    }
  };

  const modelsList = [
    {
      id: 'klyro-flash',
      name: 'KLYRO FLASH',
      badge: 'FREE',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      category: 'Fast AI',
      desc: 'Instant answers, rapid drafting, and everyday task acceleration.',
      icon: Zap,
    },
    {
      id: 'klyro-lite',
      name: 'KLYRO LITE',
      badge: 'FREE',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      category: 'General AI',
      desc: 'Ultra-efficient summarization, learning aid, and task coordination.',
      icon: Layers,
    },
    {
      id: 'klyro-pro',
      name: 'KLYRO PRO',
      badge: 'PREMIUM',
      badgeColor: 'bg-[#8B5CF6]/20 text-[#A78BFA] border-[#8B5CF6]/40',
      category: 'Advanced AI',
      desc: 'Complex instructions, technical synthesis, and rigorous domain analysis.',
      icon: Cpu,
    },
    {
      id: 'klyro-ultra',
      name: 'KLYRO ULTRA',
      badge: 'PREMIUM',
      badgeColor: 'bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/40',
      category: 'Apex Reasoning',
      desc: 'Multi-step cognitive breakdown, scientific proofs, and deep architecture.',
      icon: Sparkles,
    },
    {
      id: 'klyro-code',
      name: 'KLYRO CODE',
      badge: 'FREE / PRO',
      badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      category: 'Programming',
      desc: 'Precision code generation, debugging, and systems refactoring.',
      icon: Code2,
    },
    {
      id: 'klyro-vision',
      name: 'KLYRO VISION',
      badge: 'PREMIUM',
      badgeColor: 'bg-[#8B5CF6]/20 text-[#A78BFA] border-[#8B5CF6]/40',
      category: 'Multimodal',
      desc: 'Spatial visual inspection, diagram breakdowns, and UI analysis.',
      icon: Eye,
    },
    {
      id: 'klyro-research',
      name: 'KLYRO RESEARCH',
      badge: 'PREMIUM',
      badgeColor: 'bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/40',
      category: 'Verified Research',
      desc: 'Exhaustive literature reviews with citations and empirical grounding.',
      icon: Search,
    },
  ];

  const codeSnippets = {
    curl: `curl https://api.klyro.ai/v1/chat/completions \\
  -H "Authorization: Bearer klyro_live_9f82d1c3e4..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "klyro-flash",
    "messages": [
      { "role": "user", "content": "Explain quantum annealing in 3 bullets." }
    ]
  }'`,
    node: `import OpenAI from 'openai';

const klyro = new OpenAI({
  apiKey: 'klyro_live_9f82d1c3e4...',
  baseURL: 'https://api.klyro.ai/v1',
});

const completion = await klyro.chat.completions.create({
  model: 'klyro-flash',
  messages: [{ role: 'user', content: 'Explain quantum annealing in 3 bullets.' }],
});

console.log(completion.choices[0].message.content);`,
    python: `from openai import OpenAI

client = OpenAI(
    api_key="klyro_live_9f82d1c3e4...",
    base_url="https://api.klyro.ai/v1"
)

response = client.chat.completions.create(
    model="klyro-flash",
    messages=[{"role": "user", "content": "Explain quantum annealing in 3 bullets."}]
)

print(response.choices[0].message.content)`,
  };

  const copyCode = () => {
    navigator.clipboard.writeText(codeSnippets[codeTab]);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const faqs = [
    {
      q: 'What is KLYRO AI and how does the model ecosystem work?',
      a: 'KLYRO AI is an enterprise-tier AI ecosystem featuring our branded model suite (Flash, Lite, Pro, Ultra, Code, Vision, Research). Each model is calibrated for distinct latency and cognitive profiles—from instantaneous flash responses to deep multi-step reasoning and grounded academic citations.',
    },
    {
      q: 'Can I generate and use API keys on the Free tier?',
      a: 'Yes! All accounts on the Free tier can generate real `klyro_live_...` API keys with access to KLYRO FLASH, KLYRO LITE, and standard KLYRO CODE. Pro and Ultra users receive higher rate limits and access to our flagship Pro, Ultra, Vision, and Research endpoints.',
    },
    {
      q: 'How do I download and install the Android APK?',
      a: 'Visit our /download page to download the authentic `klyro-ai-v2.4.0-universal.apk` directly from our secure package release pipeline. You can verify the SHA-256 integrity checksum and install on Android 8.0 through Android 14 devices.',
    },
    {
      q: 'Is the KLYRO REST API compatible with existing OpenAI SDKs?',
      a: 'Absolutely. KLYRO Developer API endpoints (`/v1/chat/completions` and `/v1/models`) follow the standard specification. You can swap your `baseURL` to `https://api.klyro.ai/v1` and pass your `klyro_live_...` key.',
    },
    {
      q: 'What happens when I try to use a Premium model on the Free tier?',
      a: 'The server verifies your plan entitlement and will present a clear upgrade modal. We never silently downgrade or redirect your request to a different model without your explicit consent.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#080810] text-white selection:bg-[#8B5CF6]/30">
      {/* ----------------- 1. HERO SECTION ----------------- */}
      <section className="relative pt-12 pb-24 overflow-hidden">
        {/* Ambient Glow Orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-[#8B5CF6]/20 via-[#3B82F6]/15 to-transparent blur-[140px] pointer-events-none" />
        <div className="absolute top-10 left-10 w-72 h-72 bg-[#8B5CF6]/10 blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Release Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-zinc-300 mb-8 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-pulse" />
            <span className="font-semibold text-white">KLYRO 2.4 ECOSYSTEM</span>
            <span className="text-zinc-500">•</span>
            <span className="text-[#A78BFA] font-medium">Frontier Models & Developer API</span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-4xl mx-auto leading-[1.08]">
            Intelligence{' '}
            <span className="bg-gradient-to-r from-white via-zinc-200 to-[#A78BFA] bg-clip-text text-transparent">
              Beyond
            </span>{' '}
            <span className="bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] bg-clip-text text-transparent">
              Limits.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-6 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto font-normal leading-relaxed">
            Meet KLYRO AI. Your intelligent workspace for conversations, creativity, coding, research and innovation.
          </p>

          {/* Action CTAs */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate(user ? '/app/chat' : '/auth/signup')}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-semibold text-sm tracking-wide shadow-xl shadow-[#8B5CF6]/30 flex items-center gap-2.5 transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Chatting</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/models')}
              className="px-7 py-3.5 rounded-2xl bg-[#171725] hover:bg-[#202035] border border-white/10 text-white font-semibold text-sm tracking-wide flex items-center gap-2.5 transition-all cursor-pointer"
            >
              <Cpu className="w-4 h-4 text-[#8B5CF6]" />
              <span>Explore Models</span>
            </button>
            <button
              onClick={() => navigate('/download')}
              className="px-5 py-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white font-medium text-sm flex items-center gap-2 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#3B82F6]" />
              <span>Android APK</span>
            </button>
          </div>

          {/* ----------------- INTERACTIVE AI CHAT PREVIEW ----------------- */}
          <div className="mt-14 max-w-4xl mx-auto rounded-2xl border border-white/10 bg-[#10101A]/90 backdrop-blur-2xl shadow-[0_20px_70px_rgba(0,0,0,0.6)] overflow-hidden text-left">
            {/* Window Topbar */}
            <div className="px-5 py-3.5 bg-[#0C0C16] border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-3 text-xs font-semibold text-zinc-400">
                  Interactive Workspace • Model: KLYRO FLASH (Free Tier)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Engine
                </span>
              </div>
            </div>

            {/* Chat Transcript */}
            <div className="p-6 space-y-4 max-h-[300px] overflow-y-auto">
              {previewMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#8B5CF6] to-[#3B82F6] flex items-center justify-center shrink-0 text-white font-black text-xs">
                      A
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#8B5CF6] text-white rounded-br-none shadow-md'
                        : 'bg-[#171725] border border-white/10 text-zinc-200 rounded-bl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="px-6 py-2 bg-[#0C0C16]/60 border-t border-white/[0.04] flex items-center gap-2 overflow-x-auto text-xs">
              <span className="text-zinc-500 text-[11px] whitespace-nowrap">Try asking:</span>
              {[
                'Design a low-latency cache in Rust',
                'Synthesize the latest discoveries in fusion energy',
                'Write a polite cold email to investors',
              ].map((suggestion, sIdx) => (
                <button
                  key={sIdx}
                  onClick={() => handleSendPreview(suggestion)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 hover:text-white border border-white/[0.06] whitespace-nowrap transition-colors cursor-pointer"
                >
                  "{suggestion}"
                </button>
              ))}
            </div>

            {/* Interactive Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendPreview();
              }}
              className="p-3 bg-[#0C0C16] border-t border-white/[0.08] flex items-center gap-3"
            >
              <input
                type="text"
                value={previewInput}
                onChange={(e) => setPreviewInput(e.target.value)}
                placeholder="Ask KLYRO anything or test reasoning..."
                className="flex-1 bg-[#171725] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#8B5CF6] transition-colors"
              />
              <button
                type="submit"
                disabled={isPreviewStreaming || !previewInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-medium text-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ----------------- 2. AI MODEL ECOSYSTEM ----------------- */}
      <section className="py-20 border-t border-white/[0.08] bg-[#0A0A14] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#8B5CF6]">
              Proprietary Product Architecture
            </h2>
            <h3 className="text-3xl sm:text-5xl font-extrabold text-white mt-2 tracking-tight">
              The KLYRO Model Family
            </h3>
            <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
              Every model in the KLYRO family is tailored to a distinct operational tier.
              Seamlessly switch models mid-conversation or route via the unified Developer API.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modelsList.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.id}
                  className="glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${m.badgeColor}`}>
                        {m.badge}
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-white tracking-tight">{m.name}</h4>
                    <span className="text-xs font-semibold text-[#8B5CF6] uppercase tracking-wider block mt-0.5">
                      {m.category}
                    </span>
                    <p className="text-xs text-zinc-400 mt-2.5 leading-relaxed">{m.desc}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between">
                    <button
                      onClick={() => navigate(user ? '/app/chat' : '/auth/login')}
                      className="text-xs font-semibold text-[#A78BFA] hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Try in Chat</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] text-zinc-500 font-mono">1M Context</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ----------------- 3. CORE FEATURES & CAPABILITIES ----------------- */}
      <section className="py-24 border-t border-white/[0.08] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#3B82F6]">
              End-to-End Capabilities
            </h2>
            <h3 className="text-3xl sm:text-5xl font-extrabold text-white mt-2 tracking-tight">
              Engineered for Modern SaaS Scale
            </h3>
            <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
              From creative storytelling and visual inspections to high-throughput developer APIs and native Android APK distribution.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
                <Code2 className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Full-Stack AI Coding</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                KLYRO CODE handles refactoring, syntax explanations, and architecture scaffolding across TypeScript, Python, Lua, Java, C++, and SQL.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                <Eye className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Multimodal Vision Workspace</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                Upload architecture diagrams, UI sketches, document scans, or hardware schematics and get structured component breakdowns in seconds.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                <Search className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Grounded Research & Citations</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                KLYRO RESEARCH cross-verifies empirical data, outlines methodologies, synthesizes deep literature, and outputs verifiable source citations.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4">
                <Terminal className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Hashed Developer API Keys</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                Generate cryptographically secure `klyro_live_...` credentials with per-key rate limits, expiration schedules, and rotation support.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
                <Smartphone className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Android APK Distribution</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                Download real signed universal APK packages (`klyro-ai-v2.4.0-universal.apk`) verified with SHA-256 integrity checksums.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
                <Server className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Centralized Entitlements</h4>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                Server-side authorization guarantees that free vs. pro requests are verified at the gateway level, returning structured error contracts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- 4. DEVELOPER API SHOWCASE ----------------- */}
      <section className="py-24 border-t border-white/[0.08] bg-[#0A0A14] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#60A5FA] text-xs font-semibold mb-4">
                <Terminal className="w-3.5 h-3.5" />
                <span>REST API V1 Ready</span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Integrate KLYRO Models into Any Stack
              </h3>
              <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
                Connect your backend, mobile app, or automation pipeline directly to KLYRO.
                We provide full drop-in compatibility with OpenAI SDKs—just update your API key and base URL.
              </p>

              <div className="mt-8 space-y-3">
                <div className="flex items-center gap-3 text-sm text-zinc-300">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</div>
                  <span>High-throughput streaming over Server-Sent Events (SSE)</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-300">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</div>
                  <span>Zero cold-start latency with global edge routing</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-300">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</div>
                  <span>Per-key request limits and minute-level rate throttling</span>
                </div>
              </div>

              <div className="mt-8 flex items-center gap-4">
                <button
                  onClick={() => navigate('/app/api-keys')}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white font-semibold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/20 transition-all cursor-pointer"
                >
                  Generate API Key
                </button>
                <button
                  onClick={() => navigate('/api-docs')}
                  className="px-6 py-3 rounded-xl bg-[#171725] hover:bg-[#202035] border border-white/10 text-white font-semibold text-xs tracking-wider uppercase transition-all cursor-pointer"
                >
                  Read API Docs
                </button>
              </div>
            </div>

            {/* Code Playground Box */}
            <div className="rounded-2xl border border-white/10 bg-[#0C0C16] shadow-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#10101A] border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCodeTab('curl')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                      codeTab === 'curl' ? 'bg-[#8B5CF6] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    cURL
                  </button>
                  <button
                    onClick={() => setCodeTab('node')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                      codeTab === 'node' ? 'bg-[#8B5CF6] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Node.js
                  </button>
                  <button
                    onClick={() => setCodeTab('python')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                      codeTab === 'python' ? 'bg-[#8B5CF6] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Python
                  </button>
                </div>
                <button
                  onClick={copyCode}
                  className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] transition-colors cursor-pointer"
                >
                  {codeCopied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{codeCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-5 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
                <code>{codeSnippets[codeTab]}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- 5. FREE VS PREMIUM MATRIX ----------------- */}
      <section className="py-24 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#8B5CF6]">
              Clear Entitlements
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white mt-2 tracking-tight">
              Free vs. Premium Models
            </h3>
            <p className="mt-4 text-zinc-400 text-sm leading-relaxed">
              We believe in transparent pricing and strict server-side verification.
              Free users enjoy generous everyday intelligence; premium tiers unlock deep reasoning and heavy throughput.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse border border-white/10 rounded-2xl overflow-hidden">
              <thead>
                <tr className="bg-[#10101A] border-b border-white/10 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="p-4">KLYRO Model</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Free Plan</th>
                  <th className="p-4">Pro Plan ($29/mo)</th>
                  <th className="p-4">Ultra Plan ($79/mo)</th>
                  <th className="p-4">API Key Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] bg-[#0C0C16]">
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>KLYRO FLASH</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Fast AI</td>
                  <td className="p-4 text-emerald-400 font-semibold">200 req/day</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-zinc-300">Free + Premium</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>KLYRO LITE</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">General AI</td>
                  <td className="p-4 text-emerald-400 font-semibold">200 req/day</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-zinc-300">Free + Premium</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-amber-400" />
                    <span>KLYRO CODE</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Programming</td>
                  <td className="p-4 text-zinc-400 font-medium">30 req/day</td>
                  <td className="p-4 text-white font-semibold">1,000 req/day</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-zinc-300">Free + Premium</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-[#8B5CF6]" />
                    <span>KLYRO PRO</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Advanced AI</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-[#A78BFA] font-bold">500 req/day</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-[#A78BFA]">Premium API</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#8B5CF6]" />
                    <span>KLYRO VISION</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Multimodal</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-[#A78BFA] font-bold">300 req/day</td>
                  <td className="p-4 text-white font-semibold">Unlimited</td>
                  <td className="p-4 text-[#A78BFA]">Premium API</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#3B82F6]" />
                    <span>KLYRO ULTRA</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Apex Reasoning</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-[#60A5FA] font-bold">500 req/day</td>
                  <td className="p-4 text-[#60A5FA]">Ultra API</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <Search className="w-4 h-4 text-[#3B82F6]" />
                    <span>KLYRO RESEARCH</span>
                  </td>
                  <td className="p-4 text-zinc-400 text-xs">Verified Research</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-zinc-600 font-semibold">—</td>
                  <td className="p-4 text-[#60A5FA] font-bold">300 req/day</td>
                  <td className="p-4 text-[#60A5FA]">Ultra API</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ----------------- 6. ANDROID APPLICATION SHOWCASE ----------------- */}
      <section className="py-24 border-t border-white/[0.08] bg-gradient-to-b from-[#0A0A14] to-[#080810]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass-panel rounded-3xl p-8 sm:p-14 border border-[#8B5CF6]/30 bg-gradient-to-br from-[#10101A] via-[#171725] to-[#0A0A14] relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Official Release v2.4.0 Universal APK</span>
                </div>

                <h3 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                  Take KLYRO AI Everywhere.
                </h3>
                <p className="mt-4 text-zinc-300 text-sm sm:text-base leading-relaxed">
                  Experience full conversational reasoning, voice input, vision snapshot analysis, and encrypted local history right on your Android device.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-zinc-400">
                  <div>
                    <span className="text-white font-bold block text-sm">v2.4.0</span>
                    <span>Version Code 240</span>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div>
                    <span className="text-white font-bold block text-sm">24.6 MB</span>
                    <span>Universal Architecture</span>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div>
                    <span className="text-white font-bold block text-sm">Android 8.0 - 14</span>
                    <span>API Level 26 - 34</span>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="/api/apk/download"
                    download="klyro-ai-v2.4.0-universal.apk"
                    className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-xl shadow-[#8B5CF6]/30 flex items-center gap-2.5 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download for Android (APK)</span>
                  </a>
                  <button
                    onClick={() => navigate('/download')}
                    className="px-5 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white font-semibold text-xs tracking-wider uppercase transition-all cursor-pointer"
                  >
                    Installation Guide & SHA-256
                  </button>
                </div>
              </div>

              {/* Phone Mockup Representation */}
              <div className="flex justify-center">
                <div className="relative w-64 h-[460px] rounded-[36px] p-3 bg-[#080810] border-4 border-zinc-700 shadow-[0_0_50px_rgba(139,92,246,0.3)]">
                  {/* Phone Speaker Notch */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 w-16 h-4 bg-zinc-800 rounded-full" />
                  {/* Screen Content */}
                  <div className="w-full h-full rounded-[26px] bg-[#10101A] p-4 flex flex-col justify-between pt-7 border border-white/5">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <KlyroLogo size="sm" showText={false} />
                        <span className="text-[10px] text-zinc-400 font-mono">KLYRO Mobile</span>
                      </div>
                      <div className="mt-4 space-y-2">
                        <div className="p-2 rounded-xl bg-[#171725] text-[11px] text-zinc-300">
                          ⚡ Connected to KLYRO Flash Core
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#8B5CF6] text-[11px] text-white self-end">
                          Analyze quarterly metrics and project churn.
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#171725] text-[11px] text-zinc-200">
                          Evaluating churn coefficients across 3 cohorts...
                        </div>
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#171725] border border-white/10 text-[10px] text-zinc-500 text-center">
                      Ready for voice or text prompt
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- 7. PRICING SECTION ----------------- */}
      <section className="py-24 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#8B5CF6]">
              Simple, Predictable Plans
            </h2>
            <h3 className="text-3xl sm:text-5xl font-extrabold text-white mt-2 tracking-tight">
              Invest in Next-Gen Intelligence
            </h3>
            <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
              Start free with KLYRO Flash and Lite, or upgrade to Pro or Ultra for apex reasoning and enterprise API keys.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Free Tier */}
            <div className="glass-panel rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Community</span>
                <h4 className="text-2xl font-bold text-white mt-1">Free Tier</h4>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-white">$0</span>
                  <span className="text-zinc-500 text-xs">/ forever</span>
                </div>
                <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                  Ideal for casual everyday tasks, code learning, and testing the Developer API.
                </p>

                <ul className="mt-6 space-y-3 text-xs text-zinc-300">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>KLYRO FLASH & KLYRO LITE</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Standard KLYRO CODE (30 req/day)</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>1 Live Developer API Key</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Android APK access</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => navigate(user ? '/app/chat' : '/auth/signup')}
                className="mt-8 w-full py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-white font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                {user ? 'Current Plan' : 'Get Started Free'}
              </button>
            </div>

            {/* Pro Tier (Highlighted) */}
            <div className="relative rounded-2xl p-8 flex flex-col justify-between bg-[#171725] border-2 border-[#8B5CF6] shadow-[0_0_50px_rgba(139,92,246,0.3)]">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#8B5CF6] text-white text-[10px] font-black uppercase tracking-wider">
                Most Popular
              </div>

              <div>
                <span className="text-xs font-bold text-[#A78BFA] uppercase tracking-wider">Pro Intelligence</span>
                <h4 className="text-2xl font-bold text-white mt-1">KLYRO Pro</h4>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-white">$29</span>
                  <span className="text-zinc-400 text-xs">/ month</span>
                </div>
                <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                  For engineers, researchers, and creators demanding multi-domain reasoning & vision.
                </p>

                <ul className="mt-6 space-y-3 text-xs text-zinc-200">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>All Free Models (Unlimited)</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>KLYRO PRO flagship reasoning</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>KLYRO VISION multimodal analysis</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>120 req/min Developer API quota</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Priority generation queue</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => {
                  if (onOpenUpgrade) onOpenUpgrade();
                  else navigate(user ? '/app/billing' : '/auth/signup');
                }}
                className="mt-8 w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/30 transition-all cursor-pointer"
              >
                Upgrade to Pro
              </button>
            </div>

            {/* Ultra Tier */}
            <div className="glass-panel rounded-2xl p-8 flex flex-col justify-between border border-[#3B82F6]/40">
              <div>
                <span className="text-xs font-bold text-[#60A5FA] uppercase tracking-wider">Apex Scale</span>
                <h4 className="text-2xl font-bold text-white mt-1">KLYRO Ultra</h4>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-white">$79</span>
                  <span className="text-zinc-400 text-xs">/ month</span>
                </div>
                <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                  For institutions and technical leaders requiring apex logic and verified research.
                </p>

                <ul className="mt-6 space-y-3 text-xs text-zinc-300">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>All Free and Pro Models Included</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>KLYRO ULTRA apex reasoning engine</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>KLYRO RESEARCH with citations</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>240 req/min API key throughput</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Dedicated compute cluster routing</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => {
                  if (onOpenUpgrade) onOpenUpgrade();
                  else navigate(user ? '/app/billing' : '/auth/signup');
                }}
                className="mt-8 w-full py-3 rounded-xl bg-[#171725] hover:bg-[#202035] border border-[#3B82F6]/50 text-[#60A5FA] hover:text-white font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                Upgrade to Ultra
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------- 8. FAQ ACCORDION ----------------- */}
      <section className="py-24 border-t border-white/[0.08] bg-[#0A0A14]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#8B5CF6]">
              Frequently Asked Questions
            </h2>
            <h3 className="text-3xl font-extrabold text-white mt-2">
              Everything You Need to Know
            </h3>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-xl border border-white/10 bg-[#10101A] overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-white hover:text-[#A78BFA] transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#8B5CF6]' : 'text-zinc-500'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-white/[0.06] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
