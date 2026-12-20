import React, { useState } from 'react';
import {
  FileCode,
  Shield,
  Key,
  Terminal,
  Check,
  Copy,
  CheckCheck,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

interface ApiDocsPageProps {
  navigate: (path: string) => void;
}

export const ApiDocsPage: React.FC<ApiDocsPageProps> = ({ navigate }) => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<string>('chat_completions');
  const [copied, setCopied] = useState<string | null>(null);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const endpoints = [
    {
      id: 'chat_completions',
      method: 'POST',
      path: '/v1/chat/completions',
      title: 'Create Chat Completion',
      desc: 'Creates a model response for the provided chat conversation. Supports SSE streaming.',
    },
    {
      id: 'responses',
      method: 'POST',
      path: '/v1/responses',
      title: 'Single Turn Response',
      desc: 'Simplified endpoint for single prompt-to-response generation.',
    },
    {
      id: 'models',
      method: 'GET',
      path: '/v1/models',
      title: 'List Available Models',
      desc: 'Returns a list of all KLYRO branded models and their permission descriptors.',
    },
    {
      id: 'usage',
      method: 'GET',
      path: '/v1/usage',
      title: 'Retrieve API Usage',
      desc: 'Returns token consumption, latency, and request metrics for your API keys.',
    },
    {
      id: 'health',
      method: 'GET',
      path: '/v1/health',
      title: 'Gateway Health Check',
      desc: 'Returns operational status of the KLYRO model router and compute clusters.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#080810] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Top Header */}
        <div className="border-b border-white/10 pb-8 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-3">
            <FileCode className="w-3.5 h-3.5" />
            <span>KLYRO REST API Reference v1</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            API Documentation
          </h1>
          <p className="mt-2 text-zinc-400 text-sm max-w-2xl leading-relaxed">
            All requests to KLYRO endpoints must be encrypted over HTTPS. Authenticate using Bearer tokens in the format <code className="text-[#A78BFA]">klyro_live_...</code>.
          </p>

          <div className="mt-4 flex items-center gap-4 text-xs font-mono">
            <div className="px-3 py-1.5 rounded-lg bg-[#10101A] border border-white/10 text-zinc-300">
              <span className="text-zinc-500 mr-2">Base URL:</span>
              <span className="text-emerald-400">https://api.klyro.ai/v1</span>
            </div>
            <button
              onClick={() => navigate('/app/api-keys')}
              className="px-3 py-1.5 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/40 text-[#A78BFA] font-sans font-semibold transition-colors cursor-pointer"
            >
              Get Your API Key
            </button>
          </div>
        </div>

        {/* Main Content: Left Nav + Right Spec */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 px-3 py-1">
              Endpoints
            </div>
            {endpoints.map((ep) => {
              const isActive = selectedEndpoint === ep.id;
              return (
                <button
                  key={ep.id}
                  onClick={() => setSelectedEndpoint(ep.id)}
                  className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                    isActive
                      ? 'bg-white/[0.08] border border-white/10 text-white font-semibold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                          ep.method === 'POST'
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="text-xs truncate">{ep.path}</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">{ep.title}</div>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${isActive ? 'text-[#8B5CF6]' : 'text-zinc-600'}`} />
                </button>
              );
            })}

            <div className="pt-4 mt-4 border-t border-white/10 text-[10px] uppercase font-bold tracking-widest text-zinc-500 px-3 py-1">
              Error Contracts
            </div>
            <button
              onClick={() => setSelectedEndpoint('errors')}
              className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer ${
                selectedEndpoint === 'errors'
                  ? 'bg-white/[0.08] border border-white/10 text-white font-semibold'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <div className="text-xs">Error Codes & Codes</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">Structured error schemas</div>
            </button>
          </div>

          {/* Right API Spec Details */}
          <div className="lg:col-span-3">
            {selectedEndpoint === 'chat_completions' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono text-xs font-bold">
                      POST
                    </span>
                    <span className="font-mono text-base font-bold text-white">/v1/chat/completions</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-2">Create Chat Completion</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Accepts a list of messages and returns a model-generated completion. Fully compatible with OpenAI client format.
                  </p>
                </div>

                {/* Request Headers */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Headers</h3>
                  <div className="p-3 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-zinc-300 space-y-1">
                    <div>Authorization: Bearer klyro_live_...</div>
                    <div>Content-Type: application/json</div>
                  </div>
                </div>

                {/* Request Body Parameters */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Request Body</h3>
                  <div className="border border-white/10 rounded-xl overflow-hidden text-xs">
                    <div className="p-3 bg-[#10101A] border-b border-white/10 font-bold grid grid-cols-4">
                      <span>Field</span>
                      <span>Type</span>
                      <span>Required</span>
                      <span>Description</span>
                    </div>
                    <div className="divide-y divide-white/[0.06] bg-[#0C0C16] p-3 space-y-3">
                      <div className="grid grid-cols-4">
                        <span className="font-mono text-[#A78BFA]">model</span>
                        <span className="text-zinc-400">string</span>
                        <span className="text-emerald-400 font-semibold">Yes</span>
                        <span className="text-zinc-300">ID of the model (e.g. klyro-flash, klyro-pro)</span>
                      </div>
                      <div className="grid grid-cols-4 pt-2">
                        <span className="font-mono text-[#A78BFA]">messages</span>
                        <span className="text-zinc-400">array</span>
                        <span className="text-emerald-400 font-semibold">Yes</span>
                        <span className="text-zinc-300">Array of message objects with 'role' and 'content'</span>
                      </div>
                      <div className="grid grid-cols-4 pt-2">
                        <span className="font-mono text-[#A78BFA]">stream</span>
                        <span className="text-zinc-400">boolean</span>
                        <span className="text-zinc-500">Optional</span>
                        <span className="text-zinc-300">If true, returns SSE stream with data chunks</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Example Request & Response */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Response Example (200 OK)</h3>
                  <div className="p-4 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                    <pre>{`{
  "id": "klyro_resp_1734672000000",
  "model": "klyro-flash",
  "model_display_name": "KLYRO FLASH",
  "created": 1734672000,
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Quantum annealing is an optimization process designed to find global minima..."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 14,
    "completion_tokens": 82,
    "total_tokens": 96
  },
  "latency_ms": 142
}`}</pre>
                  </div>
                </div>
              </div>
            )}

            {selectedEndpoint === 'models' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-xs font-bold">
                      GET
                    </span>
                    <span className="font-mono text-base font-bold text-white">/v1/models</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-2">List Available Models</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Retrieves the current KLYRO model registry along with tier descriptors and context capabilities.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <pre>{`{
  "object": "list",
  "data": [
    {
      "id": "klyro-flash",
      "object": "model",
      "display_name": "KLYRO FLASH",
      "tagline": "Blazing-fast everyday intelligence",
      "category": "Fast AI",
      "access_tier": "free",
      "context_window": 1048576,
      "owned_by": "klyro-ai"
    },
    {
      "id": "klyro-pro",
      "object": "model",
      "display_name": "KLYRO PRO",
      "tagline": "Professional grade multi-domain reasoning",
      "category": "Advanced AI",
      "access_tier": "pro",
      "context_window": 1048576,
      "owned_by": "klyro-ai"
    }
  ]
}`}</pre>
                </div>
              </div>
            )}

            {selectedEndpoint === 'responses' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono text-xs font-bold">
                      POST
                    </span>
                    <span className="font-mono text-base font-bold text-white">/v1/responses</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-2">Single Turn Response</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Lightweight alternative to chat completions when only a direct prompt and answer are needed.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <pre>{`// Request
{
  "model": "klyro-flash",
  "prompt": "Summarize the law of diminishing returns in 2 sentences."
}

// Response (200 OK)
{
  "model": "klyro-flash",
  "response": "The law of diminishing returns states that...",
  "usage": { "prompt_tokens": 12, "completion_tokens": 40, "total_tokens": 52 },
  "latency_ms": 115
}`}</pre>
                </div>
              </div>
            )}

            {selectedEndpoint === 'usage' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-xs font-bold">
                      GET
                    </span>
                    <span className="font-mono text-base font-bold text-white">/v1/usage</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-2">Retrieve API Usage Telemetry</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Inspect aggregate prompt/completion tokens, total requests, and recent request logs.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <pre>{`{
  "total_requests": 1420,
  "total_tokens": 284090,
  "records": [
    {
      "period_date": "2026-12-20",
      "model_id": "klyro-flash",
      "total_requests": 84,
      "total_prompt_tokens": 12400,
      "total_completion_tokens": 48200
    }
  ],
  "recent_requests": [...]
}`}</pre>
                </div>
              </div>
            )}

            {selectedEndpoint === 'health' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono text-xs font-bold">
                      GET
                    </span>
                    <span className="font-mono text-base font-bold text-white">/v1/health</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-2">Gateway Health Check</h2>
                  <p className="text-xs text-zinc-400 mt-1">Public health probe for monitoring uptime and latency.</p>
                </div>

                <div className="p-4 rounded-xl bg-[#080810] border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <pre>{`{
  "status": "operational",
  "service": "KLYRO AI Core Router",
  "timestamp": "2026-12-20T02:30:00.000Z",
  "version": "2.4.0",
  "providers": {
    "model_gateway": "configured",
    "native_cluster": "ready"
  }
}`}</pre>
                </div>
              </div>
            )}

            {selectedEndpoint === 'errors' && (
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-white">Structured Error Contracts</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    KLYRO endpoints return structured JSON errors with machine-readable codes.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#080810] border border-red-500/30">
                    <div className="text-xs font-bold text-red-400 mb-1">
                      403 Forbidden: PREMIUM_ACCESS_REQUIRED
                    </div>
                    <pre className="font-mono text-xs text-zinc-300">{`{
  "error": {
    "code": "PREMIUM_ACCESS_REQUIRED",
    "message": "This model (KLYRO PRO) requires a premium subscription (KLYRO Pro or Ultra).",
    "requiredTier": "pro",
    "currentTier": "free",
    "modelId": "klyro-pro"
  }
}`}</pre>
                  </div>

                  <div className="p-4 rounded-xl bg-[#080810] border border-amber-500/30">
                    <div className="text-xs font-bold text-amber-400 mb-1">
                      429 Too Many Requests: RATE_LIMIT_EXCEEDED
                    </div>
                    <pre className="font-mono text-xs text-zinc-300">{`{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded for KLYRO FLASH. Maximum 20 requests per minute on your FREE tier.",
    "retryAfterSeconds": 18
  }
}`}</pre>
                  </div>

                  <div className="p-4 rounded-xl bg-[#080810] border border-zinc-700">
                    <div className="text-xs font-bold text-zinc-400 mb-1">
                      401 Unauthorized: INVALID_API_KEY
                    </div>
                    <pre className="font-mono text-xs text-zinc-300">{`{
  "error": {
    "code": "INVALID_API_KEY",
    "message": "API key not recognized or invalid."
  }
}`}</pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
