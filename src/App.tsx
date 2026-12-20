import React, { Component, ErrorInfo, ReactNode, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { AppSidebar } from './components/AppSidebar.tsx';
import { KlyroLogo } from './components/KlyroLogo.tsx';
import { UpgradeModal } from './components/UpgradeModal.tsx';
import { SeasonalCanvasOverlay, useSeasonalMode } from './components/SeasonalTheme.tsx';
import { navigateToAppRoute, resolveAppRoute } from './utils/router.ts';

// Public Pages
import { Home } from './pages/Home.tsx';
import { FeaturesPage } from './pages/FeaturesPage.tsx';
import { ModelsPage } from './pages/ModelsPage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { DevelopersPage } from './pages/DevelopersPage.tsx';
import { ApiDocsPage } from './pages/ApiDocsPage.tsx';
import { DownloadPage } from './pages/DownloadPage.tsx';
import { AboutContactPages } from './pages/AboutContactPages.tsx';
import { AuthPages } from './pages/AuthPages.tsx';

// Private App Pages
import { DashboardPage } from './pages/app/DashboardPage.tsx';
import { ChatPage } from './pages/app/ChatPage.tsx';
import { ApiKeysPage } from './pages/app/ApiKeysPage.tsx';
import { ToolsPage } from './pages/app/ToolsPage.tsx';
import { UsagePage } from './pages/app/UsagePage.tsx';
import { BillingPage } from './pages/app/BillingPage.tsx';
import { SettingsPage } from './pages/app/SettingsPage.tsx';
import { LibraryPage } from './pages/app/LibraryPage.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && parsed.error) {
        readable = `Data access notice (${parsed.operationType || 'read'}): ${parsed.error}`;
      }
    } catch {
      // plain string error
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08090F] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#11131D] border border-white/15 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Something went wrong</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                const target = navigateToAppRoute('/');
                if (target && !window.location.hash) {
                  window.location.href = import.meta.env.BASE_URL || './';
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-[#FDE68A] text-black font-semibold text-xs cursor-pointer"
            >
              Return to KLYRO Chat
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppRouter() {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() => resolveAppRoute(window.location));
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { season } = useSeasonalMode();

  // Global Upgrade Modal state
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeRequiredTier, setUpgradeRequiredTier] = useState<'pro' | 'ultra'>('pro');

  // Subpath-safe navigation helper (History API on root domains, Hash routing on GitHub Pages)
  const navigate = (path: string) => {
    const resolved = navigateToAppRoute(path);
    setCurrentPath(resolved);
    setMobileSidebarOpen(false);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const syncRoute = () => {
      setCurrentPath(resolveAppRoute(window.location));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const openUpgradeModal = (tier: 'pro' | 'ultra' = 'pro') => {
    setUpgradeRequiredTier(tier);
    setUpgradeModalOpen(true);
  };

  const isChatViewport = currentPath === '/' || currentPath === '/app/chat';
  const isAppRoute =
    (currentPath.startsWith('/app') || currentPath.startsWith('/admin')) && !isChatViewport;

  // Route Rendering Logic
  const renderContent = () => {
    if (isChatViewport) {
      return <ChatPage navigate={navigate} onOpenUpgrade={openUpgradeModal} />;
    }

    // Protected route check
    if (isAppRoute && !loading && !user) {
      return <AuthPages mode="login" navigate={navigate} />;
    }

    // 1. Private In-App Pages
    if (currentPath === '/app') {
      return <DashboardPage navigate={navigate} onOpenUpgrade={openUpgradeModal} />;
    }
    if (currentPath === '/app/models') {
      return <ModelsPage navigate={navigate} />;
    }
    if (currentPath === '/app/tools') {
      return <ToolsPage />;
    }
    if (currentPath === '/app/api-keys' || currentPath === '/developers/keys') {
      return <ApiKeysPage />;
    }
    if (currentPath === '/app/usage' || currentPath === '/developers/usage') {
      return <UsagePage />;
    }
    if (currentPath === '/app/billing') {
      return <BillingPage />;
    }
    if (currentPath === '/app/settings') {
      return <SettingsPage />;
    }
    if (currentPath === '/app/library' || currentPath === '/app/history') {
      return <LibraryPage navigate={navigate} />;
    }
    if (currentPath === '/app/downloads') {
      return <DownloadPage navigate={navigate} />;
    }

    // 2. Admin Console
    if (currentPath.startsWith('/admin')) {
      return <AdminDashboard />;
    }

    // 3. Auth Pages
    if (currentPath === '/auth/login') {
      return <AuthPages mode="login" navigate={navigate} />;
    }
    if (currentPath === '/auth/signup') {
      return <AuthPages mode="signup" navigate={navigate} />;
    }
    if (currentPath === '/auth/forgot-password') {
      return <AuthPages mode="forgot" navigate={navigate} />;
    }

    // 4. Public Pages
    if (currentPath === '/home') {
      return <Home navigate={navigate} onOpenUpgrade={openUpgradeModal} />;
    }
    if (currentPath === '/features') {
      return <FeaturesPage navigate={navigate} />;
    }
    if (currentPath === '/models') {
      return <ModelsPage navigate={navigate} />;
    }
    if (currentPath === '/pricing') {
      return <PricingPage navigate={navigate} />;
    }
    if (currentPath === '/developers' || currentPath === '/developers/dashboard') {
      return <DevelopersPage navigate={navigate} />;
    }
    if (currentPath === '/api-docs' || currentPath === '/developers/docs') {
      return <ApiDocsPage navigate={navigate} />;
    }
    if (currentPath === '/download') {
      return <DownloadPage navigate={navigate} />;
    }
    if (currentPath === '/about') {
      return <AboutContactPages type="about" navigate={navigate} />;
    }
    if (currentPath === '/contact') {
      return <AboutContactPages type="contact" navigate={navigate} />;
    }
    if (currentPath === '/privacy') {
      return <AboutContactPages type="privacy" navigate={navigate} />;
    }
    if (currentPath === '/terms') {
      return <AboutContactPages type="terms" navigate={navigate} />;
    }

    return <ChatPage navigate={navigate} onOpenUpgrade={openUpgradeModal} />;
  };

  return (
    <div className="min-h-screen bg-[#08090F] text-white flex flex-col relative">
      {/* Global Seasonal Christmas / Auto-New-Year Overlay (Mobile + Desktop) */}
      <SeasonalCanvasOverlay mode={season} />

      {isChatViewport ? (
        <main className="flex-1 flex flex-col">{renderContent()}</main>
      ) : isAppRoute && user ? (
        <div className="flex-1 flex overflow-hidden">
          <AppSidebar
            currentPath={currentPath}
            navigate={navigate}
            onOpenUpgrade={() => openUpgradeModal('pro')}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="md:hidden h-14 px-4 border-b border-white/[0.08] bg-[#0A0A12] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div onClick={() => navigate('/')} className="cursor-pointer">
                <KlyroLogo size="sm" />
              </div>
              <div className="w-8" />
            </div>
            <main className="flex-1 overflow-y-auto">{renderContent()}</main>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          <Navbar currentPath={currentPath} navigate={navigate} />
          <main className="flex-1">{renderContent()}</main>
          <Footer navigate={navigate} />
        </div>
      )}

      {/* Global Upgrade Modal */}
      <UpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        requiredTier={upgradeRequiredTier}
        targetModelName={upgradeRequiredTier === 'ultra' ? 'KLYRO Ultra' : 'KLYRO Pro'}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
