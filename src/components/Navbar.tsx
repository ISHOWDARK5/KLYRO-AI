import React, { useState } from 'react';
import { Menu, X, ArrowRight, User as UserIcon, LayoutDashboard, Download, Sparkles } from 'lucide-react';
import { KlyroLogo } from './KlyroLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface NavbarProps {
  currentPath: string;
  navigate: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, navigate }) => {
  const { user, subscription } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Features', path: '/features' },
    { name: 'Models', path: '/models' },
    { name: 'Developers', path: '/developers' },
    { name: 'API Docs', path: '/api-docs' },
    { name: 'Pricing', path: '/pricing' },
    { name: 'Download', path: '/download', badge: 'APK' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#080810]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <div onClick={() => navigate('/')} className="cursor-pointer">
          <KlyroLogo size="md" />
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const isActive = currentPath === link.path;
            return (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={`relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'text-white bg-white/[0.08] shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>{link.name}</span>
                {link.badge && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-gradient-to-r from-[#8B5CF6]/30 to-[#3B82F6]/30 text-[#A78BFA] border border-[#8B5CF6]/30">
                    {link.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/app')}
                className="px-4 py-2 rounded-xl bg-[#171725] hover:bg-[#202035] border border-white/10 text-white text-sm font-medium flex items-center gap-2 transition-all cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 text-[#8B5CF6]" />
                <span>Console</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 text-[#A78BFA] border border-[#8B5CF6]/30">
                  {subscription?.plan_tier || 'FREE'}
                </span>
              </button>
              <button
                onClick={() => navigate('/app/chat')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-[#8B5CF6]/25 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Launch Chat</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/auth/login')}
                className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/auth/signup')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-90 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-[#8B5CF6]/25 transition-all cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex md:hidden items-center gap-2">
          {user && (
            <button
              onClick={() => navigate('/app')}
              className="p-2 rounded-lg bg-[#171725] text-zinc-300"
            >
              <LayoutDashboard className="w-5 h-5 text-[#8B5CF6]" />
            </button>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/10 bg-[#0C0C16] px-4 pt-2 pb-6 space-y-2">
          {navLinks.map((link) => (
            <button
              key={link.path}
              onClick={() => {
                navigate(link.path);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/5 flex items-center justify-between"
            >
              <span>{link.name}</span>
              {link.badge && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-[#8B5CF6]/30 text-[#A78BFA]">
                  {link.badge}
                </span>
              )}
            </button>
          ))}
          <div className="pt-4 border-t border-white/10 space-y-2">
            {user ? (
              <>
                <button
                  onClick={() => {
                    navigate('/app');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#171725] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#8B5CF6]" />
                  <span>Open Console</span>
                </button>
                <button
                  onClick={() => {
                    navigate('/app/chat');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Launch Chat</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    navigate('/auth/login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl border border-white/10 text-white text-sm font-semibold"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    navigate('/auth/signup');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white text-sm font-semibold"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
