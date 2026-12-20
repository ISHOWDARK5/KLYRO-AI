import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Trash2,
  Edit2,
  Copy,
  CheckCheck,
  Paperclip,
  X,
  Search,
  Sparkles,
  ShieldAlert,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Globe,
  Brain,
  Plug,
  AudioLines,
  Wrench,
  Snowflake,
  PartyPopper,
  PanelLeft,
  SquarePen,
  Box,
  Cable,
  BookOpen,
  CreditCard,
  Download,
  Code2,
  Lightbulb,
  Pencil,
  LayoutDashboard,
  Key,
  Settings,
  LogOut,
  Check,
  Maximize2,
  FileText,
  Plus,
  Library,
  FolderKanban,
  ArrowUpCircle,
  MonitorSmartphone,
  HelpCircle,
  KeyRound,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiClient, ModelItem, StreamPacket } from '../../lib/api.ts';
import {
  auth,
  saveConversationToFirestore,
  saveMessageToFirestore,
  deleteConversationFromFirestore,
} from '../../lib/firebase.ts';
import {
  getSoundSettings,
  saveSoundSettings,
  playSendSound,
  playCompleteSound,
} from '../../lib/soundEffects.ts';
import { UpgradeModal } from '../../components/UpgradeModal.tsx';
import { PluginsMcpModal } from '../../components/PluginsMcpModal.tsx';
import { VoiceAssistantModal } from '../../components/VoiceAssistantModal.tsx';
import { ModelSwitcher, ReasoningEffort } from '../../components/ModelSwitcher.tsx';
import { PermissionModeMenu, PermissionMode } from '../../components/PermissionModeMenu.tsx';
import {
  CanvasArtifactModal,
  CanvasArtifact,
  detectBlockMeta,
} from '../../components/CanvasArtifactModal.tsx';
import {
  SeasonalChatHeroBadge,
  SeasonalComposerBanner,
  SeasonOverride,
  useSeasonalMode,
} from '../../components/SeasonalTheme.tsx';
import { navigateToAppRoute } from '../../utils/router.ts';

interface ChatPageProps {
  navigate?: (path: string) => void;
  onOpenUpgrade?: (tier?: 'pro' | 'ultra') => void;
}

interface MessageItem {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: string;
  isThinking?: boolean;
  thinkingSeconds?: number;
  searchStatus?: { query: string; phase: 'searching' | 'done' };
  toolsUsed?: string[];
  model_used?: string;
  citations?: Array<{ title: string; url: string; snippet?: string }>;
  attachments?: Array<{ name: string; type: string; data?: string }>;
}

/**
 * Lag-free Markdown + dedicated Code/Prompt column card renderer with Fullscreen Canvas trigger.
 */
const FormattedMessageContent: React.FC<{
  content: string;
  isStreaming?: boolean;
  onOpenFullscreen: (artifact: CanvasArtifact) => void;
}> = React.memo(({ content, isStreaming = false, onOpenFullscreen }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  // Parse content into closed fenced blocks, trailing unclosed fenced block (while streaming), and prose
  const blocks: Array<
    | { kind: 'code'; lang: string; body: string }
    | { kind: 'streaming_code'; lang: string; body: string }
    | { kind: 'text'; body: string }
  > = [];

  const fenceRegex = /```([\w-]*)[ \t]*\r?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ kind: 'text', body: content.slice(lastIndex, match.index) });
    }
    blocks.push({ kind: 'code', lang: match[1] || 'code', body: match[2].replace(/\n$/, '') });
    lastIndex = fenceRegex.lastIndex;
  }

  const tail = content.slice(lastIndex);
  if (tail) {
    const openMatch = tail.match(/```([\w-]*)[ \t]*\r?\n?([\s\S]*)$/);
    if (openMatch && openMatch.index !== undefined) {
      if (openMatch.index > 0) {
        blocks.push({ kind: 'text', body: tail.slice(0, openMatch.index) });
      }
      if (isStreaming) {
        blocks.push({
          kind: 'streaming_code',
          lang: openMatch[1] || 'code',
          body: openMatch[2] || '',
        });
      } else {
        blocks.push({
          kind: 'code',
          lang: openMatch[1] || 'code',
          body: (openMatch[2] || '').replace(/```$/, '').replace(/\n$/, ''),
        });
      }
    } else {
      blocks.push({ kind: 'text', body: tail });
    }
  }

  const toSafeHref = (rawUrl: string): string | null => {
    const trimmed = rawUrl.trim();
    const withProtocol = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  };

  const renderInline = (text: string) => {
    const tokenRegex = /(`[^`]+`|\[[^\]\n]+\]\((?:https?:\/\/|www\.)[^)\s]+\)|\*\*[^*]+\*\*|(?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?'"])/gi;
    const parts = text.split(tokenRegex);
    return parts.map((part, i) => {
      if (!part) return null;
      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 mx-0.5 rounded-md bg-white/10 text-[#E9D5FF] font-mono text-[12px]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      const mdLinkMatch = part.match(/^\[([^\]\n]+)\]\(((?:https?:\/\/|www\.)[^)\s]+)\)$/i);
      if (mdLinkMatch) {
        const href = toSafeHref(mdLinkMatch[2]);
        if (href) {
          return (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-300 hover:text-sky-200 font-medium underline decoration-sky-400/40 underline-offset-2 transition-colors break-all"
            >
              <span>{mdLinkMatch[1]}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
            </a>
          );
        }
      }
      if (/^(?:https?:\/\/|www\.)/i.test(part)) {
        const href = toSafeHref(part);
        if (href) {
          let label = part;
          try {
            const u = new URL(href);
            label = u.hostname.replace(/^www\./i, '') + (u.pathname && u.pathname !== '/' ? u.pathname : '');
            if (label.length > 48) label = label.slice(0, 45) + '...';
          } catch {
            // keep raw label
          }
          return (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-300 hover:text-sky-200 font-medium underline decoration-sky-400/40 underline-offset-2 transition-colors break-all"
            >
              <span>{label}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
            </a>
          );
        }
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={i} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const renderArtifactCard = (keyId: string, rawLang: string, body: string, forcePrompt = false) => {
    const meta = detectBlockMeta(forcePrompt ? 'prompt' : rawLang);
    const isPrompt = forcePrompt || meta.isPrompt;
    const lineCount = body.split('\n').length;
    const title = isPrompt ? 'Generated Prompt' : `${meta.label} Code`;

    return (
      <div
        key={keyId}
        className={`rounded-2xl overflow-hidden border my-2.5 shadow-lg ${
          isPrompt
            ? 'border-sky-400/25 bg-[#0C1220]'
            : 'border-white/12 bg-[#0A0B13]'
        }`}
      >
        <div
          className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 text-[11px] ${
            isPrompt
              ? 'bg-sky-500/[0.08] border-sky-400/15 text-sky-200'
              : 'bg-[#131522] border-white/[0.08] text-zinc-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isPrompt ? (
              <FileText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            ) : (
              <Code2 className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
            )}
            <span className="font-semibold uppercase tracking-wider truncate">
              {meta.label}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono shrink-0">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(keyId, body)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Copy"
            >
              {copiedKey === keyId ? (
                <>
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 hidden sm:inline">Copied</span>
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
              onClick={() =>
                onOpenFullscreen({
                  title,
                  lang: isPrompt ? 'prompt' : meta.lang,
                  content: body,
                  isPrompt,
                })
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.07] hover:bg-white/[0.15] text-zinc-200 hover:text-white transition-colors cursor-pointer"
              title="Open fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          </div>
        </div>

        {isPrompt ? (
          <div className="p-4 max-h-64 overflow-y-auto text-[13px] leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
            {body}
          </div>
        ) : (
          <pre className="p-3.5 max-h-72 overflow-auto text-xs font-mono text-zinc-200 leading-relaxed">
            <code>{body}</code>
          </pre>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3 text-sm leading-relaxed text-zinc-200 break-words">
      {blocks.map((blk, idx) => {
        if (blk.kind === 'code') {
          return renderArtifactCard(`code-${idx}`, blk.lang, blk.body, false);
        }

        if (blk.kind === 'streaming_code') {
          const meta = detectBlockMeta(blk.lang);
          const lineCount = Math.max(1, blk.body.split('\n').length);
          return (
            <div
              key={`stream-${idx}`}
              className="rounded-2xl border border-white/12 bg-[#0D0F19] px-4 py-3.5 my-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    meta.isPrompt
                      ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                      : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#C4B5FD]'
                  }`}
                >
                  {meta.isPrompt ? (
                    <FileText className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Code2 className="w-4 h-4 animate-pulse" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold animate-text-shimmer truncate">
                    {meta.isPrompt
                      ? 'Generating prompt...'
                      : `Generating ${meta.label} code...`}
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono">
                    {lineCount} {lineCount === 1 ? 'line' : 'lines'} written • Opens when complete
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenFullscreen({
                    title: meta.isPrompt ? 'Generated Prompt' : `${meta.label} Code`,
                    lang: meta.lang,
                    content: blk.body,
                    isPrompt: meta.isPrompt,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-[11px] font-medium text-zinc-200 shrink-0 cursor-pointer"
                title="View fullscreen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>
            </div>
          );
        }

        // Group consecutive `> ` blockquote lines into dedicated Prompt cards
        const lines = blk.body.split('\n');
        const nodes: React.ReactNode[] = [];
        let quoteBuffer: string[] = [];

        const flushQuote = (flushKey: string) => {
          if (quoteBuffer.length === 0) return;
          const quoteText = quoteBuffer.join('\n').trim();
          quoteBuffer = [];
          if (!quoteText) return;
          if (isStreaming && idx === blocks.length - 1) {
            nodes.push(
              <div
                key={`qstream-${flushKey}`}
                className="rounded-2xl border border-sky-400/20 bg-[#0C1220] px-4 py-3 my-2 flex items-center gap-3"
              >
                <FileText className="w-4 h-4 text-sky-300 animate-pulse shrink-0" />
                <span className="text-xs font-medium animate-text-shimmer">
                  Generating prompt...
                </span>
              </div>
            );
          } else {
            nodes.push(renderArtifactCard(`quote-${flushKey}`, 'prompt', quoteText, true));
          }
        };

        lines.forEach((line, lIdx) => {
          if (/^\s*>\s?/.test(line)) {
            quoteBuffer.push(line.replace(/^\s*>\s?/, ''));
            return;
          }
          flushQuote(`${idx}-${lIdx}`);
          if (!line.trim()) {
            nodes.push(<div key={`sp-${idx}-${lIdx}`} className="h-1.5" />);
          } else if (line.startsWith('### ')) {
            nodes.push(
              <h4 key={`h4-${idx}-${lIdx}`} className="text-sm font-bold text-white pt-1">
                {renderInline(line.slice(4))}
              </h4>
            );
          } else if (line.startsWith('## ')) {
            nodes.push(
              <h3 key={`h3-${idx}-${lIdx}`} className="text-base font-bold text-white pt-1.5">
                {renderInline(line.slice(3))}
              </h3>
            );
          } else if (line.startsWith('# ')) {
            nodes.push(
              <h2 key={`h2-${idx}-${lIdx}`} className="text-lg font-extrabold text-white pt-2">
                {renderInline(line.slice(2))}
              </h2>
            );
          } else {
            nodes.push(
              <p key={`p-${idx}-${lIdx}`} className="whitespace-pre-wrap">
                {renderInline(line)}
              </p>
            );
          }
        });
        flushQuote(`${idx}-end`);

        return (
          <div key={`txt-${idx}`} className="space-y-1.5">
            {nodes}
          </div>
        );
      })}
    </div>
  );
});

export const ChatPage: React.FC<ChatPageProps> = ({ navigate: navigateProp, onOpenUpgrade }) => {
  const { user, profile, subscription, logout } = useAuth();
  const { season, override: seasonOverride, updateOverride: setSeasonOverride } = useSeasonalMode();

  const navigate = (path: string) => {
    if (navigateProp) {
      navigateProp(path);
    } else {
      navigateToAppRoute(path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [models, setModels] = useState<ModelItem[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('klyro-flash');

  // ChatGPT-style Feature Toggles
  const [webSearchEnabled, setWebSearchEnabled] = useState<boolean>(false);
  const [deepThinkingEnabled, setDeepThinkingEnabled] = useState<boolean>(false);
  const [usePluginsEnabled, setUsePluginsEnabled] = useState<boolean>(true);
  const [activeIntegrationsCount, setActiveIntegrationsCount] = useState<number>(3);
  const [expandedThinkingMap, setExpandedThinkingMap] = useState<Record<number, boolean>>({});

  // Input & streaming states
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [attachedFiles, setAttachedFiles] = useState<Array<{ name: string; type: string; data: string }>>([]);
  const [authNotice, setAuthNotice] = useState<string>('');

  // UI Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [permissionMenuOpen, setPermissionMenuOpen] = useState(false);
  const [effort, setEffort] = useState<ReasoningEffort>(() => {
    try {
      const saved = localStorage.getItem('klyro_reasoning_effort');
      if (saved === 'low' || saved === 'medium' || saved === 'high' || saved === 'extra' || saved === 'max') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'medium';
  });
  const [permissionMode, setPermissionMode] = useState<PermissionMode>(() => {
    try {
      const saved = localStorage.getItem('klyro_permission_mode');
      if (saved === 'manual' || saved === 'auto') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const [pendingPermissionAction, setPendingPermissionAction] = useState<{ text: string } | null>(null);
  const [canvasArtifact, setCanvasArtifact] = useState<CanvasArtifact | null>(null);
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);
  const [pluginsModalOpen, setPluginsModalOpen] = useState(false);
  const [pluginsModalTab, setPluginsModalTab] = useState<'plugins' | 'mcp'>('plugins');
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  // Inline conversation rename & delete states (zero browser alert/prompt/confirm)
  const [renamingConvId, setRenamingConvId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deletingConvId, setDeletingConvId] = useState<string | null>(null);

  const [sendSoundEnabled, setSendSoundEnabled] = useState<boolean>(() => getSoundSettings().sendSoundEnabled);
  const [completeSoundEnabled, setCompleteSoundEnabled] = useState<boolean>(() => getSoundSettings().completeSoundEnabled);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarSearchOpen, setSidebarSearchOpen] = useState(false);
  const [recentsExpanded, setRecentsExpanded] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem('klyro_language') || 'English';
    } catch {
      return 'English';
    }
  });
  const [upgradeTarget, setUpgradeTarget] = useState<{ id: string; name: string; tier: string } | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Capture PWA install prompt if supported by browser
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        setDeferredInstallPrompt(null);
        return;
      } catch {
        // fallback to guide
      }
    }
    setDrawerOpen(false);
    setPwaGuideOpen(true);
  };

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

  useEffect(() => {
    setBannerDismissed(false);
  }, [season]);

  const cycleSeasonPreview = () => {
    if (season === 'christmas') {
      setSeasonOverride('newyear');
    } else if (season === 'newyear') {
      setSeasonOverride('auto');
    } else {
      setSeasonOverride('christmas');
    }
    setBannerDismissed(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  useEffect(() => {
    loadModels();
    if (user) {
      loadConversations();
      loadIntegrationCount();
    } else {
      setConversations([]);
      setActiveConvId(null);
    }
  }, [user?.id, subscription?.plan_tier]);

  const loadIntegrationCount = async () => {
    if (!user) return;
    try {
      const [pRes, mRes] = await Promise.all([
        ApiClient.getPlugins(),
        ApiClient.getMcpServers(),
      ]);
      const count =
        (pRes.plugins || []).filter((p) => p.enabled).length +
        (mRes.servers || []).filter((s) => s.enabled).length;
      setActiveIntegrationsCount(count);
    } catch {
      // ignore
    }
  };

  const loadModels = async () => {
    try {
      const res = await ApiClient.getModels();
      if (res.models && res.models.length > 0) {
        setModels(res.models);
        const saved = localStorage.getItem('klyro_preferred_model');
        if (saved && res.models.some((m) => m.id === saved)) {
          setSelectedModelId(saved);
        }
      }
    } catch {
      // Keep built-in fallback model catalog active if backend is still warming up
    }
  };

  const loadConversations = async () => {
    if (!user) return;
    try {
      const res = await ApiClient.getConversations();
      const convList = res.conversations || [];
      setConversations(convList);

      const activeSaved = localStorage.getItem('klyro_active_conv');
      if (activeSaved && convList.some((c) => c.id === activeSaved)) {
        selectConversation(activeSaved);
      } else {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to fetch conversations', err);
    }
  };

  const selectConversation = async (convId: string) => {
    setActiveConvId(convId);
    setDrawerOpen(false);
    localStorage.setItem('klyro_active_conv', convId);
    try {
      const data = await ApiClient.getConversation(convId);
      setMessages(data.messages || []);
      if (data.conversation?.model_id) {
        setSelectedModelId(data.conversation.model_id);
      }
    } catch (err) {
      console.error('Failed to load conversation details', err);
    }
  };

  const startNewConversation = async () => {
    setDrawerOpen(false);
    setMessages([]);
    setAuthNotice('');
    if (!user) {
      setActiveConvId(null);
      return;
    }
    try {
      const res = await ApiClient.createConversation(selectedModelId, 'New Conversation');
      const newConv = res.conversation;
      setConversations((prev) => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      localStorage.setItem('klyro_active_conv', newConv.id);
    } catch (err) {
      console.error('Failed to create new conversation', err);
    }
  };

  const confirmDeleteConversation = async (convId: string) => {
    try {
      await ApiClient.deleteConversation(convId);
      if (auth.currentUser?.emailVerified) {
        await deleteConversationFromFirestore(convId).catch(() => {});
      }
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);
      setDeletingConvId(null);
      if (activeConvId === convId) {
        if (remaining.length > 0) {
          selectConversation(remaining[0].id);
        } else {
          setActiveConvId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation', err);
    }
  };

  const submitRenameConversation = async (convId: string) => {
    if (!renameDraft.trim()) {
      setRenamingConvId(null);
      return;
    }
    const nextTitle = renameDraft.trim();
    try {
      const res = await fetch(`/api/conversations/${convId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('klyro_token')}`,
        },
        body: JSON.stringify({ title: nextTitle }),
      });
      const data = await res.json();
      setConversations((prev) => prev.map((c) => (c.id === convId ? data.conversation : c)));
      if (auth.currentUser?.emailVerified) {
        await saveConversationToFirestore({
          id: convId,
          title: nextTitle,
          modelId: selectedModelId,
        }).catch(() => {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRenamingConvId(null);
    }
  };

  const handleModelSelect = (model: ModelItem) => {
    if (!model.user_has_access) {
      setModelSelectorOpen(false);
      if (!user) {
        navigate('/auth/login');
        return;
      }
      if (onOpenUpgrade) {
        onOpenUpgrade(model.access_tier === 'ultra' ? 'ultra' : 'pro');
      } else {
        setUpgradeTarget({
          id: model.id,
          name: model.display_name,
          tier: model.access_tier === 'ultra' ? 'ultra' : 'pro',
        });
      }
      return;
    }
    setSelectedModelId(model.id);
    localStorage.setItem('klyro_preferred_model', model.id);
    setModelSelectorOpen(false);

    if (activeConvId && user) {
      fetch(`/api/conversations/${activeConvId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('klyro_token')}`,
        },
        body: JSON.stringify({ model_id: model.id }),
      }).catch(() => {});
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setAttachedFiles((prev) => [...prev, { name: file.name, type: file.type, data: base64 }]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const openIntegrationsModal = (tab: 'plugins' | 'mcp') => {
    if (!user) {
      setDrawerOpen(false);
      navigate('/auth/login');
      return;
    }
    setDrawerOpen(false);
    setPluginsModalTab(tab);
    setUsePluginsEnabled(true);
    setPluginsModalOpen(true);
  };

  const openVoiceAssistant = () => {
    if (!user) {
      navigate('/auth/login');
      return;
    }
    setVoiceModalOpen(true);
  };

  const handleSendMessage = async (textOverride?: string, skipPermissionCheck = false) => {
    const textToSend = textOverride ?? inputPrompt;
    if ((!textToSend.trim() && attachedFiles.length === 0) || isStreaming) return;

    if (!user) {
      setAuthNotice('Sign in or create a free KLYRO account to start chatting with KLYRO AI.');
      return;
    }
    setAuthNotice('');

    if (
      !skipPermissionCheck &&
      permissionMode === 'manual' &&
      (webSearchEnabled || (usePluginsEnabled && activeIntegrationsCount > 0))
    ) {
      setPendingPermissionAction({ text: textToSend });
      return;
    }
    setPendingPermissionAction(null);

    const selectedModel = models.find((m) => m.id === selectedModelId);
    if (selectedModel && !selectedModel.user_has_access) {
      setUpgradeTarget({
        id: selectedModel.id,
        name: selectedModel.display_name,
        tier: selectedModel.access_tier === 'ultra' ? 'ultra' : 'pro',
      });
      return;
    }

    let convId = activeConvId;
    const autoTitle =
      textToSend.trim().slice(0, 40) + (textToSend.trim().length > 40 ? '...' : '') ||
      'New Conversation';

    if (!convId) {
      try {
        const res = await ApiClient.createConversation(selectedModelId, autoTitle);
        convId = res.conversation.id;
        setConversations((prev) => [res.conversation, ...prev]);
        setActiveConvId(convId);
        localStorage.setItem('klyro_active_conv', convId!);
      } catch (err) {
        console.error('Could not initialize conversation', err);
      }
    }

    const currentAttachments = [...attachedFiles];
    const userMsgId = `msg_u_${Date.now()}`;
    const userMessage: MessageItem = {
      id: userMsgId,
      role: 'user',
      content: textToSend,
      attachments: currentAttachments,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputPrompt('');
    setAttachedFiles([]);
    setIsStreaming(true);

    if (sendSoundEnabled) {
      playSendSound();
    }

    // Sync user turn to backend + Firestore (wait for parent conversation doc before writing message doc)
    if (convId) {
      ApiClient.addMessage(convId, {
        role: 'user',
        content: textToSend,
        model_used: selectedModelId,
        attachments: currentAttachments,
      }).catch(console.error);

      const currentConv = conversations.find((c) => c.id === convId);
      const convTitle =
        currentConv && currentConv.title !== 'New Conversation' ? currentConv.title : autoTitle;

      if (currentConv && currentConv.title === 'New Conversation' && textToSend.trim()) {
        fetch(`/api/conversations/${convId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('klyro_token')}`,
          },
          body: JSON.stringify({ title: autoTitle }),
        })
          .then(() => {
            setConversations((prev) =>
              prev.map((c) => (c.id === convId ? { ...c, title: autoTitle } : c))
            );
          })
          .catch(() => {});
      }

      if (auth.currentUser?.emailVerified) {
        saveConversationToFirestore({
          id: convId,
          title: convTitle,
          modelId: selectedModelId,
        })
          .then(() =>
            saveMessageToFirestore(convId!, {
              id: userMsgId,
              role: 'user',
              content: textToSend,
              modelUsed: selectedModelId,
            })
          )
          .catch(() => {});
      }
    }

    const startedAt = Date.now();
    let assistantText = '';
    let thinkingText = '';
    let collectedCitations: Array<{ title: string; url: string; snippet?: string }> = [];
    let toolsUsed: string[] = [];

    const placeholder: MessageItem = {
      role: 'assistant',
      content: '',
      thinking: '',
      isThinking:
        deepThinkingEnabled ||
        selectedModelId === 'klyro-ultra' ||
        selectedModelId === 'klyro-2-ultra' ||
        effort === 'high' ||
        effort === 'extra' ||
        effort === 'max',
      searchStatus: webSearchEnabled
        ? { query: textToSend.slice(0, 72), phase: 'searching' }
        : undefined,
      toolsUsed: [],
      model_used: selectedModelId,
    };

    setMessages([...newMessages, placeholder]);

    await ApiClient.streamChat(
      selectedModelId,
      newMessages.map((m) => ({
        role: m.role,
        content: m.content,
        attachments: m.attachments,
      })),
      (delta) => {
        assistantText += delta;
        const elapsed = Number(((Date.now() - startedAt) / 1000).toFixed(1));
        setMessages((prev) => {
          const clone = [...prev];
          clone[clone.length - 1] = {
            ...clone[clone.length - 1],
            content: assistantText,
            isThinking: false,
            thinkingSeconds: thinkingText ? elapsed : clone[clone.length - 1].thinkingSeconds,
            model_used: selectedModelId,
          };
          return clone;
        });
      },
      () => {
        setIsStreaming(false);
        const elapsed = Number(((Date.now() - startedAt) / 1000).toFixed(1));
        setMessages((prev) => {
          const clone = [...prev];
          clone[clone.length - 1] = {
            ...clone[clone.length - 1],
            isThinking: false,
            thinkingSeconds: thinkingText ? elapsed : undefined,
            searchStatus: clone[clone.length - 1].searchStatus
              ? { ...clone[clone.length - 1].searchStatus!, phase: 'done' }
              : undefined,
          };
          return clone;
        });
        if (completeSoundEnabled) {
          playCompleteSound();
        }
        if (convId) {
          ApiClient.addMessage(convId, {
            role: 'assistant',
            content: assistantText,
            model_used: selectedModelId,
            citations: collectedCitations,
          }).catch(console.error);

          if (auth.currentUser?.emailVerified && assistantText.trim()) {
            const assistantMsgId = `msg_a_${Date.now()}`;
            saveMessageToFirestore(convId, {
              id: assistantMsgId,
              role: 'assistant',
              content: assistantText,
              modelUsed: selectedModelId,
            }).catch(() => {});
          }
        }
      },
      (err) => {
        setIsStreaming(false);
        if (err.code === 'PREMIUM_ACCESS_REQUIRED') {
          setUpgradeTarget({
            id: selectedModelId,
            name: selectedModel?.display_name || 'KLYRO Model',
            tier: selectedModel?.access_tier === 'ultra' ? 'ultra' : 'pro',
          });
        }
        setMessages((prev) => {
          const clone = [...prev];
          clone[clone.length - 1] = {
            ...clone[clone.length - 1],
            isThinking: false,
            searchStatus: undefined,
            content: `⚠️ ${err.message || 'Model execution halted.'}`,
            model_used: selectedModelId,
          };
          return clone;
        });
      },
      {
        webSearch: webSearchEnabled,
        deepThinking: deepThinkingEnabled,
        usePlugins: usePluginsEnabled,
        effort,
        permissionMode,
        onPacket: (packet: StreamPacket) => {
          if (packet.type === 'search_status' && packet.phase) {
            setMessages((prev) => {
              const clone = [...prev];
              clone[clone.length - 1] = {
                ...clone[clone.length - 1],
                searchStatus: {
                  query: packet.query || textToSend.slice(0, 72),
                  phase: packet.phase!,
                },
              };
              return clone;
            });
          } else if (packet.type === 'thinking' && packet.text) {
            thinkingText += packet.text;
            setMessages((prev) => {
              const clone = [...prev];
              clone[clone.length - 1] = {
                ...clone[clone.length - 1],
                thinking: thinkingText,
                isThinking: true,
              };
              return clone;
            });
          } else if (packet.type === 'tool_call' && packet.toolName) {
            toolsUsed = Array.from(new Set([...toolsUsed, packet.toolName]));
            setMessages((prev) => {
              const clone = [...prev];
              clone[clone.length - 1] = {
                ...clone[clone.length - 1],
                toolsUsed: [...toolsUsed],
              };
              return clone;
            });
          } else if (packet.type === 'citations' && packet.citations) {
            collectedCitations = packet.citations;
            setMessages((prev) => {
              const clone = [...prev];
              clone[clone.length - 1] = {
                ...clone[clone.length - 1],
                citations: collectedCitations,
              };
              return clone;
            });
          }
        },
      }
    );
  };

  const copyMessage = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const readMessageAloud = async (text: string, idx: number) => {
    if (speakingIndex === idx) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }
    setSpeakingIndex(idx);
    if (localStorage.getItem('klyro_token')) {
      try {
        const tts = await Promise.race([
          ApiClient.synthesizeVoice(text),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
        ]);
        if (tts && tts.audioBase64 && tts.mimeType) {
          const audio = new Audio(`data:${tts.mimeType};base64,${tts.audioBase64}`);
          audio.onended = () => setSpeakingIndex(null);
          audio.onerror = () => setSpeakingIndex(null);
          await audio.play();
          return;
        }
      } catch {
        // fallback to browser speech
      }
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const clean = text.replace(/```[\s\S]*?```/g, ' Code block omitted. ').replace(/[#*`>_~[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
      const chunks = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
      let i = 0;
      const playNext = () => {
        if (i >= chunks.length) {
          setSpeakingIndex(null);
          return;
        }
        const utter = new SpeechSynthesisUtterance(chunks[i].trim());
        i += 1;
        utter.rate = 1.02;
        utter.onend = playNext;
        utter.onerror = () => setSpeakingIndex(null);
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utter);
      };
      playNext();
    } else {
      setSpeakingIndex(null);
    }
  };

  const currentModel = models.find((m) => m.id === selectedModelId) || {
    id: 'klyro-2-flash',
    display_name: 'KLYRO-2.0 FLASH',
    tagline: 'Blazing-fast everyday intelligence',
    description: 'Optimized for instant responses and general queries.',
    category: 'Fast AI',
    access_tier: 'free' as const,
    backend_model_identifier: 'gpt-4o-mini',
    context_window: 128000,
    max_output_tokens: 8192,
    supports_streaming: true,
    supports_vision: false,
    supports_tools: true,
    supports_research: false,
    input_cost_per_million: 0.075,
    output_cost_per_million: 0.3,
    user_has_access: true,
    user_daily_limit: 200,
    user_minute_limit: 20,
  };

  const filteredConversations = conversations.filter((c) =>
    (c.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Exact 2x2 starter prompt pills matching attached screenshots
  const starterChips = [
    {
      label: 'Write code',
      icon: Code2,
      iconColor: 'text-sky-400',
      prompt: 'Write a clean, production-ready TypeScript React hook for debounced search with abort controller cleanup.',
      enableThink: false,
    },
    {
      label: 'Explain a concept',
      icon: Lightbulb,
      iconColor: 'text-amber-400',
      prompt: 'Explain how transformer attention mechanisms work using a clear, intuitive mental model.',
      enableThink: true,
    },
    {
      label: 'Draft an email',
      icon: Pencil,
      iconColor: 'text-violet-400',
      prompt: 'Draft a concise, persuasive product launch update email for engineering stakeholders.',
      enableThink: false,
    },
    {
      label: 'Brainstorm ideas',
      icon: Sparkles,
      iconColor: 'text-emerald-400',
      prompt: 'Brainstorm 5 high-impact AI workflow automations for a modern developer tools team.',
      enableThink: false,
    },
  ];

  const shortModelTag = currentModel.display_name;

  const getModelDisplayName = (modelId?: string): string => {
    const id = modelId || currentModel.id;
    const match = models.find((m) => m.id === id);
    if (match?.display_name) return match.display_name;
    const fallbackMap: Record<string, string> = {
      'klyro-flash': 'KLYRO-1.0 FLASH',
      'klyro-lite': 'KLYRO-1.0 LITE',
      'klyro-pro': 'KLYRO-1.0 PRO',
      'klyro-ultra': 'KLYRO-1.0 ULTRA',
      'klyro-code': 'KLYRO-1.0 CODE',
      'klyro-vision': 'KLYRO-1.0 VISION',
      'klyro-research': 'KLYRO-1.0 RESEARCH',
      'klyro-2-flash': 'KLYRO-2.0 FLASH',
      'klyro-2-lite': 'KLYRO-2.0 LITE',
      'klyro-2-pro': 'KLYRO-2.0 PRO',
      'klyro-2-ultra': 'KLYRO-2.0 ULTRA',
      'klyro-2-code': 'KLYRO-2.0 CODE',
      'klyro-2-vision': 'KLYRO-2.0 VISION',
      'klyro-2-research': 'KLYRO-2.0 RESEARCH',
    };
    return fallbackMap[id] || id;
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-transparent text-white overflow-hidden relative">
      {/* Subtle Ambient Top Festive Radial Glow */}
      {season === 'christmas' && (
        <div className="pointer-events-none absolute top-0 inset-x-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.16),rgba(245,158,11,0.06),transparent_75%)] z-0 animate-pulse-slow" />
      )}
      {season === 'newyear' && (
        <div className="pointer-events-none absolute top-0 inset-x-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.16),rgba(139,92,246,0.1),transparent_75%)] z-0 animate-pulse-slow" />
      )}

      {/* Claude-Style Slide-Out Sidebar & Account Popover Menu */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
            onClick={() => {
              setAccountMenuOpen(false);
              setLanguageMenuOpen(false);
              setDrawerOpen(false);
            }}
          />
          <aside className="relative w-[276px] max-w-[85vw] bg-[#141414] border-r border-white/[0.08] h-full z-10 flex flex-col justify-between shadow-2xl">
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Top Brand Row: Collapse Icon + Serif Wordmark */}
              <div className="px-4 h-14 flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setDrawerOpen(false);
                  }}
                  aria-label="Close sidebar"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
                >
                  <PanelLeft className="w-[18px] h-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/');
                  }}
                  className="text-[20px] font-semibold tracking-tight text-[#F5F5F4] font-serif cursor-pointer"
                >
                  KLYRO
                </button>
              </div>

              {/* Scrollable Primary Nav + Recents */}
              <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
                {/* Primary Pill + New Button */}
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    startNewConversation();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] text-sm font-medium text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-zinc-200" />
                  <span>New</span>
                </button>

                {/* Primary Vertical Nav List */}
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setSidebarSearchOpen((prev) => !prev)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[14px] text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-zinc-300" />
                    <span>Search</span>
                  </button>

                  {sidebarSearchOpen && (
                    <div className="px-2 pb-1.5 pt-1">
                      <input
                        type="text"
                        autoFocus
                        placeholder="Search chats..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#1E1E1E] border border-white/12 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(user ? '/app' : '/auth/login');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[14px] text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <FolderKanban className="w-4 h-4 text-zinc-300" />
                    <span>Projects</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(user ? '/app/library' : '/auth/login');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[14px] text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Library className="w-4 h-4 text-zinc-300" />
                    <span>Your library</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(user ? '/app/models' : '/models');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[14px] text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Box className="w-4 h-4 text-zinc-300" />
                    <span>Explore</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-white/[0.1] text-[10px] font-medium text-zinc-300">
                      Beta
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openIntegrationsModal('plugins')}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[14px] text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Plug className="w-4 h-4 text-zinc-300" />
                    <span>Plugins</span>
                  </button>
                </div>

                {/* Collapsible Recents Section */}
                <div className="space-y-1 pt-1">
                  <button
                    type="button"
                    onClick={() => setRecentsExpanded((prev) => !prev)}
                    className="w-full flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                  >
                    <span>Recents</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        recentsExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>

                  {recentsExpanded && (
                    <div className="space-y-0.5">
                      {!user ? (
                        <div className="px-3 py-2 text-xs text-zinc-500">
                          Sign in to save your chats
                        </div>
                      ) : filteredConversations.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-zinc-500">No recent chats yet</div>
                      ) : (
                        <>
                          {filteredConversations.slice(0, 12).map((c) => {
                            const isActive = activeConvId === c.id;
                            const isRenaming = renamingConvId === c.id;
                            const isConfirmingDelete = deletingConvId === c.id;

                            return (
                              <div
                                key={c.id}
                                onClick={() => {
                                  if (!isRenaming && !isConfirmingDelete) selectConversation(c.id);
                                }}
                                className={`group px-3 py-2 rounded-lg text-[13.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-white/[0.1] text-white font-medium'
                                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                                }`}
                              >
                                {isRenaming ? (
                                  <div
                                    className="flex items-center gap-1.5 flex-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <input
                                      type="text"
                                      value={renameDraft}
                                      onChange={(e) => setRenameDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') submitRenameConversation(c.id);
                                        if (e.key === 'Escape') setRenamingConvId(null);
                                      }}
                                      autoFocus
                                      className="flex-1 bg-[#0C0C0C] border border-white/20 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => submitRenameConversation(c.id)}
                                      className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : isConfirmingDelete ? (
                                  <div
                                    className="flex items-center justify-between flex-1 gap-2"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <span className="text-[11px] text-red-300">Delete?</span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => confirmDeleteConversation(c.id)}
                                        className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-semibold hover:bg-red-500/30 cursor-pointer"
                                      >
                                        Yes
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingConvId(null)}
                                        className="px-2 py-0.5 rounded bg-white/10 text-zinc-300 text-[10px] hover:bg-white/20 cursor-pointer"
                                      >
                                        No
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <span className="truncate">{c.title}</span>
                                    <div className="flex items-center gap-0.5 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setRenamingConvId(c.id);
                                          setRenameDraft(c.title || '');
                                        }}
                                        className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                                        title="Rename"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDeletingConvId(c.id);
                                        }}
                                        className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                                        title="Delete"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setDrawerOpen(false);
                              navigate('/app/library');
                            }}
                            className="w-full text-left px-3 py-2 text-[13px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          >
                            View all
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Account Bar + Floating Claude-Style Account Popover */}
            <div className="relative p-2.5 border-t border-white/[0.08] shrink-0 bg-[#141414]">
              {/* Upward Floating Account Popover */}
              {user && accountMenuOpen && (
                <div className="absolute bottom-[60px] left-2.5 right-2.5 rounded-2xl bg-[#262626] border border-white/[0.1] shadow-[0_18px_50px_rgba(0,0,0,0.75)] py-2 z-30 text-[13.5px]">
                  <div className="px-4 py-1.5 text-xs text-zinc-400 truncate">
                    {user.email}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      navigate('/app/settings');
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Settings className="w-4 h-4 text-zinc-300" />
                      <span>Settings</span>
                    </span>
                    <span className="text-[11px] text-zinc-500">Ctrl+Shift+,</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setLanguageMenuOpen((prev) => !prev)}
                      className="w-full flex items-center justify-between px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <Globe className="w-4 h-4 text-zinc-300" />
                        <span>Language</span>
                      </span>
                      <span className="text-[11px] text-zinc-400">{selectedLanguage}</span>
                    </button>
                    {languageMenuOpen && (
                      <div className="mx-3 my-1 rounded-xl bg-[#1A1A1A] border border-white/10 overflow-hidden">
                        {['English', 'Hindi', 'Spanish', 'French', 'Japanese'].map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => {
                              setSelectedLanguage(lang);
                              try {
                                localStorage.setItem('klyro_language', lang);
                              } catch {
                                // ignore
                              }
                              setLanguageMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between cursor-pointer ${
                              selectedLanguage === lang
                                ? 'text-white bg-white/[0.1]'
                                : 'text-zinc-300 hover:bg-white/[0.06]'
                            }`}
                          >
                            <span>{lang}</span>
                            {selectedLanguage === lang && <Check className="w-3.5 h-3.5" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      navigate('/contact');
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <HelpCircle className="w-4 h-4 text-zinc-300" />
                      <span>Help</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </button>

                  <div className="my-1.5 border-t border-white/[0.09]" />

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      if (onOpenUpgrade) {
                        onOpenUpgrade('pro');
                      } else {
                        navigate('/pricing');
                      }
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <ArrowUpCircle className="w-4 h-4 text-zinc-300" />
                    <span>Upgrade plan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      navigate('/download');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <MonitorSmartphone className="w-4 h-4 text-zinc-300" />
                    <span>Get apps and extensions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      navigate('/app/api-keys');
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <KeyRound className="w-4 h-4 text-zinc-300" />
                      <span>Get API keys</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                  </button>

                  {(user.role === 'admin' || user.email.toLowerCase() === 'amalknath35@gmail.com') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setDrawerOpen(false);
                        navigate('/admin');
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Admin Console</span>
                    </button>
                  )}

                  <div className="my-1.5 border-t border-white/[0.09]" />

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-zinc-300" />
                    <span>Log out</span>
                  </button>
                </div>
              )}

              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLanguageMenuOpen(false);
                      setAccountMenuOpen((prev) => !prev);
                    }}
                    className={`flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                      accountMenuOpen ? 'bg-white/[0.12]' : 'hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-full bg-[#D96B27] text-white text-xs font-bold flex items-center justify-center shrink-0 uppercase">
                      {(profile?.full_name || user.email || 'K').charAt(0)}
                    </span>
                    <span className="flex items-center gap-1.5 min-w-0 text-[13px]">
                      <span className="font-medium text-white truncate">
                        {profile?.full_name || user.email.split('@')[0]}
                      </span>
                      <span className="text-zinc-500 shrink-0">·</span>
                      <span className="text-zinc-400 capitalize shrink-0">
                        {subscription?.plan_tier || 'Free'}
                      </span>
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-auto shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setDrawerOpen(false);
                      navigate('/download');
                    }}
                    title="Get apps and extensions"
                    className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
                  >
                    <MonitorSmartphone className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/auth/login');
                    }}
                    className="flex-1 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/download');
                    }}
                    title="Get apps and extensions"
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 cursor-pointer"
                  >
                    <MonitorSmartphone className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Minimal Top Bar Matching Attached Screenshots */}
      <header className="h-12 px-3 sm:px-6 flex items-center justify-between shrink-0 z-20 relative">
        {/* Left: Drawer Toggle + Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="p-1.5 rounded-lg border border-white/12 bg-white/[0.03] hover:bg-white/[0.09] text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setActiveConvId(null);
            }}
            className="text-sm sm:text-base font-extrabold tracking-wider text-white cursor-pointer"
          >
            KLYRO
          </button>
        </div>

        {/* Center: Festive Snowflake / Party Popper Button (hidden when returned to normal UI) */}
        {season !== 'none' && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
            <button
              type="button"
              onClick={cycleSeasonPreview}
              title={
                season === 'christmas'
                  ? 'Christmas theme (switches to New Year automatically on Dec 26)'
                  : 'New Year theme (returns to normal UI automatically on Jan 8)'
              }
              className="p-2 rounded-full hover:bg-white/[0.08] transition-transform hover:scale-110 cursor-pointer"
            >
              {season === 'christmas' ? (
                <Snowflake className="w-5 h-5 text-[#FBBF24]" />
              ) : (
                <PartyPopper className="w-5 h-5 text-[#FBBF24]" />
              )}
            </button>
          </div>
        )}

        {/* Right: Log in / Sign up Pills (Logged Out) or Settings / New Chat (Logged In) */}
        <div className="flex items-center gap-2 sm:gap-3">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/auth/login')}
                className="text-xs sm:text-sm font-medium text-zinc-200 hover:text-white px-2 py-1.5 cursor-pointer"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => navigate('/auth/signup')}
                className="px-3.5 sm:px-4 py-1.5 rounded-full bg-[#FDE68A] hover:bg-[#FCD34D] text-black font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              {/* Chat Settings Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setChatSettingsOpen(!chatSettingsOpen)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    chatSettingsOpen
                      ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-white'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-zinc-300'
                  }`}
                  title="Chat Interface Settings"
                >
                  {sendSoundEnabled || completeSoundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#A78BFA]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
                  )}
                  <SlidersHorizontal className="w-3.5 h-3.5 hidden sm:inline" />
                </button>

                {chatSettingsOpen && (
                  <div className="absolute right-0 top-11 z-50 w-76 rounded-2xl bg-[#10101A] border border-white/10 shadow-2xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Chat Settings
                      </span>
                      <button
                        type="button"
                        onClick={() => setChatSettingsOpen(false)}
                        className="text-zinc-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Send Sound Toggle */}
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-white">Message Send Sound</div>
                        <div className="text-[11px] text-zinc-400">Chime on prompt submit</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sendSoundEnabled}
                        onClick={toggleSendSound}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          sendSoundEnabled ? 'bg-[#8B5CF6]' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            sendSoundEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Completion Sound Toggle */}
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-white">Completion Sound</div>
                        <div className="text-[11px] text-zinc-400">Harmonic cue when done</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={completeSoundEnabled}
                        onClick={toggleCompleteSound}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          completeSoundEnabled ? 'bg-[#3B82F6]' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            completeSoundEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Seasonal Animation Mode */}
                    <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
                      <div className="text-xs font-semibold text-white">Seasonal UI Animation</div>
                      <div className="text-[11px] text-zinc-400">
                        Christmas (Dec 1–25) → New Year (Dec 26–Jan 7) → Normal UI
                      </div>
                      <select
                        value={seasonOverride}
                        onChange={(e) => setSeasonOverride(e.target.value as SeasonOverride)}
                        className="w-full bg-[#171725] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      >
                        <option value="auto">Auto (Calendar Schedule)</option>
                        <option value="christmas">Christmas Celebration</option>
                        <option value="newyear">New Year Fireworks</option>
                        <option value="off">Off</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={startNewConversation}
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-zinc-200 cursor-pointer"
                title="New chat"
              >
                <SquarePen className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Viewport */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-2 z-10 flex flex-col">
        {messages.length === 0 ? (
          <div className="flex-1 max-w-xl w-full mx-auto flex flex-col items-center justify-center text-center py-2 space-y-5">
            <SeasonalChatHeroBadge mode={season} />

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              What can I help with?
            </h1>

            {/* 2x2 Pill Starter Prompts matching Screenshots 2 & 3 */}
            <div className="grid grid-cols-2 gap-2.5 w-full max-w-[360px] sm:max-w-[440px]">
              {starterChips.map((chip, idx) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (chip.enableThink) setDeepThinkingEnabled(true);
                      if (!user) {
                        setBannerDismissed(true);
                        setInputPrompt(chip.prompt);
                        setAuthNotice('Sign in or create a free KLYRO account to send your prompt.');
                        return;
                      }
                      handleSendMessage(chip.prompt);
                    }}
                    className="px-3 py-2.5 rounded-full bg-[#12131D]/90 hover:bg-[#191B29] border border-white/10 hover:border-white/20 text-[12px] sm:text-[13px] font-medium text-zinc-100 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${chip.iconColor}`} />
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl w-full mx-auto space-y-6 pb-4">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const thinkingExpanded = Boolean(expandedThinkingMap[index]);
              const isAwaitingOrThinking =
                !isUser &&
                (Boolean(msg.isThinking) ||
                  msg.searchStatus?.phase === 'searching' ||
                  !msg.content ||
                  !msg.content.trim());

              return (
                <div
                  key={index}
                  className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && !isAwaitingOrThinking && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#3B82F6] flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-md mt-0.5">
                      K
                    </div>
                  )}

                  <div
                    className={`group min-w-0 ${
                      isUser
                        ? 'max-w-[84%] rounded-3xl bg-[#202033] border border-white/10 px-5 py-3 text-sm text-white shadow-md'
                        : 'flex-1 text-zinc-200 pt-0.5'
                    }`}
                  >
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {msg.attachments.map((att, aIdx) => (
                          <div
                            key={aIdx}
                            className="rounded-xl overflow-hidden border border-white/10 max-w-[200px]"
                          >
                            {att.data && (
                              <img
                                src={att.data}
                                alt={att.name}
                                className="w-full h-auto object-cover max-h-40"
                              />
                            )}
                            <div className="p-1 text-[10px] bg-black/40 text-zinc-400 truncate">
                              {att.name}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Web Searching Animation & Status Card */}
                    {!isUser && msg.searchStatus && (
                      <div className="mb-3">
                        {msg.searchStatus.phase === 'searching' ? (
                          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-sky-500/10 border border-sky-400/30 text-xs text-sky-200">
                            <span className="relative flex h-4 w-4 items-center justify-center">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-60" />
                              <Globe
                                className="relative w-3.5 h-3.5 text-sky-300 animate-spin"
                                style={{ animationDuration: '3s' }}
                              />
                            </span>
                            <span className="font-medium animate-pulse">
                              Searching the web for "{msg.searchStatus.query}"...
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-[11px] text-sky-300">
                            <Globe className="w-3 h-3" />
                            <span>Web search complete</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Gemini-style Thinking Animation & Collapsible Reasoning Trace */}
                    {!isUser && (msg.isThinking || msg.thinking) && (
                      <div className="mb-3">
                        <button
                          type="button"
                          onClick={() =>
                            msg.thinking &&
                            setExpandedThinkingMap((prev) => ({
                              ...prev,
                              [index]: !prev[index],
                            }))
                          }
                          className={`inline-flex items-center gap-2 py-1 text-xs font-medium transition-colors ${
                            msg.thinking ? 'cursor-pointer hover:text-white' : 'cursor-default'
                          }`}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className={`w-4 h-4 shrink-0 ${
                              msg.isThinking ? 'animate-sparkle-think' : 'opacity-85'
                            }`}
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient
                                id={`klyroSpark-${index}`}
                                x1="0%"
                                y1="0%"
                                x2="100%"
                                y2="100%"
                              >
                                <stop offset="0%" stopColor="#60A5FA" />
                                <stop offset="50%" stopColor="#A78BFA" />
                                <stop offset="100%" stopColor="#F472B6" />
                              </linearGradient>
                            </defs>
                            <path
                              fill={`url(#klyroSpark-${index})`}
                              d="M12 1.5C12.5 7.4 16.6 11.5 22.5 12C16.6 12.5 12.5 16.6 12 22.5C11.5 16.6 7.4 12.5 1.5 12C7.4 11.5 11.5 7.4 12 1.5Z"
                            />
                          </svg>

                          <span
                            className={
                              msg.isThinking
                                ? 'animate-text-shimmer font-medium tracking-wide'
                                : 'text-zinc-300'
                            }
                          >
                            {msg.isThinking
                              ? effort === 'extra' || effort === 'max'
                                ? 'Reasoning deeply...'
                                : 'Thinking...'
                              : msg.thinkingSeconds
                              ? `Thought for ${msg.thinkingSeconds}s`
                              : 'Show thinking'}
                          </span>

                          {msg.thinking &&
                            (thinkingExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                            ))}
                        </button>

                        {msg.isThinking && !msg.thinking && (
                          <div className="mt-2 space-y-2 max-w-sm">
                            <div className="h-2.5 w-11/12 rounded-full animate-shimmer-bar" />
                            <div className="h-2.5 w-3/4 rounded-full animate-shimmer-bar" />
                            <div className="h-2.5 w-1/2 rounded-full animate-shimmer-bar" />
                          </div>
                        )}

                        {(thinkingExpanded || msg.isThinking) && msg.thinking && (
                          <div className="mt-2 rounded-xl border border-white/10 bg-[#121220]/75 px-3.5 py-2.5 text-xs text-zinc-400 whitespace-pre-wrap max-h-48 overflow-y-auto font-mono leading-relaxed">
                            {msg.thinking}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Active Plugins / MCP Tool Badges */}
                    {!isUser && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                      <div className="mb-2.5 flex flex-wrap gap-1.5">
                        {msg.toolsUsed.map((tName, tIdx) => (
                          <span
                            key={tIdx}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-300 font-mono"
                          >
                            <Wrench className="w-3 h-3" />
                            <span>Used {tName}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Message Text */}
                    {isUser ? (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    ) : msg.content ? (
                      <FormattedMessageContent
                        content={msg.content}
                        isStreaming={isStreaming && index === messages.length - 1}
                        onOpenFullscreen={setCanvasArtifact}
                      />
                    ) : (
                      !msg.isThinking &&
                      msg.searchStatus?.phase !== 'searching' && (
                        <div className="py-1.5 space-y-2">
                          <div className="inline-flex items-center gap-2 text-xs">
                            <svg
                              viewBox="0 0 24 24"
                              className="w-4 h-4 shrink-0 animate-sparkle-think"
                              aria-hidden="true"
                            >
                              <defs>
                                <linearGradient
                                  id={`klyroWait-${index}`}
                                  x1="0%"
                                  y1="0%"
                                  x2="100%"
                                  y2="100%"
                                >
                                  <stop offset="0%" stopColor="#60A5FA" />
                                  <stop offset="50%" stopColor="#A78BFA" />
                                  <stop offset="100%" stopColor="#F472B6" />
                                </linearGradient>
                              </defs>
                              <path
                                fill={`url(#klyroWait-${index})`}
                                d="M12 1.5C12.5 7.4 16.6 11.5 22.5 12C16.6 12.5 12.5 16.6 12 22.5C11.5 16.6 7.4 12.5 1.5 12C7.4 11.5 11.5 7.4 12 1.5Z"
                              />
                            </svg>
                            <span className="animate-text-shimmer font-medium">Thinking...</span>
                          </div>
                          <div className="space-y-1.5 max-w-xs">
                            <div className="h-2 w-10/12 rounded-full animate-shimmer-bar" />
                            <div className="h-2 w-2/3 rounded-full animate-shimmer-bar" />
                          </div>
                        </div>
                      )
                    )}

                    {/* Grounded Web Citations */}
                    {!isUser && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-white/10">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-2">
                          Sources
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.citations.map((cite, cIdx) => {
                            let host = 'source';
                            try {
                              host = new URL(cite.url).hostname.replace(/^www\./, '');
                            } catch {
                              host = 'web';
                            }
                            return (
                              <a
                                key={cIdx}
                                href={cite.url}
                                target="_blank"
                                rel="noreferrer"
                                className="p-2.5 rounded-xl bg-[#121220] hover:bg-[#19192D] border border-white/10 flex items-center justify-between gap-2 transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-[10px] text-sky-400 font-mono truncate">
                                    {host}
                                  </div>
                                  <div className="text-xs text-zinc-200 font-medium truncate">
                                    {cite.title}
                                  </div>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Assistant Action Bar */}
                    {!isUser && msg.content && (
                      <div className="mt-2.5 flex items-center gap-3 text-[11px] text-zinc-500">
                        <button
                          type="button"
                          onClick={() => copyMessage(msg.content, index)}
                          className="p-1 rounded hover:bg-white/10 hover:text-zinc-200 transition-colors cursor-pointer flex items-center gap-1"
                          title="Copy response"
                        >
                          {copiedIndex === index ? (
                            <>
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => readMessageAloud(msg.content, index)}
                          className={`p-1 rounded hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1 ${
                            speakingIndex === index ? 'text-sky-400' : 'hover:text-zinc-200'
                          }`}
                          title="Read Aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {speakingIndex === index && <span>Speaking</span>}
                        </button>
                        <span className="font-mono text-[10px] text-zinc-500 tracking-wide">
                          {getModelDisplayName(msg.model_used)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Dock: Compact Composer with Frosted Holiday Overlay + Footer Caption */}
      <div className="px-3 sm:px-6 pb-3 pt-1 bg-gradient-to-t from-[#08090F]/80 via-[#08090F]/40 to-transparent shrink-0 z-20">
        <div className="max-w-2xl mx-auto">
          {authNotice && (
            <div className="mb-2 px-3.5 py-2 rounded-2xl bg-[#131624] border border-[#FDE68A]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-200">
              <span>{authNotice}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/auth/login')}
                  className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/auth/signup')}
                  className="px-3 py-1 rounded-full bg-[#FDE68A] text-black font-semibold cursor-pointer"
                >
                  Sign up
                </button>
              </div>
            </div>
          )}

          {attachedFiles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachedFiles.map((file, fIdx) => (
                <div
                  key={fIdx}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171725] border border-white/10 text-xs text-zinc-300"
                >
                  <span className="truncate max-w-xs">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFiles(attachedFiles.filter((_, i) => i !== fIdx))}
                    className="text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {pendingPermissionAction && (
            <div className="mb-2.5 rounded-2xl border border-amber-400/30 bg-[#1B1815]/95 px-3.5 py-2.5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-200">
                    Permission required (Manual mode)
                  </div>
                  <div className="text-[11px] text-zinc-400 leading-snug">
                    Allow KLYRO to run with{' '}
                    {[
                      webSearchEnabled ? 'Web Search' : null,
                      usePluginsEnabled && activeIntegrationsCount > 0 ? 'Plugins / MCP tools' : null,
                    ]
                      .filter(Boolean)
                      .join(' & ')}{' '}
                    for this request?
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSendMessage(pendingPermissionAction.text, true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Allow once
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPermissionMode('auto');
                    try {
                      localStorage.setItem('klyro_permission_mode', 'auto');
                    } catch {
                      // ignore storage errors
                    }
                    handleSendMessage(pendingPermissionAction.text, true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-100 text-[11px] font-medium transition-colors cursor-pointer"
                >
                  Switch to Auto
                </button>
                <button
                  type="button"
                  onClick={() => setPendingPermissionAction(null)}
                  className="px-2 py-1 rounded-lg text-zinc-400 hover:text-white text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="relative">
            {!bannerDismissed && messages.length === 0 && (
              <SeasonalComposerBanner
                mode={season}
                onDismiss={() => {
                  setBannerDismissed(true);
                  setTimeout(() => textareaRef.current?.focus(), 20);
                }}
              />
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="min-h-[88px] flex flex-col justify-between bg-[#131520] border border-white/12 rounded-[24px] shadow-2xl overflow-visible focus-within:border-white/25 transition-colors"
            >
              <div className="px-3.5 pt-2.5 pb-1">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask anything"
                  className="w-full bg-transparent text-[13px] text-white placeholder-zinc-500 focus:outline-none resize-none max-h-28 py-0.5"
                />
              </div>

              {/* Compact 1-Line Composer Toolbar */}
              <div className="px-2 sm:px-3 pb-2.5 pt-0.5 flex items-center justify-between gap-1">
                <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1 sm:p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    title="Attach image or file"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {/* Claude-style Model Switcher (left of Voice button) */}
                  <ModelSwitcher
                    models={models}
                    selectedModelId={selectedModelId}
                    shortModelTag={shortModelTag}
                    effort={effort}
                    isOpen={modelSelectorOpen}
                    onToggleOpen={() => {
                      setPermissionMenuOpen(false);
                      setModelSelectorOpen((prev) => !prev);
                    }}
                    onClose={() => setModelSelectorOpen(false)}
                    onSelectModel={(model) => handleModelSelect(model)}
                    onSelectEffort={(nextEffort) => {
                      setEffort(nextEffort);
                      try {
                        localStorage.setItem('klyro_reasoning_effort', nextEffort);
                      } catch {
                        // ignore storage errors
                      }
                    }}
                    onUpgradeClick={(tier, model) => {
                      setModelSelectorOpen(false);
                      if (model) {
                        setUpgradeTarget({
                          id: model.id,
                          name: model.display_name,
                          tier,
                        });
                      } else if (onOpenUpgrade) {
                        onOpenUpgrade(tier);
                      } else {
                        navigate('/pricing');
                      }
                    }}
                    onLearnMore={() => navigate('/pricing')}
                  />

                  {/* Claude-style Permission Mode Switcher (left of Voice button) */}
                  <PermissionModeMenu
                    mode={permissionMode}
                    isOpen={permissionMenuOpen}
                    onToggleOpen={() => {
                      setModelSelectorOpen(false);
                      setPermissionMenuOpen((prev) => !prev);
                    }}
                    onClose={() => setPermissionMenuOpen(false)}
                    onSelectMode={(nextMode) => {
                      setPermissionMode(nextMode);
                      try {
                        localStorage.setItem('klyro_permission_mode', nextMode);
                      } catch {
                        // ignore storage errors
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={openVoiceAssistant}
                    className="p-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-zinc-200 transition-colors cursor-pointer"
                    title="Voice Assistant"
                  >
                    <AudioLines className="w-3.5 h-3.5 text-sky-400" />
                  </button>

                  <button
                    type="submit"
                    disabled={isStreaming || (!inputPrompt.trim() && attachedFiles.length === 0)}
                    className="p-1.5 sm:p-2 rounded-full bg-white text-black hover:bg-zinc-200 disabled:bg-zinc-700 disabled:text-zinc-500 transition-all cursor-pointer"
                    title="Send message"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </form>
          </div>

          <p className="text-[11px] text-zinc-500 text-center mt-2 leading-tight">
            KLYRO AI · Intelligence Beyond Limits. Responses may contain mistakes.
          </p>
        </div>
      </div>

      {/* Inline PWA Install Guide Modal */}
      {pwaGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-[#11131D] border border-white/15 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Install KLYRO Web App (PWA)</h3>
              <button
                type="button"
                onClick={() => setPwaGuideOpen(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Add KLYRO AI directly to your home screen or desktop for instant full-screen access:
            </p>
            <ul className="text-xs text-zinc-400 space-y-2 list-disc pl-4">
              <li>
                <strong className="text-zinc-200">Android / Chrome:</strong> Tap the browser menu (⋮) and select <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.
              </li>
              <li>
                <strong className="text-zinc-200">iOS Safari:</strong> Tap the <strong className="text-white">Share</strong> button and choose <strong className="text-white">Add to Home Screen</strong>.
              </li>
              <li>
                <strong className="text-zinc-200">Desktop Chrome / Edge:</strong> Click the install icon in the address bar.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setPwaGuideOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#FDE68A] text-black font-semibold text-xs cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Plugins & MCP Modal */}
      <PluginsMcpModal
        isOpen={pluginsModalOpen}
        initialTab={pluginsModalTab}
        onClose={() => setPluginsModalOpen(false)}
        onChanged={(count) => setActiveIntegrationsCount(count)}
      />

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        modelId={selectedModelId}
        modelName={currentModel.display_name}
        webSearchEnabled={webSearchEnabled}
        usePluginsEnabled={usePluginsEnabled}
        onTurnComplete={(userTxt, assistantTxt) => {
          setMessages((prev) => [
            ...prev,
            { role: 'user', content: userTxt },
            { role: 'assistant', content: assistantTxt, model_used: selectedModelId },
          ]);
        }}
      />

      {/* Upgrade Modal */}
      {upgradeTarget && (
        <UpgradeModal
          isOpen={Boolean(upgradeTarget)}
          onClose={() => setUpgradeTarget(null)}
          targetModelId={upgradeTarget.id}
          targetModelName={upgradeTarget.name}
          requiredTier={upgradeTarget.tier}
          onSuccess={() => {
            loadModels();
          }}
        />
      )}
      {/* Fullscreen Code / Prompt Canvas Viewer */}
      <CanvasArtifactModal
        artifact={canvasArtifact}
        onClose={() => setCanvasArtifact(null)}
      />
    </div>
  );
};
