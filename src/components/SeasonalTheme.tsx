import React, { useEffect, useRef, useState } from 'react';
import { Snowflake, Sparkles, PartyPopper } from 'lucide-react';

export type SeasonMode = 'christmas' | 'newyear' | 'none';
export type SeasonOverride = 'auto' | 'christmas' | 'newyear' | 'off';

const STORAGE_KEY = 'klyro_season_override';
const STORAGE_CALENDAR_KEY = 'klyro_season_override_calendar';
const EVENT_NAME = 'klyro-season-change';

/**
 * Pure calendar schedule (no manual override):
 * - Dec 1 – Dec 25 -> 'christmas'
 * - Dec 26 – Jan 7 -> 'newyear'
 * - Jan 8 – Nov 30 -> 'none' (normal UI)
 */
export function getCalendarSeason(now: Date = new Date()): SeasonMode {
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();

  if (month === 11 && day <= 25) {
    return 'christmas';
  }
  if ((month === 11 && day >= 26) || (month === 0 && day <= 7)) {
    return 'newyear';
  }
  return 'none';
}

export function getNewYearNumber(now: Date = new Date()): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function getSeasonOverride(now: Date = new Date()): SeasonOverride {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'christmas' || val === 'newyear' || val === 'off') {
      const savedCalendarSeason = localStorage.getItem(STORAGE_CALENDAR_KEY);
      const currentCalendarSeason = getCalendarSeason(now);
      // Automatically clear stale manual overrides when the calendar moves to a new phase
      // (e.g. Dec 25 -> Dec 26 removes Christmas, Jan 7 -> Jan 8 returns to normal UI)
      if (savedCalendarSeason && savedCalendarSeason !== currentCalendarSeason) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_CALENDAR_KEY);
        return 'auto';
      }
      if (!savedCalendarSeason) {
        localStorage.setItem(STORAGE_CALENDAR_KEY, currentCalendarSeason);
      }
      return val;
    }
  } catch {
    // ignore storage access errors
  }
  return 'auto';
}

export function setSeasonOverride(next: SeasonOverride, now: Date = new Date()): void {
  try {
    if (next === 'auto') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_CALENDAR_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, next);
      localStorage.setItem(STORAGE_CALENDAR_KEY, getCalendarSeason(now));
    }
  } catch {
    // ignore storage access errors
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
}

export function resolveSeason(override?: SeasonOverride, now: Date = new Date()): SeasonMode {
  const mode = override ?? getSeasonOverride(now);
  if (mode === 'off') return 'none';
  if (mode === 'christmas') return 'christmas';
  if (mode === 'newyear') return 'newyear';

  return getCalendarSeason(now);
}

export function useSeasonalMode(): {
  season: SeasonMode;
  override: SeasonOverride;
  updateOverride: (next: SeasonOverride) => void;
} {
  const [override, setOverrideState] = useState<SeasonOverride>(() => getSeasonOverride());
  const [season, setSeason] = useState<SeasonMode>(() => resolveSeason());

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | null = null;

    const sync = () => {
      const now = new Date();
      const currentOverride = getSeasonOverride(now);
      setOverrideState(currentOverride);
      setSeason(resolveSeason(currentOverride, now));
    };

    const scheduleMidnightCheck = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 1, 0); // 00:00:01 local time
      const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
      midnightTimer = setTimeout(() => {
        sync();
        scheduleMidnightCheck();
      }, delay);
    };

    const handler = () => sync();
    const visibilityHandler = () => {
      if (document.visibilityState === 'visible') sync();
    };

    window.addEventListener(EVENT_NAME, handler);
    window.addEventListener('focus', handler);
    document.addEventListener('visibilitychange', visibilityHandler);
    scheduleMidnightCheck();

    // Fallback check every 60s so backgrounded tabs/APKs transition cleanly
    const interval = setInterval(sync, 60000);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      window.removeEventListener('focus', handler);
      document.removeEventListener('visibilitychange', visibilityHandler);
      clearInterval(interval);
      if (midnightTimer) clearTimeout(midnightTimer);
    };
  }, []);

  const updateOverride = (next: SeasonOverride) => {
    const now = new Date();
    setSeasonOverride(next, now);
    setOverrideState(next);
    setSeason(resolveSeason(next, now));
  };

  return { season, override, updateOverride };
}

/**
 * Full-viewport responsive seasonal animation overlay (Mobile + Desktop).
 * - Christmas: Multi-depth falling snow crystals & glowing top holiday lights
 * - New Year: Golden/Violet/Cyan rising confetti sparkles & gentle sky fireworks
 */
export const SeasonalCanvasOverlay: React.FC<{ mode: SeasonMode }> = ({ mode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (mode === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const isMobile = width < 640;
    const isDesktop = width >= 1024;

    if (mode === 'christmas') {
      const count = isMobile ? 42 : Math.min(165, Math.max(95, Math.round(width / 10)));
      const flakes = Array.from({ length: count }, (_, idx) => {
        const layer = idx % 3; // 0: distant dust, 1: mid snow, 2: crisp crystal / soft bokeh
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            layer === 0
              ? Math.random() * 1.1 + 0.7
              : layer === 1
              ? Math.random() * 2.0 + 1.1
              : Math.random() * 3.1 + 1.7,
          speedY:
            layer === 0
              ? Math.random() * 0.55 + 0.3
              : layer === 1
              ? Math.random() * 1.0 + 0.55
              : Math.random() * 1.45 + 0.75,
          speedX: (Math.random() - 0.5) * (isDesktop ? 0.65 : 0.45),
          opacity:
            layer === 0
              ? Math.random() * 0.3 + 0.2
              : layer === 1
              ? Math.random() * 0.45 + 0.35
              : Math.random() * 0.4 + 0.45,
          phase: Math.random() * Math.PI * 2,
          isCrystal: layer === 2 && Math.random() > 0.42,
        };
      });

      let tick = 0;
      const render = () => {
        tick += 0.022;
        ctx.clearRect(0, 0, width, height);

        for (const f of flakes) {
          f.y += f.speedY;
          f.x += f.speedX + Math.sin(tick + f.phase) * (isDesktop ? 0.52 : 0.38);

          if (f.y > height + 14) {
            f.y = -14;
            f.x = Math.random() * width;
          }
          if (f.x > width + 14) f.x = -14;
          if (f.x < -14) f.x = width + 14;

          ctx.save();
          ctx.globalAlpha = f.opacity;
          if (f.isCrystal) {
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = isDesktop ? 1.15 : 1.0;
            const arm = f.r * (isDesktop ? 2.6 : 2.3);
            for (let i = 0; i < 3; i++) {
              const angle = (i * Math.PI) / 3 + tick * 0.5 + f.phase;
              ctx.beginPath();
              ctx.moveTo(f.x - Math.cos(angle) * arm, f.y - Math.sin(angle) * arm);
              ctx.lineTo(f.x + Math.cos(angle) * arm, f.y + Math.sin(angle) * arm);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = '#F0F9FF';
            ctx.shadowColor = 'rgba(186, 230, 253, 0.8)';
            ctx.shadowBlur = f.r > 2.4 ? 8 : 4;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        animId = requestAnimationFrame(render);
      };
      render();
    } else if (mode === 'newyear') {
      const palette = ['#FDE047', '#A78BFA', '#60A5FA', '#34D399', '#F472B6', '#FFFFFF'];
      const sparkleCount = isMobile ? 32 : Math.min(130, Math.max(75, Math.round(width / 12)));
      const sparkles = Array.from({ length: sparkleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.4 + 0.9,
        vy: -(Math.random() * 0.85 + 0.25),
        vx: (Math.random() - 0.5) * 0.45,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: Math.random() * 0.65 + 0.25,
        twinkle: Math.random() * Math.PI * 2,
      }));

      interface BurstParticle {
        x: number;
        y: number;
        px: number;
        py: number;
        vx: number;
        vy: number;
        life: number;
        maxLife: number;
        color: string;
        size: number;
      }
      const bursts: BurstParticle[] = [];
      let burstCooldown = 28;

      const spawnFirework = (customCx?: number, customCy?: number) => {
        const cx = customCx ?? width * (0.14 + Math.random() * 0.72);
        const cy = customCy ?? height * (0.12 + Math.random() * 0.34);
        const color = palette[Math.floor(Math.random() * palette.length)];
        const count = isMobile ? 18 : isDesktop ? 42 : 28;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.18;
          const spd = Math.random() * (isDesktop ? 3.2 : 2.3) + 1.0;
          bursts.push({
            x: cx,
            y: cy,
            px: cx,
            py: cy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            life: 0,
            maxLife: (isDesktop ? 62 : 48) + Math.random() * 24,
            color,
            size: isDesktop ? 2.2 : 1.8,
          });
        }
      };

      // Launch one immediate opening pair on desktop so the screen feels alive right away
      if (isDesktop) {
        spawnFirework(width * 0.18, height * 0.24);
        spawnFirework(width * 0.82, height * 0.22);
      }

      let tick = 0;
      const render = () => {
        tick += 0.03;
        ctx.clearRect(0, 0, width, height);

        for (const s of sparkles) {
          s.y += s.vy;
          s.x += s.vx;
          if (s.y < -10) {
            s.y = height + 10;
            s.x = Math.random() * width;
          }
          const pulse = 0.45 + 0.55 * Math.abs(Math.sin(tick + s.twinkle));
          ctx.save();
          ctx.globalAlpha = s.alpha * pulse;
          ctx.fillStyle = s.color;
          ctx.shadowColor = s.color;
          ctx.shadowBlur = isDesktop ? 6 : 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        burstCooldown -= 1;
        if (burstCooldown <= 0) {
          spawnFirework();
          if (isDesktop && Math.random() > 0.4) {
            spawnFirework(
              Math.random() > 0.5 ? width * (0.12 + Math.random() * 0.16) : width * (0.72 + Math.random() * 0.16),
              height * (0.15 + Math.random() * 0.28)
            );
          }
          burstCooldown = isMobile ? 120 : isDesktop ? 72 : 90;
        }

        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.px = b.x;
          b.py = b.y;
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.024; // gravity
          b.vx *= 0.992; // air drag
          b.life += 1;
          const ratio = 1 - b.life / b.maxLife;
          if (ratio <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = ratio * 0.85;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = b.size * 0.85;
          ctx.beginPath();
          ctx.moveTo(b.px, b.py);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          ctx.fillStyle = b.color;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        animId = requestAnimationFrame(render);
      };
      render();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [mode]);

  if (mode === 'none') return null;

  const isChristmas = mode === 'christmas';

  return (
    <>
      {/* Desktop Ambient Side Aurora Glow (keeps center clean while framing widescreen monitors) */}
      <div
        className={`hidden lg:block fixed inset-0 z-10 pointer-events-none animate-aurora-shift ${
          isChristmas
            ? 'bg-[radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.14),transparent_42%),radial-gradient(ellipse_at_bottom_right,rgba(245,158,11,0.12),transparent_42%)]'
            : 'bg-[radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,0.16),transparent_45%),radial-gradient(ellipse_at_bottom_right,rgba(250,204,21,0.13),transparent_45%)]'
        }`}
        aria-hidden="true"
      />

      {/* Desktop Corner Festive Scenes (Christmas pines & cabin / New Year skyline & starbursts) */}
      {isChristmas ? (
        <>
          {/* Bottom-Left Illuminated Pine Trio */}
          <svg
            className="hidden lg:block fixed bottom-0 left-0 z-20 pointer-events-none w-56 h-44 opacity-85 animate-gentle-sway"
            viewBox="0 0 220 180"
            fill="none"
            aria-hidden="true"
          >
            <ellipse cx="92" cy="176" rx="115" ry="18" fill="#1E293B" opacity="0.6" />
            <polygon points="48,58 18,128 78,128" fill="#065F46" />
            <polygon points="48,88 10,164 86,164" fill="#064E3B" />
            <polygon points="108,32 72,102 144,102" fill="#10B981" opacity="0.9" />
            <polygon points="108,64 62,134 154,134" fill="#059669" />
            <polygon points="108,98 52,168 164,168" fill="#047857" />
            <rect x="102" y="166" width="12" height="12" fill="#78350F" />
            <circle cx="108" cy="28" r="5" fill="#FDE047" className="animate-bulb-twinkle" />
            <circle cx="94" cy="86" r="3" fill="#F87171" className="animate-bulb-twinkle" style={{ animationDelay: '0.3s' }} />
            <circle cx="122" cy="108" r="3" fill="#FBBF24" className="animate-bulb-twinkle" style={{ animationDelay: '0.7s' }} />
            <circle cx="84" cy="126" r="3" fill="#38BDF8" className="animate-bulb-twinkle" style={{ animationDelay: '1.0s' }} />
            <circle cx="132" cy="144" r="3" fill="#F87171" className="animate-bulb-twinkle" style={{ animationDelay: '1.3s' }} />
            <circle cx="48" cy="54" r="3.5" fill="#FDE047" className="animate-bulb-twinkle" style={{ animationDelay: '0.5s' }} />
            <rect x="64" y="156" width="16" height="13" rx="2" fill="#EF4444" />
            <rect x="70.5" y="156" width="3" height="13" fill="#FDE047" />
          </svg>

          {/* Bottom-Right Cozy Cabin & Snow Pine */}
          <svg
            className="hidden lg:block fixed bottom-0 right-0 z-20 pointer-events-none w-56 h-44 opacity-85"
            viewBox="0 0 220 180"
            fill="none"
            aria-hidden="true"
          >
            <ellipse cx="135" cy="176" rx="115" ry="18" fill="#1E293B" opacity="0.6" />
            <polygon points="168,48 134,114 202,114" fill="#059669" />
            <polygon points="168,78 124,162 212,162" fill="#047857" />
            <circle cx="168" cy="44" r="4" fill="#FDE047" className="animate-bulb-twinkle" />
            <circle cx="154" cy="108" r="2.8" fill="#38BDF8" className="animate-bulb-twinkle" style={{ animationDelay: '0.4s' }} />
            <circle cx="182" cy="136" r="2.8" fill="#F87171" className="animate-bulb-twinkle" style={{ animationDelay: '0.9s' }} />
            {/* Cabin */}
            <polygon points="104,108 66,136 142,136" fill="#475569" />
            <rect x="74" y="136" width="60" height="34" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
            <rect x="97" y="148" width="14" height="22" fill="#92400E" />
            <rect x="81" y="144" width="10" height="10" fill="#FBBF24" className="animate-pulse" />
            <rect x="117" y="144" width="10" height="10" fill="#FBBF24" className="animate-pulse" style={{ animationDelay: '0.5s' }} />
          </svg>
        </>
      ) : (
        <>
          {/* Bottom-Left New Year Skyline + Starburst */}
          <svg
            className="hidden lg:block fixed bottom-0 left-0 z-20 pointer-events-none w-60 h-44 opacity-80"
            viewBox="0 0 240 180"
            fill="none"
            aria-hidden="true"
          >
            <g stroke="#FDE047" strokeWidth="1.5" className="animate-firework-pulse">
              <line x1="78" y1="26" x2="78" y2="62" />
              <line x1="60" y1="44" x2="96" y2="44" />
              <line x1="65" y1="31" x2="91" y2="57" />
              <line x1="91" y1="31" x2="65" y2="57" />
              <circle cx="78" cy="44" r="3" fill="#FFFFFF" stroke="none" />
            </g>
            <path
              d="M0 180 V120 H28 V96 H58 V138 H86 V84 H118 V124 H146 V108 H178 V150 H212 V180 Z"
              fill="#0F172A"
              stroke="#60A5FA"
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <rect x="94" y="96" width="4" height="4" fill="#FDE047" className="animate-pulse" />
            <rect x="104" y="108" width="4" height="4" fill="#A78BFA" className="animate-pulse" style={{ animationDelay: '0.5s' }} />
            <rect x="36" y="110" width="4" height="4" fill="#60A5FA" className="animate-pulse" style={{ animationDelay: '0.8s' }} />
          </svg>

          {/* Bottom-Right New Year Skyline + Starburst */}
          <svg
            className="hidden lg:block fixed bottom-0 right-0 z-20 pointer-events-none w-60 h-44 opacity-80"
            viewBox="0 0 240 180"
            fill="none"
            aria-hidden="true"
          >
            <g stroke="#A78BFA" strokeWidth="1.5" className="animate-firework-pulse" style={{ animationDelay: '0.6s' }}>
              <line x1="158" y1="22" x2="158" y2="58" />
              <line x1="140" y1="40" x2="176" y2="40" />
              <line x1="145" y1="27" x2="171" y2="53" />
              <line x1="171" y1="27" x2="145" y2="53" />
              <circle cx="158" cy="40" r="3" fill="#F472B6" stroke="none" />
            </g>
            <path
              d="M28 180 V142 H60 V110 H94 V128 H126 V80 H160 V118 H192 V98 H222 V132 H240 V180 Z"
              fill="#0F172A"
              stroke="#A78BFA"
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <rect x="136" y="92" width="4" height="4" fill="#FDE047" className="animate-pulse" />
            <rect x="146" y="106" width="4" height="4" fill="#34D399" className="animate-pulse" style={{ animationDelay: '0.4s' }} />
            <rect x="200" y="110" width="4" height="4" fill="#60A5FA" className="animate-pulse" style={{ animationDelay: '0.9s' }} />
          </svg>
        </>
      )}

      {/* Full-viewport falling snow / New Year fireworks canvas (above opaque page backgrounds, below modals) */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-30 pointer-events-none w-full h-full"
        aria-hidden="true"
      />
    </>
  );
};

/**
 * Google AI Studio-inspired festive greeting badge & animated ambient ribbon for ChatPage.
 */
export const SeasonalChatHeroBadge: React.FC<{ mode: SeasonMode }> = ({ mode }) => {
  if (mode === 'none') return null;

  if (mode === 'christmas') {
    return (
      <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FDE68A] animate-seasonal-float">
        <Snowflake className="w-3.5 h-3.5 text-sky-300 animate-spin" style={{ animationDuration: '9s' }} />
        <span>HAPPY CHRISTMAS</span>
        <span aria-hidden="true">🎄</span>
      </div>
    );
  }

  const newYear = getNewYearNumber();
  return (
    <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FDE68A] animate-seasonal-float">
      <PartyPopper className="w-3.5 h-3.5 text-[#FDE047] animate-bounce" />
      <span>HAPPY NEW YEAR {newYear}</span>
      <Sparkles className="w-3.5 h-3.5 text-[#A78BFA] animate-pulse" />
    </div>
  );
};

/**
 * Dismissible festive scene banner positioned right above the chat composer,
 * matching Google AI Studio / KLYRO Christmas & New Year cards.
 */
export const SeasonalComposerBanner: React.FC<{
  mode: SeasonMode;
  onDismiss: () => void;
}> = ({ mode, onDismiss }) => {
  if (mode === 'none') return null;

  const isChristmas = mode === 'christmas';

  return (
    <div
      onClick={onDismiss}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onDismiss();
      }}
      title="Tap to start typing"
      className="absolute inset-0 z-20 rounded-[24px] border border-white/15 bg-[#12141E]/92 backdrop-blur-md overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.45)] px-4 sm:px-5 py-2 flex items-center justify-between cursor-pointer group"
    >
      {/* Subtle animated shimmer sweep across the banner */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className={`h-full w-1/3 animate-banner-shimmer ${
            isChristmas
              ? 'bg-gradient-to-r from-transparent via-sky-200/[0.07] to-transparent'
              : 'bg-gradient-to-r from-transparent via-amber-200/[0.09] to-transparent'
          }`}
        />
      </div>

      {/* Curved Top Fairy Lights (Christmas) or Confetti Dots (New Year) */}
      {isChristmas ? (
        <>
          {/* Live falling micro-snow inside the Christmas banner card */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[
              { left: '5%', size: 3, delay: '0s', dur: '3.2s' },
              { left: '16%', size: 2.5, delay: '1.1s', dur: '4.1s' },
              { left: '28%', size: 3.5, delay: '2.0s', dur: '3.6s' },
              { left: '39%', size: 2.5, delay: '0.5s', dur: '4.5s' },
              { left: '50%', size: 3, delay: '1.7s', dur: '3.4s' },
              { left: '61%', size: 3.5, delay: '0.9s', dur: '4.3s' },
              { left: '72%', size: 2.5, delay: '2.3s', dur: '3.8s' },
              { left: '82%', size: 3, delay: '0.3s', dur: '4.0s' },
              { left: '91%', size: 2.5, delay: '1.4s', dur: '3.3s' },
            ].map((flake, idx) => (
              <span
                key={idx}
                className="absolute top-0 rounded-full bg-white/90 animate-banner-snow"
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  boxShadow: '0 0 6px rgba(255,255,255,0.65)',
                  animationDelay: flake.delay,
                  animationDuration: flake.dur,
                }}
              />
            ))}
          </div>

          {/* Wire-only SVG curve (never stretches the circular bulbs!) */}
          <svg
            className="absolute top-0 inset-x-0 w-full h-9 pointer-events-none"
            viewBox="0 0 400 36"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 0 4 Q 100 22 200 10 T 400 6"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
            />
          </svg>

          {/* Perfectly round HTML LED fairy bulbs positioned along the wire */}
          <div className="absolute top-0 inset-x-0 h-9 pointer-events-none">
            {[
              { left: '7%', top: '9px', c: '#F87171', delay: '0ms' },
              { left: '19%', top: '14px', c: '#34D399', delay: '220ms' },
              { left: '31%', top: '14px', c: '#FBBF24', delay: '440ms' },
              { left: '44%', top: '11px', c: '#60A5FA', delay: '660ms' },
              { left: '57%', top: '7px', c: '#F87171', delay: '880ms' },
              { left: '70%', top: '9px', c: '#34D399', delay: '1100ms' },
              { left: '83%', top: '11px', c: '#FBBF24', delay: '1320ms' },
              { left: '94%', top: '8px', c: '#60A5FA', delay: '1540ms' },
            ].map((b, i) => (
              <span
                key={i}
                className="absolute w-2 h-2 -ml-1 -mt-1 rounded-full animate-bulb-twinkle"
                style={{
                  left: b.left,
                  top: b.top,
                  backgroundColor: b.c,
                  boxShadow: `0 0 8px 2px ${b.c}`,
                  animationDelay: b.delay,
                }}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[
            { top: '18%', left: '14%', c: '#FDE047' },
            { top: '34%', left: '28%', c: '#60A5FA' },
            { top: '16%', left: '52%', c: '#F472B6' },
            { top: '26%', left: '72%', c: '#A78BFA' },
            { top: '55%', left: '8%', c: '#34D399' },
            { top: '65%', left: '58%', c: '#FDE047' },
            { top: '72%', left: '34%', c: '#60A5FA' },
          ].map((dot, idx) => (
            <span
              key={idx}
              className="absolute w-1.5 h-1.5 rounded-full animate-bulb-twinkle"
              style={{
                top: dot.top,
                left: dot.left,
                backgroundColor: dot.c,
                boxShadow: `0 0 10px 1px ${dot.c}`,
                animationDelay: `${idx * 190}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Left Holiday Message */}
      <div className="relative z-10 flex items-center gap-3 pr-2">
        <span className="w-0.5 h-5 rounded-full bg-[#FBBF24] animate-bulb-twinkle" />
        <span className="text-xs sm:text-sm font-semibold tracking-wide text-zinc-100">
          {isChristmas ? 'HAPPY CHRISTMAS 🎄' : `HAPPY NEW YEAR ${getNewYearNumber()} ✨`}
        </span>
      </div>

      {/* Right Animated Scene SVG Illustration */}
      <div className="relative z-10 mr-7 sm:mr-9 shrink-0">
        {isChristmas ? (
          /* Animated Christmas Tree, Presents, Cozy Cabin, Smoke & Crescent Moon */
          <svg className="w-[104px] h-[64px] overflow-visible" viewBox="0 0 118 72" fill="none">
            {/* Crescent Moon with gentle pulse */}
            <path
              d="M22 14 C16 14 13 20 16 25 C19 29 25 29 28 25 C23 27 18 22 22 14 Z"
              fill="#E2E8F0"
              className="animate-bulb-twinkle"
              style={{ animationDuration: '3.6s' }}
            />
            {/* Snowy Ground */}
            <ellipse cx="64" cy="64" rx="50" ry="7" fill="#334155" opacity="0.6" />

            {/* Gently Swaying Pine Tree + Ornaments */}
            <g className="animate-gentle-sway">
              <polygon points="44,16 31,37 57,37" fill="#10B981" />
              <polygon points="44,27 27,49 61,49" fill="#059669" />
              <polygon points="44,38 24,59 64,59" fill="#047857" />
              <rect x="41" y="59" width="6" height="5" fill="#78350F" />
              {/* Twinkling Star & Ornaments */}
              <circle cx="44" cy="14" r="3.4" fill="#FDE047" className="animate-bulb-twinkle" />
              <circle cx="38" cy="34" r="2" fill="#F87171" className="animate-bulb-twinkle" style={{ animationDelay: '0.2s' }} />
              <circle cx="49" cy="42" r="2" fill="#FBBF24" className="animate-bulb-twinkle" style={{ animationDelay: '0.55s' }} />
              <circle cx="35" cy="51" r="2" fill="#38BDF8" className="animate-bulb-twinkle" style={{ animationDelay: '0.9s' }} />
              <circle cx="52" cy="53" r="2" fill="#F87171" className="animate-bulb-twinkle" style={{ animationDelay: '1.25s' }} />
            </g>

            {/* Gift Box */}
            <rect x="26" y="56" width="8" height="7" rx="1" fill="#EF4444" />
            <rect x="29.5" y="56" width="1.2" height="7" fill="#FDE047" />

            {/* Cozy Cabin + Chimney Smoke */}
            <rect x="90" y="34" width="4" height="8" fill="#475569" />
            <circle cx="92" cy="32" r="2.2" fill="#CBD5E1" className="animate-chimney-smoke" />
            <circle cx="92" cy="32" r="2.6" fill="#E2E8F0" className="animate-chimney-smoke" style={{ animationDelay: '1.4s' }} />
            <polygon points="84,36 69,48 99,48" fill="#64748B" />
            <rect x="72" y="48" width="24" height="15" fill="#1E293B" stroke="#475569" strokeWidth="1" />
            <rect x="81" y="54" width="6" height="9" fill="#92400E" />
            <rect x="75" y="51" width="4" height="4" fill="#FBBF24" className="animate-window-glow" />
            <rect x="89" y="51" width="4" height="4" fill="#FBBF24" className="animate-window-glow" style={{ animationDelay: '0.8s' }} />
          </svg>
        ) : (
          /* New Year City Skyline + Bursting Fireworks SVG */
          <svg className="w-[116px] h-[64px] overflow-visible" viewBox="0 0 132 74" fill="none">
            {/* Left Soft Firework */}
            <g stroke="#FBBF24" strokeWidth="1.2" className="animate-firework-pulse" style={{ animationDelay: '0.7s' }}>
              <line x1="28" y1="16" x2="28" y2="28" />
              <line x1="22" y1="22" x2="34" y2="22" />
              <line x1="24" y1="18" x2="32" y2="26" />
              <line x1="32" y1="18" x2="24" y2="26" />
            </g>
            {/* Right Bright Bursting Firework */}
            <g stroke="#93C5FD" strokeWidth="1.4" className="animate-firework-pulse">
              <line x1="88" y1="10" x2="88" y2="30" />
              <line x1="78" y1="20" x2="98" y2="20" />
              <line x1="81" y1="13" x2="95" y2="27" />
              <line x1="95" y1="13" x2="81" y2="27" />
              <circle cx="88" cy="20" r="2.2" fill="#F472B6" stroke="none" />
            </g>
            {/* Night City Skyline Silhouette */}
            <path
              d="M12 68 V52 H24 V44 H36 V60 H46 V38 H58 V50 H70 V42 H82 V56 H94 V34 H108 V48 H120 V68 Z"
              fill="#0F172A"
              stroke="#3B82F6"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <rect x="49" y="43" width="2" height="2" fill="#FDE047" className="animate-window-glow" />
            <rect x="53" y="43" width="2" height="2" fill="#FDE047" className="animate-window-glow" style={{ animationDelay: '0.4s' }} />
            <rect x="97" y="40" width="2" height="2" fill="#93C5FD" className="animate-window-glow" style={{ animationDelay: '0.8s' }} />
            <rect x="102" y="44" width="2" height="2" fill="#FDE047" className="animate-window-glow" style={{ animationDelay: '1.1s' }} />
          </svg>
        )}
      </div>

      {/* Dismiss Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        aria-label="Dismiss holiday banner"
        className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
      >
        <span className="text-sm leading-none">×</span>
      </button>
    </div>
  );
};
