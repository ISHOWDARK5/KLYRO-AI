import React, { useState } from 'react';
import {
  Terminal,
  Key,
  Code2,
  FileText,
  Copy,
  CheckCheck,
  ArrowRight,
  Shield,
  Zap,
  Globe,
  Play,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface DevelopersPageProps {
  navigate: (path: string) => void;
}

export const DevelopersPage: React.FC<DevelopersPageProps> = ({ navigate }) => {
  const { user } = useAuth();
  const [activeSnippetTab, setActiveSnippetTab] = useState<'curl' | 'node' | 'python'>('node');
  const [copied, setCopied] = useState(false);

  // Live Test Playground
  const [testModel, setTestModel] = useState('klyro-flash');
  const [testPrompt, setTestPrompt] = useState('Write a hello world in Rust.');
  const [testResult, setTestResult] = useState('');
  const [testing, setTesting] = useState(false);

  const snippets = {
    curl: `curl https://api.klyro.ai/v1/chat/completions \\
  -H "Authorization: Bearer klyro_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "klyro-flash",
    "messages": [
      { "role": "system", "content": "You are KLYRO FLASH." },
      { "role": "user", "content": "Hello KLYRO" }
    ],
    "stream": false
  }'`,
    node: `import OpenAI from 'openai';

// KLYRO AI is 100% compatible with the official OpenAI SDK
const client = new OpenAI({
  apiKey: process.env.KLYRO_API_KEY, // e.g. klyro_live_...
  baseURL: 'https://api.klyro.ai/v1',
});

async function main() {
  const response = await client.chat.completions.create({
    model: 'klyro-flash',
    messages: [
      { role: 'user', content: 'Design a microservice in Go' }
    ],
  });

  console.log(response.choices[0].message.content);
}

main();`,
    python: `from openai import OpenAI
import os

client = OpenAI(
    api_key=os.environ.get("KLYRO_API_KEY"),
    base_url="https://api.klyro.ai/v1"
)

response = client.chat.completions.create(
    model="klyro-flash",
    messages=[
        {"role": "user", "content": "Design a microservice in Go"}
    ]
)

print(response.choices[0].message.content)`,
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(snippets[activeSnippetTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const runTestCall = async () => {
    setTesting(true);
    setTestResult('');
    try {
      const token = localStorage.getItem('klyro_token');
      const res = await fetch('/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          model: testModel,
          messages: [{ role: 'user', content: testPrompt }],
        }),
      });

      const data = await res.json();
      setTestResult(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setTestResult(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#60A5FA] text-xs font-semibold mb-4">
            <Terminal className="w-3.5 h-3.5" />
            <span>Developer Ecosystem</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Build with the KLYRO AI REST API
          </h1>
          <p className="mt-4 text-zinc-400 text-base sm:text-lg leading-relaxed">
            Deploy intelligent agents, background pipelines, and creative workflows with production-grade uptime, strict rate limits, and sub-100ms first-token latency.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate(user ? '/app/api-keys' : '/auth/login')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-[#8B5CF6]/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Key className="w-4 h-4" />
              <span>Generate API Key</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/api-docs')}
              className="px-6 py-3.5 rounded-xl bg-[#171725] hover:bg-[#202035] border border-white/10 text-white font-semibold text-xs tracking-wider uppercase transition-all cursor-pointer"
            >
              Full API Specification
            </button>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-white">OpenAI Drop-In Compatibility</h4>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Compatible with the official OpenAI Node.js and Python SDKs. No custom libraries required.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
              <Shield className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-white">Cryptographically Hashed Keys</h4>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Keys are generated with 192-bit entropy and stored as salted hashes. Support for secret rotation and instant revocation.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
              <Globe className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-white">Real-Time Usage Telemetry</h4>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Track prompt and completion tokens, latency, status codes, and model allocation directly in your Developer Console.
            </p>
          </div>
        </div>

        {/* Interactive Code Reference */}
        <div className="mt-16">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white tracking-tight">Quickstart Implementation</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveSnippetTab('node')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                  activeSnippetTab === 'node' ? 'bg-[#8B5CF6] text-white font-bold' : 'bg-[#171725] text-zinc-400'
                }`}
              >
                Node.js
              </button>
              <button
                onClick={() => setActiveSnippetTab('python')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                  activeSnippetTab === 'python' ? 'bg-[#8B5CF6] text-white font-bold' : 'bg-[#171725] text-zinc-400'
                }`}
              >
                Python
              </button>
              <button
                onClick={() => setActiveSnippetTab('curl')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                  activeSnippetTab === 'curl' ? 'bg-[#8B5CF6] text-white font-bold' : 'bg-[#171725] text-zinc-400'
                }`}
              >
                cURL
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0C0C16] overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#10101A] border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-mono">Base URL: https://api.klyro.ai/v1</span>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] transition-colors cursor-pointer"
              >
                {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied to Clipboard' : 'Copy Code'}</span>
              </button>
            </div>
            <pre className="p-6 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
              <code>{snippets[activeSnippetTab]}</code>
            </pre>
          </div>
        </div>

        {/* Live Interactive API Request Sandbox */}
        <div className="mt-16 glass-panel rounded-2xl p-8 border border-white/10">
          <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-wider text-[#3B82F6]">
            <Play className="w-4 h-4" />
            <span>Interactive API Request Sandbox</span>
          </div>
          <h3 className="text-2xl font-bold text-white tracking-tight">Test /v1/chat/completions</h3>
          <p className="text-xs text-zinc-400 mt-1">
            Test the live endpoint with your active session or API key. Inspect headers, payload, and structured response.
          </p>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5">Target Model</label>
                <select
                  value={testModel}
                  onChange={(e) => setTestModel(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  <option value="klyro-flash">klyro-flash (Free)</option>
                  <option value="klyro-lite">klyro-lite (Free)</option>
                  <option value="klyro-code">klyro-code (Free / Pro)</option>
                  <option value="klyro-pro">klyro-pro (Premium)</option>
                  <option value="klyro-ultra">klyro-ultra (Ultra)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5">Prompt Message</label>
                <textarea
                  rows={4}
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-sm text-white font-mono placeholder-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <button
                onClick={runTestCall}
                disabled={testing}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs tracking-wider uppercase flex items-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>{testing ? 'Executing Request...' : 'Send Request'}</span>
              </button>
            </div>

            {/* Output Panel */}
            <div className="rounded-xl border border-white/10 bg-[#0C0C16] p-4 font-mono text-xs overflow-auto max-h-[320px]">
              <div className="text-zinc-500 mb-2">// Response Payload (JSON)</div>
              {testResult ? (
                <pre className="text-emerald-400 whitespace-pre-wrap">{testResult}</pre>
              ) : (
                <div className="text-zinc-600 italic">Click "Send Request" to view response JSON...</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
