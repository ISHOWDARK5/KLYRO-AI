import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';

export type PermissionMode = 'manual' | 'auto';

interface PermissionModeMenuProps {
  mode: PermissionMode;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onSelectMode: (mode: PermissionMode) => void;
}

const OPTIONS: Array<{ id: PermissionMode; label: string; description: string }> = [
  {
    id: 'manual',
    label: 'Manual',
    description: 'KLYRO asks before using new tools or opening new sites.',
  },
  {
    id: 'auto',
    label: 'Auto',
    description: 'KLYRO runs on its own and pauses to ask if anything looks unsafe.',
  },
];

export const PermissionModeMenu: React.FC<PermissionModeMenuProps> = ({
  mode,
  isOpen,
  onToggleOpen,
  onClose,
  onSelectMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const currentLabel = mode === 'manual' ? 'Manual' : 'Auto';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={onToggleOpen}
        className={`inline-flex items-center px-1.5 sm:px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer ${
          isOpen
            ? 'bg-white/[0.14] border-white/25 text-white'
            : mode === 'manual'
            ? 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
            : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/10 text-zinc-200 hover:text-white'
        }`}
        title="Permission mode (Manual / Auto)"
      >
        <span>{currentLabel}</span>
      </button>

      {isOpen && (
        <div className="fixed sm:absolute bottom-[74px] sm:bottom-10 left-3 right-3 sm:left-auto sm:right-0 sm:w-[272px] z-50 rounded-2xl bg-[#1C1D22] border border-white/12 shadow-[0_20px_55px_rgba(0,0,0,0.78)] p-2 space-y-0.5 backdrop-blur-xl">
          <div className="px-3 pt-1.5 pb-2 text-[12px] font-medium text-zinc-400">
            Permission mode
          </div>
          {OPTIONS.map((opt) => {
            const selected = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectMode(opt.id);
                  onClose();
                }}
                className={`w-full px-3 py-2.5 rounded-xl flex items-start justify-between gap-3 text-left transition-colors cursor-pointer ${
                  selected ? 'bg-white/[0.09]' : 'hover:bg-white/[0.06]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-zinc-100 leading-tight">
                    {opt.label}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 leading-snug">
                    {opt.description}
                  </div>
                </div>
                {selected && <Check className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
