import React, { useEffect, useState } from 'react';
import {
  X,
  Copy,
  CheckCheck,
  Download,
  Code2,
  FileText,
  Minimize2,
} from 'lucide-react';

export interface CanvasArtifact {
  title: string;
  lang: string;
  content: string;
  isPrompt: boolean;
}

const EXT_MAP: Record<string, string> = {
  ts: 'ts',
  typescript: 'ts',
  tsx: 'tsx',
  js: 'js',
  javascript: 'js',
  jsx: 'jsx',
  py: 'py',
  python: 'py',
  html: 'html',
  css: 'css',
  json: 'json',
  sql: 'sql',
  sh: 'sh',
  bash: 'sh',
  shell: 'sh',
  md: 'md',
  markdown: 'md',
  yaml: 'yaml',
  yml: 'yml',
  xml: 'xml',
  java: 'java',
  go: 'go',
  rust: 'rs',
  rs: 'rs',
  cpp: 'cpp',
  c: 'c',
  cs: 'cs',
  php: 'php',
  ruby: 'rb',
  rb: 'rb',
  swift: 'swift',
  kotlin: 'kt',
  prompt: 'txt',
  text: 'txt',
  txt: 'txt',
};

export function detectBlockMeta(rawLang: string): {
  lang: string;
  label: string;
  isPrompt: boolean;
  ext: string;
} {
  const cleaned = (rawLang || '').trim().toLowerCase();
  const isPrompt =
    cleaned === 'prompt' ||
    cleaned === 'text' ||
    cleaned === 'txt' ||
    cleaned === 'plain' ||
    cleaned === 'plaintext';

  if (isPrompt) {
    return {
      lang: cleaned || 'prompt',
      label: cleaned === 'prompt' ? 'Prompt' : 'Prompt / Text',
      isPrompt: true,
      ext: 'txt',
    };
  }

  const label = cleaned ? cleaned.toUpperCase() : 'CODE';
  return {
    lang: cleaned || 'code',
    label,
    isPrompt: false,
    ext: EXT_MAP[cleaned] || 'txt',
  };
}

interface CanvasArtifactModalProps {
  artifact: CanvasArtifact | null;
  onClose: () => void;
}

export const CanvasArtifactModal: React.FC<CanvasArtifactModalProps> = ({
  artifact,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!artifact) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [artifact, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [artifact]);

  if (!artifact) return null;

  const meta = detectBlockMeta(artifact.lang);
  const lines = artifact.content.split('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(artifact.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const slug = artifact.isPrompt ? 'klyro-prompt' : `klyro-code`;
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-${Date.now()}.${meta.ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#07080F]/95 backdrop-blur-md flex flex-col animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={artifact.title}
    >
      {/* Fullscreen Top Toolbar */}
      <div className="h-14 px-4 sm:px-6 border-b border-white/10 bg-[#0D0F18] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              artifact.isPrompt
                ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#C4B5FD]'
            }`}
          >
            {artifact.isPrompt ? (
              <FileText className="w-4 h-4" />
            ) : (
              <Code2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white truncate">
                {artifact.title}
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-white/[0.08] text-zinc-300">
                {meta.label}
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">
              {lines.length} {lines.length === 1 ? 'line' : 'lines'} •{' '}
              {artifact.content.length.toLocaleString()} chars
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-zinc-100 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-zinc-100 transition-colors cursor-pointer"
            title="Download file"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
            title="Exit fullscreen (Esc)"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Close</span>
            <X className="w-3.5 h-3.5 sm:hidden" />
          </button>
        </div>
      </div>

      {/* Fullscreen Content Area */}
      <div className="flex-1 overflow-auto p-4 sm:p-8">
        <div className="max-w-5xl mx-auto rounded-2xl border border-white/10 bg-[#0B0C14] shadow-2xl overflow-hidden">
          {artifact.isPrompt ? (
            <div className="p-6 sm:p-8 text-sm sm:text-[15px] text-zinc-100 leading-7 whitespace-pre-wrap break-words font-sans">
              {artifact.content}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-[13px] font-mono leading-6">
                <tbody>
                  {lines.map((line, i) => (
                    <tr key={i} className="hover:bg-white/[0.03]">
                      <td className="select-none text-right pr-4 pl-4 py-0 text-zinc-600 align-top w-12 border-r border-white/[0.05]">
                        {i + 1}
                      </td>
                      <td className="pl-4 pr-6 py-0 text-zinc-200 whitespace-pre">
                        {line || ' '}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
