import React from 'react';
import { KlyroLogo } from './KlyroLogo.tsx';
import { Download, Terminal, Shield, Sparkles, ExternalLink, Globe } from 'lucide-react';

interface FooterProps {
  navigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  return (
    <footer className="border-t border-white/[0.08] bg-[#05050A] text-zinc-400 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <div onClick={() => navigate('/')} className="cursor-pointer">
              <KlyroLogo size="lg" />
            </div>
            <p className="text-zinc-400 text-sm max-w-sm leading-relaxed">
              KLYRO AI is the next-generation artificial intelligence ecosystem.
              Unifying frontier reasoning models, multimodal analysis, high-speed coding, and enterprise developer APIs into one cohesive platform.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>All Systems Operational (99.98% SLA)</span>
              </div>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-white text-xs uppercase font-bold tracking-widest mb-4">Platform</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => navigate('/app/chat')} className="hover:text-white transition-colors cursor-pointer">
                  AI Chat
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/models')} className="hover:text-white transition-colors cursor-pointer">
                  Model Ecosystem
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/features')} className="hover:text-white transition-colors cursor-pointer">
                  Core Capabilities
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/download')} className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-[#8B5CF6]" />
                  <span>Android APK</span>
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/pricing')} className="hover:text-white transition-colors cursor-pointer">
                  Pricing Plans
                </button>
              </li>
            </ul>
          </div>

          {/* Developer Links */}
          <div>
            <h4 className="text-white text-xs uppercase font-bold tracking-widest mb-4">Developers</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => navigate('/developers')} className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Developer Portal</span>
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/api-docs')} className="hover:text-white transition-colors cursor-pointer">
                  REST API Docs
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/app/api-keys')} className="hover:text-white transition-colors cursor-pointer">
                  API Key Generator
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/app/usage')} className="hover:text-white transition-colors cursor-pointer">
                  Usage Analytics
                </button>
              </li>
              <li>
                <a href="#openapi" onClick={(e) => { e.preventDefault(); navigate('/api-docs'); }} className="hover:text-white transition-colors flex items-center gap-1">
                  <span>OpenAI Compatibility</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <h4 className="text-white text-xs uppercase font-bold tracking-widest mb-4">Legal & Trust</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => navigate('/about')} className="hover:text-white transition-colors cursor-pointer">
                  About KLYRO
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact Support
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/privacy')} className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Privacy Policy</span>
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:text-white transition-colors cursor-pointer">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-12 mt-12 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div>
            © {new Date().getFullYear()} KLYRO AI Technologies Inc. All rights reserved. Intelligence Beyond Limits.
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Global Edge Network</span>
            </span>
            <span>PostgreSQL Architecture</span>
            <span>SHA-256 Verified Releases</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
