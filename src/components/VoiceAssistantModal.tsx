import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  X,
  Send,
  Square,
  MessageSquare,
  ChevronDown,
  Volume2,
} from 'lucide-react';
import { ApiClient } from '../lib/api.ts';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  modelId: string;
  modelName: string;
  webSearchEnabled?: boolean;
  usePluginsEnabled?: boolean;
  onTurnComplete?: (userText: string, assistantText: string) => void;
}

type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

const VOICE_PRESETS = [
  { id: 'alloy', label: 'Alloy' },
  { id: 'nova', label: 'Nova' },
  { id: 'echo', label: 'Echo' },
  { id: 'onyx', label: 'Onyx' },
];

/**
 * Split long replies into natural sentence chunks so Chrome/Android WebView
 * speechSynthesis never silently stops mid-utterance.
 */
function splitIntoSpeechChunks(text: string): string[] {
  const clean = text
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/[#*`>_~[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    if ((current + ' ' + piece).trim().length > 180) {
      if (current.trim()) chunks.push(current.trim());
      current = piece;
    } else {
      current = (current + ' ' + piece).trim();
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/**
 * ChatGPT Advanced Voice-inspired fluid sky-blue / white swirling canvas sphere.
 */
const FluidVoiceOrb: React.FC<{
  phase: VoicePhase;
  audioLevel: number;
  onClick: () => void;
}> = ({ phase, audioLevel, onClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<VoicePhase>(phase);
  const levelRef = useRef<number>(audioLevel);
  phaseRef.current = phase;
  levelRef.current = audioLevel;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let animId = 0;
    let t = 0;

    const draw = () => {
      const p = phaseRef.current;
      const lvl = levelRef.current;

      const speed =
        p === 'speaking' ? 0.048 : p === 'listening' ? 0.032 + lvl * 0.05 : p === 'thinking' ? 0.06 : 0.014;
      t += speed;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const speakWave = p === 'speaking' ? (Math.sin(t * 2.1) * 0.5 + 0.5) * 14 + Math.sin(t * 3.7) * 6 : 0;
      const listenWave = p === 'listening' ? lvl * 24 + Math.sin(t * 1.8) * 4 : 0;
      const idleBreath = p === 'idle' ? Math.sin(t * 1.4) * 3.5 : 0;
      const thinkPulse = p === 'thinking' ? Math.sin(t * 2.2) * 8 : 0;
      const baseR = 112 + speakWave + listenWave + idleBreath + thinkPulse;

      // Soft outer ambient halo
      const halo = ctx.createRadialGradient(cx, cy, baseR * 0.65, cx, cy, baseR * 1.42);
      halo.addColorStop(0, p === 'thinking' ? 'rgba(99, 102, 241, 0.28)' : 'rgba(56, 189, 248, 0.30)');
      halo.addColorStop(0.6, 'rgba(59, 130, 246, 0.09)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.42, 0, Math.PI * 2);
      ctx.fill();

      // Clip to organic liquid sphere
      ctx.save();
      ctx.beginPath();
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wobble =
          p === 'speaking'
            ? Math.sin(a * 3 + t * 2.2) * 5.5 + Math.cos(a * 5 - t * 1.7) * 3.5
            : p === 'listening'
            ? Math.sin(a * 4 + t * 2.5) * (2.5 + lvl * 8)
            : p === 'thinking'
            ? Math.sin(a * 3 + t * 3) * 4
            : Math.sin(a * 2 + t) * 1.8;
        const r = baseR + wobble;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.clip();

      // Base sky gradient (ChatGPT Advanced Voice palette)
      const bg = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
      if (p === 'thinking') {
        bg.addColorStop(0, '#E0E7FF');
        bg.addColorStop(0.45, '#60A5FA');
        bg.addColorStop(1, '#312E81');
      } else {
        bg.addColorStop(0, '#F0F9FF');
        bg.addColorStop(0.32, '#7DD3FC');
        bg.addColorStop(0.7, '#2563EB');
        bg.addColorStop(1, '#1E3A8A');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(cx - baseR - 30, cy - baseR - 30, (baseR + 30) * 2, (baseR + 30) * 2);

      // Swirling cloud lobes inside the sphere
      const lobes = [
        { rx: 0.42, ry: 0.3, sx: 0.85, sy: 1.1, r: 0.85, c: 'rgba(255, 255, 255, 0.72)' },
        { rx: -0.38, ry: 0.36, sx: 1.05, sy: 0.72, r: 0.9, c: 'rgba(186, 230, 253, 0.68)' },
        { rx: 0.16, ry: -0.44, sx: -0.9, sy: 0.95, r: 0.8, c: 'rgba(14, 165, 233, 0.62)' },
        { rx: -0.22, ry: -0.18, sx: 0.7, sy: -1.15, r: 0.75, c: 'rgba(29, 78, 216, 0.58)' },
        { rx: 0.32, ry: 0.15, sx: -1.2, sy: -0.75, r: 0.65, c: 'rgba(255, 255, 255, 0.48)' },
      ];

      ctx.globalCompositeOperation = 'screen';
      for (const l of lobes) {
        const lx = cx + Math.sin(t * l.sx + l.rx * 5) * baseR * 0.42;
        const ly = cy + Math.cos(t * l.sy + l.ry * 5) * baseR * 0.38;
        const lr = baseR * l.r;
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        g.addColorStop(0, l.c);
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Subtle glossy spherical highlight near top-left
      const shine = ctx.createRadialGradient(
        cx - baseR * 0.32,
        cy - baseR * 0.36,
        baseR * 0.05,
        cx - baseR * 0.2,
        cy - baseR * 0.2,
        baseR * 0.95
      );
      shine.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      shine.addColorStop(0.35, 'rgba(255, 255, 255, 0.15)');
      shine.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
      ctx.fillStyle = shine;
      ctx.fillRect(cx - baseR - 30, cy - baseR - 30, (baseR + 30) * 2, (baseR + 30) * 2);

      ctx.restore();
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Tap to speak or interrupt"
      className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] rounded-full cursor-pointer focus:outline-none active:scale-[0.97] transition-transform"
    >
      <canvas ref={canvasRef} className="w-full h-full pointer-events-none" />
    </button>
  );
};

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  modelId,
  modelName,
  webSearchEnabled = false,
  usePluginsEnabled = true,
  onTurnComplete,
}) => {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [selectedVoice, setSelectedVoice] = useState<string>('alloy');
  const [muted, setMuted] = useState<boolean>(false);
  const [showTextInput, setShowTextInput] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [assistantReply, setAssistantReply] = useState<string>('');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [manualText, setManualText] = useState<string>('');
  const [history, setHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [errorBanner, setErrorBanner] = useState<string>('');

  const recognitionRef = useRef<any>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number>(0);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechKeepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechAbortRef = useRef<boolean>(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const phaseRef = useRef<VoicePhase>('idle');
  phaseRef.current = phase;

  // Preload browser voices so speechSynthesis never fails with empty list
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  // Unlock browser speech synthesis inside any user gesture so autoplay never blocks replies
  const unlockSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.resume();
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      primer.rate = 10;
      window.speechSynthesis.speak(primer);
    } catch {
      // ignore unlock errors
    }
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupAll();
      setTranscript('');
      setAssistantReply('');
      setErrorBanner('');
      setShowTextInput(false);
    }
    return () => cleanupAll();
  }, [isOpen]);

  const cleanupAll = () => {
    stopListening();
    stopSpeaking();
  };

  const stopSpeaking = () => {
    speechAbortRef.current = true;
    if (speechKeepAliveRef.current) {
      clearInterval(speechKeepAliveRef.current);
      speechKeepAliveRef.current = null;
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  const stopListening = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = 0;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  };

  const startMicVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const update = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(Math.min(1, avg / 65));
        animFrameRef.current = requestAnimationFrame(update);
      };
      update();
    } catch {
      // SpeechRecognition or text input still works without analyser
    }
  };

  const startListening = async () => {
    if (muted) return;
    unlockSpeech();
    stopSpeaking();
    setErrorBanner('');
    setTranscript('');
    setPhase('listening');

    await startMicVisualizer();

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorBanner('Voice recognition isn’t supported in this browser — tap the message icon below to type.');
      setShowTextInput(true);
      setPhase('idle');
      stopListening();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece + ' ';
        } else {
          interim += piece;
        }
      }
      setTranscript((finalTranscript + interim).trim());
    };

    recognition.onerror = (event: any) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setErrorBanner(`Microphone: ${event.error}. You can tap the message icon to type.`);
      }
      stopListening();
      if (phaseRef.current === 'listening') setPhase('idle');
    };

    recognition.onend = () => {
      stopListening();
      const spoken = finalTranscript.trim();
      if (spoken) {
        sendVoiceTurn(spoken);
      } else if (phaseRef.current === 'listening') {
        setPhase('idle');
      }
    };

    try {
      recognition.start();
    } catch {
      stopListening();
      setPhase('idle');
    }
  };

  const speakWithBrowserSynthesis = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorBanner('Speech playback is not supported on this device.');
      setPhase('idle');
      return;
    }

    const chunks = splitIntoSpeechChunks(text);
    if (chunks.length === 0) {
      setPhase('idle');
      return;
    }

    speechAbortRef.current = false;
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }

    const voices = voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices() || [];
    const englishVoices = voices.filter((v) => v.lang?.toLowerCase().startsWith('en'));
    const presetIdx = Math.max(0, VOICE_PRESETS.findIndex((p) => p.id === selectedVoice));
    const chosenVoice =
      englishVoices.find((v) => /natural|google|samantha|aria|jenny|daniel|serena/i.test(v.name)) ||
      englishVoices[presetIdx % Math.max(1, englishVoices.length)] ||
      voices[0];

    // Chrome bug workaround: periodically nudge speechSynthesis so long replies never pause
    if (speechKeepAliveRef.current) clearInterval(speechKeepAliveRef.current);
    speechKeepAliveRef.current = setInterval(() => {
      if (speechAbortRef.current) {
        if (speechKeepAliveRef.current) clearInterval(speechKeepAliveRef.current);
        return;
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 2500);

    let index = 0;
    const speakNext = () => {
      if (speechAbortRef.current || index >= chunks.length) {
        if (speechKeepAliveRef.current) {
          clearInterval(speechKeepAliveRef.current);
          speechKeepAliveRef.current = null;
        }
        if (!speechAbortRef.current) setPhase('idle');
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      index += 1;
      if (chosenVoice) utterance.voice = chosenVoice;
      utterance.lang = chosenVoice?.lang || 'en-US';
      utterance.volume = 1;
      utterance.rate = selectedVoice === 'echo' ? 1.08 : selectedVoice === 'onyx' ? 0.94 : 1.02;
      utterance.pitch = selectedVoice === 'nova' ? 1.06 : selectedVoice === 'onyx' ? 0.88 : 1.0;

      utterance.onend = () => speakNext();
      utterance.onerror = () => speakNext();

      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
      } catch {
        speakNext();
      }
    };

    speakNext();
  };

  const speakResponse = async (text: string) => {
    speechAbortRef.current = false;
    setPhase('speaking');

    // Race server TTS with a short 2.2s timeout so we never stall or lose playback gesture
    const hasToken = Boolean(localStorage.getItem('klyro_token'));
    if (hasToken) {
      try {
        const tts = await Promise.race([
          ApiClient.synthesizeVoice(text, selectedVoice),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2200)),
        ]);

        if (speechAbortRef.current) return;

        if (tts && tts.audioBase64 && tts.mimeType) {
          const audio = new Audio(`data:${tts.mimeType};base64,${tts.audioBase64}`);
          activeAudioRef.current = audio;
          audio.onended = () => setPhase('idle');
          audio.onerror = () => speakWithBrowserSynthesis(text);
          await audio.play();
          return;
        }
      } catch {
        // Fall through immediately to reliable browser speech synthesis
      }
    }

    if (!speechAbortRef.current) {
      speakWithBrowserSynthesis(text);
    }
  };

  const sendVoiceTurn = async (userText: string) => {
    if (!userText.trim()) return;
    unlockSpeech();
    stopSpeaking();
    setErrorBanner('');
    setTranscript(userText);
    setPhase('thinking');
    setAssistantReply('');

    const nextHistory = [...history, { role: 'user' as const, content: userText }];
    setHistory(nextHistory);

    let fullReply = '';
    await ApiClient.streamChat(
      modelId,
      nextHistory,
      (delta) => {
        fullReply += delta;
        setAssistantReply(fullReply);
      },
      async () => {
        const finalText = fullReply.trim() || 'Done.';
        setHistory((prev) => [...prev, { role: 'assistant', content: finalText }]);
        if (onTurnComplete) {
          onTurnComplete(userText, finalText);
        }
        await speakResponse(finalText);
      },
      (err) => {
        const msg = err.message || 'Voice request failed.';
        setErrorBanner(msg);
        setPhase('idle');
      },
      {
        webSearch: webSearchEnabled,
        usePlugins: usePluginsEnabled,
      }
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#050508] flex flex-col justify-between p-5 sm:p-7 text-white select-none">
      {/* Minimal ChatGPT-style Top Bar */}
      <div className="flex items-center justify-between w-full max-w-5xl mx-auto">
        <div className="text-xs font-medium text-zinc-400 tracking-wide truncate max-w-[55%]">
          {modelName}
        </div>

        <div className="relative flex items-center gap-2">
          <div className="relative">
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              aria-label="Choose voice"
              className="appearance-none bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 rounded-full pl-3.5 pr-8 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none cursor-pointer"
            >
              {VOICE_PRESETS.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#14141C] text-white">
                  {v.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* Centered Fluid Sky-Blue Sphere (ChatGPT Voice Style) */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-xl mx-auto text-center">
        <FluidVoiceOrb
          phase={phase}
          audioLevel={audioLevel}
          onClick={() => {
            unlockSpeech();
            if (phase === 'listening') {
              stopListening();
              setPhase('idle');
            } else if (phase === 'speaking') {
              stopSpeaking();
              startListening();
            } else if (phase === 'idle') {
              startListening();
            }
          }}
        />

        {/* Minimal Status / Live Captions */}
        <div className="mt-6 space-y-2.5 min-h-[72px] px-4 w-full">
          <div className="text-sm font-medium text-zinc-400">
            {phase === 'listening'
              ? transcript || 'Listening...'
              : phase === 'thinking'
              ? 'Thinking...'
              : phase === 'speaking'
              ? 'Speaking — tap orb to interrupt'
              : 'Tap orb to talk'}
          </div>

          {assistantReply && phase !== 'listening' && (
            <p className="text-sm text-zinc-200/90 leading-relaxed line-clamp-4 select-text">
              {assistantReply}
            </p>
          )}

          {phase === 'speaking' && (
            <button
              type="button"
              onClick={() => speakWithBrowserSynthesis(assistantReply)}
              className="inline-flex items-center gap-1.5 text-[11px] text-sky-300/80 hover:text-sky-200 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Replay audio</span>
            </button>
          )}

          {errorBanner && (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-full px-4 py-1.5 max-w-md mx-auto">
              {errorBanner}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Floating Controls (ChatGPT Voice Style) */}
      <div className="w-full max-w-xl mx-auto space-y-4">
        {showTextInput && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualText.trim() || phase === 'thinking') return;
              const txt = manualText.trim();
              setManualText('');
              sendVoiceTurn(txt);
            }}
            className="flex items-center gap-2 bg-[#16171F] border border-white/12 rounded-full px-4 py-2 shadow-xl"
          >
            <input
              type="text"
              autoFocus
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Type to speak with KLYRO..."
              className="flex-1 bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualText.trim() || phase === 'thinking'}
              className="p-2 rounded-full bg-white text-black hover:bg-zinc-200 disabled:opacity-35 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        <div className="flex items-center justify-center gap-4">
          {/* Mic Toggle */}
          <button
            type="button"
            onClick={() => {
              unlockSpeech();
              if (phase === 'listening') {
                stopListening();
                setPhase('idle');
                return;
              }
              const nextMuted = !muted;
              setMuted(nextMuted);
              if (nextMuted) {
                stopListening();
              } else if (phase === 'idle') {
                startListening();
              }
            }}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              muted
                ? 'bg-white text-black'
                : phase === 'listening'
                ? 'bg-sky-500 text-white shadow-[0_0_25px_rgba(14,165,233,0.45)]'
                : 'bg-[#1F2028] hover:bg-[#2A2B36] text-white'
            }`}
            title={muted ? 'Unmute Mic' : 'Mute Mic'}
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Toggle Text Input */}
          <button
            type="button"
            onClick={() => setShowTextInput((prev) => !prev)}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              showTextInput
                ? 'bg-white text-black'
                : 'bg-[#1F2028] hover:bg-[#2A2B36] text-white'
            }`}
            title="Type a message"
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {/* Stop Speaking */}
          {phase === 'speaking' && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setPhase('idle');
              }}
              className="w-14 h-14 rounded-full bg-[#1F2028] hover:bg-[#2A2B36] text-white flex items-center justify-center cursor-pointer"
              title="Stop speaking"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          )}

          {/* End Voice Session */}
          <button
            type="button"
            onClick={() => {
              cleanupAll();
              onClose();
            }}
            className="w-14 h-14 rounded-full bg-[#E53935] hover:bg-[#D32F2F] text-white flex items-center justify-center cursor-pointer shadow-lg shadow-red-600/25 transition-colors"
            title="Exit Voice Mode"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
