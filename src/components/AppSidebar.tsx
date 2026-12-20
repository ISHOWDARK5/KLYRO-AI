import React from 'react';
import {
  MessageSquare,
  Sparkles,
  Wrench,
  BookOpen,
  History,
  Key,
  BarChart2,
  FileCode,
  CreditCard,
  Download,
  Settings,
  ShieldAlert,
  LogOut,
  Plus,
  Zap,
} from 'lucide-react';
import { X } from 'lucide-react';
import { KlyroLogo } from './KlyroLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface AppSidebarProps {
  currentPath: string;
  navigate: (path: string) => void;
  onNewChat?: () => void;
  onOpenUpgrade?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentPath,
  navigate,
  onNewChat,
  onOpenUpgrade,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { user, profile, subscription, logout } = useAuth();

  const handleNav = (path: string) => {
    navigate(path);
    onCloseMobile?.();
  };

  const planTier = subscription?.plan_tier || 'free';
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  const mainNav = [
    { name: 'AI Chat', path: '/app/chat', icon: MessageSquare },
    { name: 'Explore Models', path: '/app/models', icon: Sparkles },
    { name: 'AI Tools', path: '/app/tools', icon: Wrench },
    { name: 'Library', path: '/app/library', icon: BookOpen },
    { name: 'History', path: '/app/history', icon: History },
  ];

  const devNav = [
    { name: 'API Keys', path: '/app/api-keys', icon: Key },
    { name: 'API Docs', path: '/api-docs', icon: FileCode },
    { name: 'Usage Analytics', path: '/app/usage', icon: BarChart2 },
  ];

  const accountNav = [
    { name: 'Subscription & Billing', path: '/app/billing', icon: CreditCard },
    { name: 'Download APK', path: '/download', icon: Download },
    { name: 'Settings', path: '/app/settings', icon: Settings },
  ];

  const sidebarBody = (
    <div className="w-64 shrink-0 h-full flex flex-col justify-between border-r border-white/[0.08] bg-[#0A0A12] text-zinc-300 select-none overflow-y-auto">
      <div>
        {/* Header with Logo */}
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
          <div onClick={() => handleNav('/')} className="cursor-pointer">
            <KlyroLogo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                planTier === 'ultra'
                  ? 'bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/40'
                  : planTier === 'pro'
                  ? 'bg-[#8B5CF6]/20 text-[#A78BFA] border-[#8B5CF6]/40'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
              }`}
            >
              {planTier}
            </span>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="md:hidden p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* New Chat Primary Action */}
        <div className="p-3">
          <button
            onClick={() => {
              if (onNewChat) onNewChat();
              else handleNav('/app/chat');
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white font-semibold text-xs tracking-wide shadow-lg shadow-[#8B5CF6]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Conversation</span>
          </button>
        </div>

        {/* Main Navigation */}
        <div className="px-3 py-2 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 px-3 py-1">
            Intelligence
          </div>
          {mainNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#8B5CF6]' : 'text-zinc-400'}`} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        {/* Developer Navigation */}
        <div className="px-3 py-2 space-y-1 border-t border-white/[0.06] mt-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 px-3 py-1">
            Developer
          </div>
          {devNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#3B82F6]' : 'text-zinc-400'}`} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        {/* Account Navigation */}
        <div className="px-3 py-2 space-y-1 border-t border-white/[0.06] mt-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 px-3 py-1">
            Account
          </div>
          {accountNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-zinc-200' : 'text-zinc-400'}`} />
                <span>{item.name}</span>
              </button>
            );
          })}

          {/* Admin link if administrator */}
          {isAdmin && (
            <button
              onClick={() => handleNav('/admin')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer mt-1 ${
                currentPath.startsWith('/admin')
                  ? 'bg-red-500/10 text-red-300 border border-red-500/20'
                  : 'text-red-400/80 hover:text-red-300 hover:bg-red-500/10'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span>Admin Console</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Area: Upgrade Banner & User Profile */}
      <div className="p-3 border-t border-white/[0.08] space-y-3">
        {planTier === 'free' && (
          <div className="p-3 rounded-xl bg-gradient-to-br from-[#8B5CF6]/20 via-[#171725] to-[#3B82F6]/10 border border-[#8B5CF6]/30">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#A78BFA]">
              <Zap className="w-3.5 h-3.5 fill-[#A78BFA]" />
              <span>Unlock KLYRO Pro</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
              Access Ultra reasoning, Vision analysis, and higher API throughput.
            </p>
            <button
              onClick={() => {
                if (onOpenUpgrade) onOpenUpgrade();
                else navigate('/app/billing');
              }}
              className="mt-2.5 w-full py-1.5 px-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[11px] font-semibold transition-all cursor-pointer"
            >
              Upgrade for $29/mo
            </button>
          </div>
        )}

        {/* User Card & Logout */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8B5CF6] to-[#3B82F6] flex items-center justify-center text-white text-xs font-bold shrink-0">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'A'}
            </div>
            <div className="truncate text-left">
              <div className="text-xs font-semibold text-white truncate">
                {profile?.full_name || 'KLYRO User'}
              </div>
              <div className="text-[10px] text-zinc-500 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log Out"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex h-screen sticky top-0 shrink-0">{sidebarBody}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
};
