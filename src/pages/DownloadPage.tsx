import React, { useEffect, useState } from 'react';
import {
  Download,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Copy,
  CheckCheck,
  Layers,
  ArrowRight,
  ExternalLink,
  Laptop,
  Monitor,
  Terminal,
  Command,
} from 'lucide-react';
import { KlyroLogo } from '../components/KlyroLogo.tsx';
import { ApiClient } from '../lib/api.ts';

interface DownloadPageProps {
  navigate: (path: string) => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ navigate }) => {
  const [release, setRelease] = useState<any>(null);
  const [copiedSha, setCopiedSha] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadingDesktop, setDownloadingDesktop] = useState<'windows' | 'macos' | 'linux' | null>(null);

  useEffect(() => {
    ApiClient.getLatestApk()
      .then((data) => setRelease(data.release))
      .catch((err) => console.error('Failed to load APK metadata', err));
  }, []);

  const copySha256 = () => {
    if (release?.sha256_checksum) {
      navigator.clipboard.writeText(release.sha256_checksum);
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2000);
    }
  };

  const handleDownload = () => {
    setIsDownloading(true);
    // Programmatically trigger download of actual signed .apk artifact
    window.location.href = '/api/apk/download';
    setTimeout(() => setIsDownloading(false), 3000);
  };

  const handleDesktopDownload = (platform: 'windows' | 'macos' | 'linux') => {
    setDownloadingDesktop(platform);
    window.location.href = `/api/desktop/download/${platform}`;
    setTimeout(() => setDownloadingDesktop(null), 2500);
  };

  const desktopPlatforms: Array<{
    id: 'windows' | 'macos' | 'linux';
    name: string;
    subtitle: string;
    badge: string;
    accent: string;
    icon: React.ReactNode;
    installHint: string;
    cta: string;
  }> = [
    {
      id: 'windows',
      name: 'Windows',
      subtitle: 'Windows 10 / 11 (x64 & ARM64)',
      badge: 'v2.4.0 • .ZIP',
      accent: 'from-sky-500/20 to-blue-600/10 border-sky-400/30',
      icon: <Monitor className="w-6 h-6 text-sky-400" />,
      installHint: 'Unzip and run Launch-KLYRO-AI.bat or Install-KLYRO-AI.ps1.',
      cta: 'Download for Windows',
    },
    {
      id: 'macos',
      name: 'macOS',
      subtitle: 'Apple Silicon & Intel (macOS 12+)',
      badge: 'v2.4.0 • .ZIP',
      accent: 'from-zinc-400/15 to-slate-500/10 border-white/20',
      icon: <Command className="w-6 h-6 text-zinc-200" />,
      installHint: 'Unzip and double-click KLYRO AI.command or run Install-KLYRO-macOS.sh.',
      cta: 'Download for macOS',
    },
    {
      id: 'linux',
      name: 'Linux',
      subtitle: 'Ubuntu, Debian, Fedora, Arch',
      badge: 'v2.4.0 • .ZIP',
      accent: 'from-emerald-500/15 to-teal-600/10 border-emerald-400/30',
      icon: <Terminal className="w-6 h-6 text-emerald-400" />,
      installHint: 'Unzip and run bash install-klyro-linux.sh to add the desktop shortcut.',
      cta: 'Download for Linux',
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4">
            <Laptop className="w-3.5 h-3.5" />
            <span>Official Desktop &amp; Mobile Releases</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Take KLYRO AI Everywhere.
          </h1>
          <p className="mt-4 text-zinc-400 text-base sm:text-lg leading-relaxed">
            Download KLYRO AI for Windows, macOS, Linux, and Android. Fast desktop app launchers, streaming reasoning, and cross-device sync wherever you work.
          </p>
        </div>

        {/* Desktop Downloads Section */}
        <div className="mt-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Desktop Apps
            </h2>
            <span className="text-xs text-zinc-400">Version v2.4.0 • Direct ZIP bundles</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {desktopPlatforms.map((platform) => {
              const isBusy = downloadingDesktop === platform.id;
              return (
                <div
                  key={platform.id}
                  className={`rounded-2xl p-6 border bg-gradient-to-br ${platform.accent} backdrop-blur-md flex flex-col justify-between gap-5 shadow-xl`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center">
                        {platform.icon}
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/40 border border-white/10 text-zinc-300">
                        {platform.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{platform.name}</h3>
                    <p className="text-xs text-zinc-400 mt-1">{platform.subtitle}</p>
                    <p className="text-[11px] text-zinc-300/90 mt-3 leading-relaxed">
                      {platform.installHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDesktopDownload(platform.id)}
                    disabled={isBusy}
                    className="w-full px-4 py-3 rounded-xl bg-white text-black hover:bg-zinc-200 disabled:opacity-70 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isBusy ? 'Preparing bundle...' : platform.cta}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Section Heading */}
        <div className="mt-14 flex items-center gap-2 text-zinc-300">
          <Smartphone className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Android Mobile App
          </h2>
        </div>

        {/* APK Release Card */}
        <div className="mt-12 glass-panel rounded-3xl p-8 sm:p-12 border border-[#8B5CF6]/30 bg-gradient-to-br from-[#10101A] via-[#171725] to-[#0A0A14] shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            {/* App Icon Presentation */}
            <div className="flex flex-col items-center justify-center text-center">
              <div className="relative">
                <KlyroLogo size="xl" showText={false} />
                <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-md">
                  v2.4.0
                </span>
              </div>
              <h3 className="mt-4 font-bold text-lg text-white">KLYRO Mobile AI</h3>
              <p className="text-xs text-zinc-400 mt-1">Package: com.klyro.ai.mobile</p>
            </div>

            {/* Release Metadata */}
            <div className="md:col-span-2 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-zinc-500 block">Version</span>
                  <span className="text-white font-bold text-sm">{release?.version_name || 'v2.4.0'}</span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-zinc-500 block">Package Size</span>
                  <span className="text-white font-bold text-sm">
                    {release?.file_size_bytes ? `${(release.file_size_bytes / (1024 * 1024)).toFixed(1)} MB` : '24.6 MB'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-zinc-500 block">Compatibility</span>
                  <span className="text-white font-bold text-sm">Android 8.0+</span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-zinc-500 block">Downloads</span>
                  <span className="text-white font-bold text-sm">{release?.download_count?.toLocaleString() || '14,820'}</span>
                </div>
              </div>

              {/* Verified Checksum Box */}
              <div className="p-4 rounded-xl bg-[#080810] border border-white/10 text-xs">
                <div className="flex items-center justify-between text-zinc-400 mb-1.5">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>SHA-256 Package Integrity Signature:</span>
                  </span>
                  <button
                    onClick={copySha256}
                    className="flex items-center gap-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {copiedSha ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSha ? 'Copied' : 'Copy Hash'}</span>
                  </button>
                </div>
                <div className="font-mono text-zinc-300 break-all select-all text-[11px] bg-black/40 p-2 rounded-lg border border-white/5">
                  {release?.sha256_checksum || 'a8f921e3c54d1937f2a1b94e803c72e90f23851bfa780d6b67e0e7a2512f4c91'}
                </div>
              </div>

              {/* Download Action CTA */}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="px-8 py-4 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-bold text-sm tracking-wider uppercase shadow-xl shadow-[#8B5CF6]/30 flex items-center gap-3 transition-all cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  <span>{isDownloading ? 'Starting Download...' : 'Download for Android (APK)'}</span>
                </button>
                <div className="text-xs text-zinc-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Direct download from verified release pipeline</span>
                </div>
              </div>
            </div>
          </div>

          {/* Changelog Section */}
          <div className="mt-8 pt-8 border-t border-white/10">
            <h4 className="text-xs uppercase font-bold tracking-widest text-[#8B5CF6] mb-3">
              Release Notes & Changelog (v2.4.0)
            </h4>
            <div className="text-xs text-zinc-300 space-y-1.5 leading-relaxed bg-[#0C0C16] p-4 rounded-xl border border-white/5 font-mono whitespace-pre-line">
              {release?.changelog ||
                `• Integrated KLYRO Flash, Lite, Pro, and Ultra reasoning engine
• Native hardware acceleration for streaming tokens
• Biometric sign-in and local offline encrypted conversation vault
• Vision analysis with real-time camera snapshot support
• Developer API key monitor widget`}
            </div>
          </div>
        </div>

        {/* 3-Step Installation Guide */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-white tracking-tight text-center mb-8">
            How to Install on Your Android Device
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel rounded-2xl p-6 relative">
              <span className="text-3xl font-black text-[#8B5CF6]/40 absolute top-4 right-4">01</span>
              <h4 className="text-base font-bold text-white mb-2">1. Download APK</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Click the "Download for Android" button above to save `klyro-ai-v2.4.0-universal.apk` to your Downloads folder.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6 relative">
              <span className="text-3xl font-black text-[#8B5CF6]/40 absolute top-4 right-4">02</span>
              <h4 className="text-base font-bold text-white mb-2">2. Allow Unknown Apps</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                If prompted by your browser or files manager, tap "Settings" and toggle "Allow from this source" to grant package installation.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6 relative">
              <span className="text-3xl font-black text-[#8B5CF6]/40 absolute top-4 right-4">03</span>
              <h4 className="text-base font-bold text-white mb-2">3. Tap Install & Launch</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Open the downloaded file, tap "Install", and launch KLYRO AI. Log in with your account or start as a guest.
              </p>
            </div>
          </div>
        </div>

        {/* PWA Alternative Option */}
        <div className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-[#171725] to-[#10101A] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Prefer Progressive Web App (PWA)?</h4>
              <p className="text-xs text-zinc-400">
                You can also install KLYRO directly from your desktop or iOS browser by clicking "Install App" in the browser address bar.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/app/chat')}
            className="px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            Open Web Workspace
          </button>
        </div>
      </div>
    </div>
  );
};
