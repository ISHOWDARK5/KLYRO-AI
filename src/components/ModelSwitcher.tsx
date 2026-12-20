import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { ModelItem } from '../lib/api.ts';

export type ReasoningEffort = 'low' | 'medium' | 'high' | 'extra' | 'max';

export const EFFORT_OPTIONS: Array<{
  id: ReasoningEffort;
  label: string;
  badge?: string;
  badgeTone?: 'neutral' | 'warning';
}> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium', badge: 'Recommended', badgeTone: 'neutral' },
  { id: 'high', label: 'High' },
  { id: 'extra', label: 'Extra' },
  { id: 'max', label: 'Max', badge: '5× or more usage', badgeTone: 'warning' },
];

interface ModelSwitcherProps {
  models: ModelItem[];
  selectedModelId: string;
  shortModelTag: string;
  effort: ReasoningEffort;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onSelectModel: (model: ModelItem) => void;
  onSelectEffort: (effort: ReasoningEffort) => void;
  onUpgradeClick: (tier: 'pro' | 'ultra', model?: ModelItem) => void;
  onLearnMore: () => void;
}

export const ModelSwitcher: React.FC<ModelSwitcherProps> = ({
  models,
  selectedModelId,
  shortModelTag,
  effort,
  isOpen,
  onToggleOpen,
  onClose,
  onSelectModel,
  onSelectEffort,
  onUpgradeClick,
  onLearnMore,
}) => {
  const [submenu, setSubmenu] = useState<'none' | 'effort' | 'more'>('none');
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset submenu whenever popover closes
  useEffect(() => {
    if (!isOpen) {
      setSubmenu('none');
    }
  }, [isOpen]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (submenu !== 'none') {
          setSubmenu('none');
        } else {
          onClose();
        }
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, submenu, onClose]);

  // Pick strictly 2 paid models (Ultra + Pro preferred) and 2 free models (Flash + Lite preferred)
  const paidAll = models.filter((m) => m.access_tier !== 'free');
  const freeAll = models.filter((m) => m.access_tier === 'free');

  const sortPaid = (list: ModelItem[]) => {
    const rank = (m: ModelItem) => {
      if (m.id === 'klyro-2-ultra') return 0;
      if (m.id === 'klyro-2-pro') return 1;
      if (m.id === 'klyro-ultra') return 2;
      if (m.id === 'klyro-pro') return 3;
      if (m.access_tier === 'ultra') return 4;
      return 5;
    };
    return [...list].sort((a, b) => rank(a) - rank(b));
  };

  const sortFree = (list: ModelItem[]) => {
    const rank = (m: ModelItem) => {
      if (m.id === 'klyro-2-flash') return 0;
      if (m.id === 'klyro-2-lite') return 1;
      if (m.id === 'klyro-flash') return 2;
      if (m.id === 'klyro-lite') return 3;
      return 4;
    };
    return [...list].sort((a, b) => rank(a) - rank(b));
  };

  const featuredPaid = sortPaid(paidAll).slice(0, 2);
  const featuredFree = sortFree(freeAll).slice(0, 2);
  const featuredModels = [...featuredPaid, ...featuredFree];
  const featuredIds = new Set(featuredModels.map((m) => m.id));
  const moreModels = models.filter((m) => !featuredIds.has(m.id));

  const effortLabel = EFFORT_OPTIONS.find((e) => e.id === effort)?.label || 'Medium';

  const getTierBadgeLabel = (m: ModelItem) => {
    if (m.access_tier === 'ultra') return 'Pro or Ultra';
    if (m.access_tier === 'pro') return 'Pro';
    return null;
  };

  const renderModelRow = (m: ModelItem, compact = false) => {
    const isSelected = m.id === selectedModelId;
    const hasAccess = m.user_has_access;
    const tierBadge = getTierBadgeLabel(m);

    return (
      <div
        key={m.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          onSelectModel(m);
          setSubmenu('none');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectModel(m);
            setSubmenu('none');
          }
        }}
        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-white/[0.08] transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[13px] font-medium text-zinc-100 leading-tight">
              {m.display_name}
            </span>
            {tierBadge && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/[0.08] text-[10px] font-medium text-zinc-300 leading-none">
                {m.access_tier === 'ultra' && <Info className="w-2.5 h-2.5 text-zinc-400" />}
                <span>{tierBadge}</span>
              </span>
            )}
          </div>
          {!compact && (
            <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug line-clamp-1">
              {m.tagline || m.description}
            </div>
          )}
        </div>

        <div className="shrink-0">
          {!hasAccess ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpgradeClick(m.access_tier === 'ultra' ? 'ultra' : 'pro', m);
              }}
              className="px-2.5 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 text-[11px] font-medium transition-colors cursor-pointer"
            >
              Upgrade
            </button>
          ) : isSelected ? (
            <Check className="w-4 h-4 text-sky-400" />
          ) : null}
        </div>
      </div>
    );
  };

  const renderEffortPanel = (isMobileInline = false) => (
    <div
      className={
        isMobileInline
          ? 'space-y-1'
          : 'w-64 rounded-2xl bg-[#1C1D22] border border-white/12 shadow-[0_18px_48px_rgba(0,0,0,0.72)] p-2 space-y-0.5'
      }
    >
      {isMobileInline && (
        <button
          type="button"
          onClick={() => setSubmenu('none')}
          className="w-full px-2 py-1.5 mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white rounded-lg hover:bg-white/[0.06] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to models</span>
        </button>
      )}
      <p className="px-3 pt-1.5 pb-2 text-[11px] text-zinc-400 leading-relaxed">
        Higher effort means more thorough responses, but takes longer and uses your limits faster.
      </p>
      {EFFORT_OPTIONS.map((opt) => {
        const selected = effort === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              onSelectEffort(opt.id);
              onClose();
            }}
            className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
              selected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-medium text-zinc-100">{opt.label}</span>
              {opt.badge && opt.badgeTone === 'neutral' && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/[0.09] text-[10px] font-medium text-zinc-300 leading-none">
                  {opt.badge}
                </span>
              )}
              {opt.badge && opt.badgeTone === 'warning' && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-[10px] font-medium text-amber-300 leading-none">
                  <AlertTriangle className="w-2.5 h-2.5" />
                  <span>{opt.badge}</span>
                </span>
              )}
            </div>
            {selected && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
          </button>
        );
      })}
    </div>
  );

  const renderMoreModelsPanel = (isMobileInline = false) => (
    <div
      className={
        isMobileInline
          ? 'space-y-0.5 max-h-72 overflow-y-auto'
          : 'w-72 rounded-2xl bg-[#1C1D22] border border-white/12 shadow-[0_18px_48px_rgba(0,0,0,0.72)] p-2 space-y-0.5 max-h-80 overflow-y-auto'
      }
    >
      {isMobileInline && (
        <button
          type="button"
          onClick={() => setSubmenu('none')}
          className="w-full px-2 py-1.5 mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white rounded-lg hover:bg-white/[0.06] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to models</span>
        </button>
      )}
      {moreModels.length === 0 ? (
        <div className="px-3 py-4 text-xs text-zinc-400 text-center">No additional models available.</div>
      ) : (
        moreModels.map((m) => renderModelRow(m, true))
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={onToggleOpen}
        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[10px] sm:text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        title="Switch KLYRO Model & Effort"
      >
        <span className="whitespace-nowrap">{shortModelTag}</span>
        <span className="hidden sm:inline text-zinc-400 font-normal">{effortLabel}</span>
        <ChevronDown className="w-3 h-3 text-zinc-400" />
      </button>

      {isOpen && (
        <div className="fixed sm:absolute bottom-[74px] sm:bottom-10 left-3 right-3 sm:left-auto sm:right-0 sm:w-[310px] z-50">
          {/* Main Panel */}
          <div className="rounded-2xl bg-[#1C1D22] border border-white/12 shadow-[0_20px_55px_rgba(0,0,0,0.78)] p-2 space-y-0.5 backdrop-blur-xl">
            {/* On mobile, swap inline when submenu is open */}
            <div className={submenu !== 'none' ? 'sm:block hidden' : 'block'}>
              {/* Strictly 2 paid + 2 free models */}
              {featuredModels.map((m) => renderModelRow(m, false))}

              <div className="my-1.5 border-t border-white/10" />

              {/* Effort Option */}
              <button
                type="button"
                onClick={() => setSubmenu(submenu === 'effort' ? 'none' : 'effort')}
                onMouseEnter={() => {
                  if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                    setSubmenu('effort');
                  }
                }}
                className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-[13px] font-medium transition-colors cursor-pointer ${
                  submenu === 'effort'
                    ? 'bg-white/[0.09] text-white'
                    : 'text-zinc-200 hover:bg-white/[0.07]'
                }`}
              >
                <span>Effort</span>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-400 font-normal">
                  <span>{effortLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>

              {/* More models Option */}
              <button
                type="button"
                onClick={() => setSubmenu(submenu === 'more' ? 'none' : 'more')}
                onMouseEnter={() => {
                  if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                    setSubmenu('more');
                  }
                }}
                className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-[13px] font-medium transition-colors cursor-pointer ${
                  submenu === 'more'
                    ? 'bg-white/[0.09] text-white'
                    : 'text-zinc-200 hover:bg-white/[0.07]'
                }`}
              >
                <span>More models</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              <div className="my-1.5 border-t border-white/10" />

              <p className="px-3 py-1.5 text-[11px] text-zinc-400 leading-snug">
                KLYRO Ultra is included in Ultra &amp; Pro plans, with priority reasoning limits.{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLearnMore();
                  }}
                  className="underline text-zinc-300 hover:text-white cursor-pointer"
                >
                  Learn more
                </button>
              </p>
            </div>

            {/* Mobile inline submenu view */}
            {submenu === 'effort' && <div className="sm:hidden">{renderEffortPanel(true)}</div>}
            {submenu === 'more' && <div className="sm:hidden">{renderMoreModelsPanel(true)}</div>}
          </div>

          {/* Desktop side flyout submenus (anchored to the right of main card) */}
          {submenu === 'effort' && (
            <div className="hidden sm:block absolute left-full bottom-0 pl-2 z-50">
              {renderEffortPanel(false)}
            </div>
          )}
          {submenu === 'more' && (
            <div className="hidden sm:block absolute left-full bottom-0 pl-2 z-50">
              {renderMoreModelsPanel(false)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
