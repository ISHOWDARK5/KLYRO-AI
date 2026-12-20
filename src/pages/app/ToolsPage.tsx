import React, { useState } from 'react';
import {
  Wrench,
  PenTool,
  Code2,
  Eye,
  Search,
  FileText,
  Send,
  Copy,
  CheckCheck,
  Download,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { ApiClient } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const ToolsPage: React.FC = () => {
  const { subscription } = useAuth();
  const [activeTab, setActiveTab] = useState<'write' | 'code' | 'vision' | 'research' | 'doc'>('write');

  // Writing tool state
  const [writeType, setWriteType] = useState('blog');
  const [writeTopic, setWriteTopic] = useState('');
  const [writeTone, setWriteTone] = useState('Professional & Engaging');
  const [writeResult, setWriteResult] = useState('');
  const [writingLoading, setWritingLoading] = useState(false);

  // Coding tool state
  const [codeAction, setCodeAction] = useState('generate');
  const [codeLang, setCodeLang] = useState('TypeScript');
  const [codePrompt, setCodePrompt] = useState('');
  const [existingCode, setExistingCode] = useState('');
  const [codeResult, setCodeResult] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);

  // Vision tool state
  const [visionPrompt, setVisionPrompt] = useState('Analyze this image and identify core components, layout, and text.');
  const [visionImage, setVisionImage] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);

  // Research tool state
  const [researchQuery, setResearchQuery] = useState('');
  const [researchDepth, setResearchDepth] = useState('Comprehensive analysis');
  const [researchResult, setResearchResult] = useState('');
  const [researchCitations, setResearchCitations] = useState<any[]>([]);
  const [researchLoading, setResearchLoading] = useState(false);

  // Documents state
  const [docName, setDocName] = useState('');
  const [docText, setDocText] = useState('');
  const [docResult, setDocResult] = useState('');
  const [docLoading, setDocLoading] = useState(false);

  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Run Writing Tool
  const runWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeTopic.trim()) return;
    setWritingLoading(true);
    setWriteResult('');
    try {
      const res = await ApiClient.runWritingTool({
        tool_type: writeType,
        topic: writeTopic,
        tone: writeTone,
      });
      setWriteResult(res.content || '');
    } catch (err: any) {
      setWriteResult(`Error: ${err.message}`);
    } finally {
      setWritingLoading(false);
    }
  };

  // Run Coding Tool
  const runCoding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codePrompt.trim()) return;
    setCodeLoading(true);
    setCodeResult('');
    try {
      const res = await ApiClient.runCodingTool({
        action: codeAction,
        language: codeLang,
        prompt: codePrompt,
        code: existingCode,
      });
      setCodeResult(res.content || '');
    } catch (err: any) {
      setCodeResult(`Error: ${err.message}`);
    } finally {
      setCodeLoading(false);
    }
  };

  // Run Vision Tool
  const handleVisionImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setVisionImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const runVision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionImage) {
      alert('Please upload an image first');
      return;
    }
    setVisionLoading(true);
    setVisionResult('');
    try {
      const res = await ApiClient.runVisionTool({
        prompt: visionPrompt,
        image_data: visionImage,
      });
      setVisionResult(res.content || '');
    } catch (err: any) {
      setVisionResult(`Error: ${err.message}`);
    } finally {
      setVisionLoading(false);
    }
  };

  // Run Research Tool
  const runResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    setResearchLoading(true);
    setResearchResult('');
    setResearchCitations([]);
    try {
      const res = await ApiClient.runResearchTool({
        query: researchQuery,
        depth: researchDepth,
      });
      setResearchResult(res.content || '');
      setResearchCitations(res.citations || []);
    } catch (err: any) {
      setResearchResult(`Error: ${err.message}`);
    } finally {
      setResearchLoading(false);
    }
  };

  // Run Document Summary / QA
  const runDocumentIngestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docText.trim() || !docName.trim()) return;
    setDocLoading(true);
    setDocResult('');
    try {
      const res = await ApiClient.uploadDocument({
        file_name: docName,
        file_content_text: docText,
      });
      setDocResult(res.document?.summary || 'Document ingested.');
    } catch (err: any) {
      setDocResult(`Error: ${err.message}`);
    } finally {
      setDocLoading(false);
    }
  };

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
          <Wrench className="w-3.5 h-3.5" />
          <span>Productivity Workspaces</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">AI Tools Suite</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Specialized task accelerators for automated writing, software architecture, multimodal vision, and verified empirical research.
        </p>

        {/* Workspace Switcher Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'write', label: 'AI Writing', icon: PenTool },
            { id: 'code', label: 'AI Coding', icon: Code2 },
            { id: 'vision', label: 'AI Vision', icon: Eye },
            { id: 'research', label: 'AI Research', icon: Search },
            { id: 'doc', label: 'AI Documents', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-md'
                    : 'bg-[#171725] text-zinc-400 hover:text-white hover:bg-[#202035] border border-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. AI WRITING WORKSPACE */}
      {activeTab === 'write' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={runWriting} className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-bold text-white text-base">Generate Written Artifacts</h3>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Content Format</label>
              <select
                value={writeType}
                onChange={(e) => setWriteType(e.target.value)}
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
              >
                <option value="blog">Blog Post / Thought Leadership</option>
                <option value="article">Technical Article</option>
                <option value="email">Executive Email Communication</option>
                <option value="social">Social Media Campaign (X & LinkedIn)</option>
                <option value="essay">Analytical Essay</option>
                <option value="script">Video / Podcast Script</option>
                <option value="product">Product Description & Positioning</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Topic & Key Information</label>
              <textarea
                rows={4}
                required
                value={writeTopic}
                onChange={(e) => setWriteTopic(e.target.value)}
                placeholder="e.g. Announcing our Series A round for an autonomous distributed database..."
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Tone & Voice</label>
              <input
                type="text"
                value={writeTone}
                onChange={(e) => setWriteTone(e.target.value)}
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={writingLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {writingLoading ? 'Synthesizing Writing...' : 'Generate Written Content'}
            </button>
          </form>

          {/* Result Box */}
          <div className="glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Output Canvas</span>
                {writeResult && (
                  <button
                    onClick={() => handleCopy(writeResult)}
                    className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
              <div className="whitespace-pre-wrap text-xs text-zinc-200 leading-relaxed font-sans max-h-[450px] overflow-y-auto">
                {writeResult || <span className="text-zinc-600 italic">Configure options and click Generate...</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. AI CODING WORKSPACE */}
      {activeTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={runCoding} className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-bold text-white text-base">KLYRO CODE Workspace</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Language</label>
                <select
                  value={codeLang}
                  onChange={(e) => setCodeLang(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                >
                  <option value="TypeScript">TypeScript / Node.js</option>
                  <option value="Python">Python</option>
                  <option value="Rust">Rust</option>
                  <option value="Go">Go</option>
                  <option value="Lua">Lua</option>
                  <option value="SQL">PostgreSQL / SQL</option>
                  <option value="Java">Java</option>
                  <option value="C++">C++</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Action</label>
                <select
                  value={codeAction}
                  onChange={(e) => setCodeAction(e.target.value)}
                  className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                >
                  <option value="generate">Generate Implementation</option>
                  <option value="debug">Debug & Fix Issues</option>
                  <option value="explain">Explain Logic</option>
                  <option value="refactor">Refactor & Optimize</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Prompt / Requirement</label>
              <textarea
                rows={3}
                required
                value={codePrompt}
                onChange={(e) => setCodePrompt(e.target.value)}
                placeholder="e.g. Implement a thread-safe LRU cache with expiration timeouts..."
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Existing Code (Optional)</label>
              <textarea
                rows={4}
                value={existingCode}
                onChange={(e) => setExistingCode(e.target.value)}
                placeholder="Paste code snippet to refactor or debug..."
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 font-mono text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <button
              type="submit"
              disabled={codeLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {codeLoading ? 'Compiling Code...' : 'Execute KLYRO CODE'}
            </button>
          </form>

          {/* Result Box */}
          <div className="glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Generated Code</span>
                {codeResult && (
                  <button
                    onClick={() => handleCopy(codeResult)}
                    className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                )}
              </div>
              <div className="p-4 rounded-xl bg-[#080810] border border-white/5 font-mono text-xs text-emerald-400 overflow-y-auto max-h-[450px] whitespace-pre-wrap">
                {codeResult || <span className="text-zinc-600 italic">Code output will appear here...</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. AI VISION WORKSPACE */}
      {activeTab === 'vision' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={runVision} className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-bold text-white text-base">Multimodal Image Understanding</h3>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Upload Visual Asset</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleVisionImageUpload}
                className="w-full text-xs text-zinc-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#8B5CF6] file:text-white hover:file:opacity-90 cursor-pointer"
              />
            </div>

            {visionImage && (
              <div className="rounded-xl overflow-hidden border border-white/10 max-h-48">
                <img src={visionImage} alt="Uploaded for analysis" className="w-full h-auto object-cover max-h-48" />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Visual Inquiry Prompt</label>
              <textarea
                rows={3}
                value={visionPrompt}
                onChange={(e) => setVisionPrompt(e.target.value)}
                placeholder="What details would you like analyzed in this image?"
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <button
              type="submit"
              disabled={visionLoading || !visionImage}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {visionLoading ? 'Analyzing Visual Data...' : 'Inspect Image with KLYRO Vision'}
            </button>
          </form>

          {/* Result Box */}
          <div className="glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Vision Analysis</span>
                {visionResult && (
                  <button
                    onClick={() => handleCopy(visionResult)}
                    className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
              <div className="whitespace-pre-wrap text-xs text-zinc-200 leading-relaxed font-sans max-h-[450px] overflow-y-auto">
                {visionResult || <span className="text-zinc-600 italic">Upload an image and run visual inspection...</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. AI RESEARCH WORKSPACE */}
      {activeTab === 'research' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={runResearch} className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-bold text-white text-base">KLYRO RESEARCH: Grounded Synthesis</h3>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Research Thesis or Question</label>
              <textarea
                rows={4}
                required
                value={researchQuery}
                onChange={(e) => setResearchQuery(e.target.value)}
                placeholder="e.g. Comparative benchmark of zero-knowledge rollup proofs vs optimistic rollups in Ethereum scaling..."
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Depth Calibration</label>
              <select
                value={researchDepth}
                onChange={(e) => setResearchDepth(e.target.value)}
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
              >
                <option value="Executive brief">Executive Brief</option>
                <option value="Comprehensive analysis">Comprehensive Analysis</option>
                <option value="Academic literature review">Academic Literature Review</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={researchLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {researchLoading ? 'Synthesizing Verified Literature...' : 'Conduct Deep Research'}
            </button>
          </form>

          {/* Result Box */}
          <div className="glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Research Dossier</span>
                {researchResult && (
                  <button
                    onClick={() => handleCopy(researchResult)}
                    className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
              <div className="whitespace-pre-wrap text-xs text-zinc-200 leading-relaxed font-sans max-h-[380px] overflow-y-auto">
                {researchResult || <span className="text-zinc-600 italic">Enter research question and execute...</span>}
              </div>

              {/* Citations */}
              {researchCitations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/10 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#A78BFA]">Verified Sources:</div>
                  {researchCitations.map((c, i) => (
                    <a
                      key={i}
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <span>[{i + 1}] {c.title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. AI DOCUMENTS WORKSPACE */}
      {activeTab === 'doc' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={runDocumentIngestion} className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-bold text-white text-base">Document Ingestion & Executive Summary</h3>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Document Name / Title</label>
              <input
                type="text"
                required
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g. Q3_Financial_Filing.txt"
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Document Text Payload</label>
              <textarea
                rows={7}
                required
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                placeholder="Paste the raw document contents, contract text, or technical spec..."
                className="w-full bg-[#171725] border border-white/10 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <button
              type="submit"
              disabled={docLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {docLoading ? 'Extracting Summary...' : 'Ingest & Generate Executive Summary'}
            </button>
          </form>

          {/* Result Box */}
          <div className="glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Executive Summary</span>
                {docResult && (
                  <button
                    onClick={() => handleCopy(docResult)}
                    className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
              <div className="whitespace-pre-wrap text-xs text-zinc-200 leading-relaxed font-sans max-h-[450px] overflow-y-auto">
                {docResult || <span className="text-zinc-600 italic">Ingested summary will display here...</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
