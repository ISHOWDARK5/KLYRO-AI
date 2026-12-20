import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const KlyroLogo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    sm: 'text-base font-bold tracking-tight',
    md: 'text-xl font-extrabold tracking-tight',
    lg: 'text-2xl font-black tracking-tight',
    xl: 'text-3xl font-black tracking-tight',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className={`relative ${iconSizes[size]} shrink-0 flex items-center justify-center`}>
        {/* Ambient neon back-glow */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#8B5CF6] to-[#3B82F6] rounded-xl blur-[6px] opacity-60 animate-pulse-slow" />

        {/* Vector SVG: Geometric Star & Stylized Letter K */}
        <svg
          viewBox="0 0 40 40"
          className="relative w-full h-full drop-shadow-[0_0_12px_rgba(139,92,246,0.6)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="klyro-core-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <linearGradient id="klyro-star-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>

          {/* Outer Rounded Container */}
          <rect width="40" height="40" rx="10" fill="#10101A" stroke="rgba(255, 255, 255, 0.12)" strokeWidth="1.2" />

          {/* Geometric Star Geometry */}
          <path
            d="M20 4 L23.5 14.5 L34 16 L25.5 22.5 L28 33 L19.5 27 L11 33 L13.5 22.5 L5 16 L15.5 14.5 Z"
            fill="url(#klyro-star-grad)"
            opacity="0.22"
          />

          {/* Futuristic Stylized Letter 'K' */}
          <path
            d="M12 9 H17 V18.5 L25.5 9 H31 L22 19.5 L31.5 31 H25.5 L17 21 V31 H12 Z"
            fill="url(#klyro-core-grad)"
          />

          {/* Central Pulsing Star Node */}
          <circle cx="29" cy="11" r="2.2" fill="#FFFFFF" className="animate-ping" style={{ animationDuration: '3s' }} />
          <circle cx="29" cy="11" r="1.5" fill="#FFFFFF" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`${textSizes[size]} text-white tracking-wider font-extrabold`}>
              KLYRO
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[#8B5CF6]/30 to-[#3B82F6]/30 text-[#A78BFA] border border-[#8B5CF6]/40">
              AI
            </span>
          </div>
          {size === 'lg' || size === 'xl' ? (
            <span className="text-[11px] tracking-widest text-[#A1A1AA] uppercase font-semibold mt-1">
              Intelligence Beyond Limits
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
};
