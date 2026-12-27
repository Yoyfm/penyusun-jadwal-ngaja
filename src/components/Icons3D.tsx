import React from 'react';

interface Icon3DProps {
  className?: string;
}

/** 3D Glossy Tilted Calendar Logo (App Icon) */
export const Icon3DLogo: React.FC<Icon3DProps> = ({ className = 'h-11 w-11' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="logo-body" x1="10" y1="14" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#DBEAFE" />
      </linearGradient>
      <linearGradient id="logo-top" x1="12" y1="10" x2="52" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF9466" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
      <linearGradient id="logo-side" x1="8" y1="20" x2="56" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <filter id="logo-shadow" x="0" y="2" width="64" height="62" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#1E3A8A" floodOpacity="0.24" />
      </filter>
    </defs>
    <g filter="url(#logo-shadow)" transform="rotate(-7 32 32)">
      {/* 3D Base Depth */}
      <rect x="10" y="16" width="44" height="40" rx="11" fill="url(#logo-side)" />
      {/* Main Glossy White Face */}
      <rect x="10" y="13" width="44" height="39" rx="10" fill="url(#logo-body)" stroke="#FFFFFF" strokeWidth="1.5" />
      {/* Coral Header Bar */}
      <path d="M10 23C10 17.477 14.477 13 20 13H44C49.523 13 54 17.477 54 23V25H10V23Z" fill="url(#logo-top)" />
      {/* Specular Sheen on Header */}
      <path d="M15 16.5H49" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
      {/* Rings */}
      <rect x="19" y="8" width="5.5" height="11" rx="2.75" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
      <rect x="39.5" y="8" width="5.5" height="11" rx="2.75" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
      {/* Pastel 3D Grid Cells */}
      <rect x="16" y="30" width="8" height="6.5" rx="2" fill="#93C5FD" />
      <rect x="28" y="30" width="8" height="6.5" rx="2" fill="#6EE7B7" />
      <rect x="40" y="30" width="8" height="6.5" rx="2" fill="#FDBA74" />
      <rect x="16" y="40" width="8" height="6.5" rx="2" fill="#C4B5FD" />
      <rect x="28" y="40" width="8" height="6.5" rx="2" fill="#93C5FD" />
      <rect x="40" y="40" width="8" height="6.5" rx="2" fill="#34D399" />
      <path d="M42.2 43.3L43.6 44.7L46.3 41.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);

/** Step 1: 3D Miniature School Building */
export const Icon3DSchool: React.FC<Icon3DProps> = ({ className = 'h-11 w-11' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sch-roof" x1="12" y1="14" x2="52" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="55%" stopColor="#EF4444" />
        <stop offset="100%" stopColor="#B91C1C" />
      </linearGradient>
      <linearGradient id="sch-wall" x1="14" y1="26" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
      <linearGradient id="sch-grass" x1="8" y1="50" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4ADE80" />
        <stop offset="100%" stopColor="#16A34A" />
      </linearGradient>
      <filter id="sch-shadow" x="2" y="6" width="60" height="56" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="3.5" stdDeviation="2.5" floodColor="#1E293B" floodOpacity="0.18" />
      </filter>
    </defs>
    <g filter="url(#sch-shadow)">
      {/* Ground Base */}
      <ellipse cx="32" cy="54" rx="24" ry="5" fill="url(#sch-grass)" />
      {/* Side Wings */}
      <rect x="11" y="34" width="42" height="19" rx="3" fill="url(#sch-wall)" stroke="#F59E0B" strokeOpacity="0.35" />
      {/* Side Roofs */}
      <path d="M9 35L16 28H48L55 35H9Z" fill="url(#sch-roof)" />
      {/* Center Building */}
      <rect x="21" y="23" width="22" height="30" rx="2.5" fill="#FEF3C7" stroke="#FFFFFF" strokeWidth="1" />
      {/* Center Gable Roof */}
      <path d="M18 25L32 13L46 25H18Z" fill="url(#sch-roof)" />
      <path d="M21 23L32 14.5L43 23" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
      {/* Flag */}
      <line x1="32" y1="13" x2="32" y2="5" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M32 6H41V9.5H32V6Z" fill="#EF4444" />
      <path d="M32 9.5H41V12.5H32V9.5Z" fill="#FFFFFF" />
      {/* Clock */}
      <circle cx="32" cy="28" r="3.2" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="1.4" />
      <path d="M32 26.5V28L33.2 28.8" stroke="#1E3A8A" strokeWidth="1" strokeLinecap="round" />
      {/* Windows */}
      <rect x="14" y="38" width="5" height="6" rx="1.2" fill="#60A5FA" stroke="#FFFFFF" strokeWidth="0.8" />
      <rect x="45" y="38" width="5" height="6" rx="1.2" fill="#60A5FA" stroke="#FFFFFF" strokeWidth="0.8" />
      {/* Door */}
      <path d="M28 53V41C28 39.343 29.343 38 31 38H33C34.657 38 36 39.343 36 41V53H28Z" fill="#B45309" />
      <circle cx="34" cy="46" r="0.9" fill="#FDE68A" />
      {/* Bushes */}
      <circle cx="12" cy="52" r="4" fill="#22C55E" />
      <circle cx="52" cy="52" r="4" fill="#22C55E" />
    </g>
  </svg>
);

/** Step 2: 3D Teacher & Chalkboard */
export const Icon3DTeacher: React.FC<Icon3DProps> = ({ className = 'h-11 w-11' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="tch-board" x1="22" y1="12" x2="56" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <linearGradient id="tch-frame" x1="20" y1="10" x2="58" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="tch-shirt" x1="12" y1="30" x2="28" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <filter id="tch-shadow" x="2" y="6" width="60" height="56" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="3.5" stdDeviation="2.5" floodColor="#1E3A8A" floodOpacity="0.18" />
      </filter>
    </defs>
    <g filter="url(#tch-shadow)">
      {/* Chalkboard */}
      <rect x="22" y="12" width="35" height="26" rx="4" fill="url(#tch-frame)" />
      <rect x="24.5" y="14.5" width="30" height="21" rx="2" fill="url(#tch-board)" />
      <path d="M29 21H42M29 26H49M29 31H38" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" />
      {/* Books stack on right */}
      <rect x="38" y="47" width="16" height="5" rx="2" fill="#3B82F6" />
      <rect x="36" y="42" width="17" height="5" rx="2" fill="#F97316" />
      <rect x="39" y="38" width="14" height="4.5" rx="1.8" fill="#A855F7" />
      {/* Teacher Figure */}
      <circle cx="19" cy="21" r="6.5" fill="#FDBA74" />
      <path d="M13 19C13 14.5 16 13 19.5 13C23 13 25.5 15 25.5 19C23.5 17.5 15.5 17.5 13 19Z" fill="#334155" />
      {/* Body */}
      <path d="M11 38C11 32.5 14.5 29.5 19 29.5C23.5 29.5 27 32.5 27 38V51C27 52.6 25.6 54 24 54H14C12.4 54 11 52.6 11 51V38Z" fill="url(#tch-shirt)" />
      {/* Pointer arm */}
      <path d="M25 34L35 26" stroke="#FDBA74" strokeWidth="3.2" strokeLinecap="round" />
      {/* Collar */}
      <path d="M16.5 29.5L19 33L21.5 29.5" fill="#FFFFFF" />
    </g>
  </svg>
);

/** Step 3: 3D Schedule Grid Board */
export const Icon3DBoard: React.FC<Icon3DProps> = ({ className = 'h-11 w-11' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="brd-base" x1="10" y1="14" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E0F2FE" />
      </linearGradient>
      <linearGradient id="brd-head" x1="10" y1="12" x2="54" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
      <filter id="brd-shadow" x="2" y="6" width="60" height="56" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="3.5" stdDeviation="2.5" floodColor="#1E3A8A" floodOpacity="0.2" />
      </filter>
    </defs>
    <g filter="url(#brd-shadow)" transform="rotate(-4 32 32)">
      <rect x="9" y="15" width="44" height="38" rx="9" fill="#93C5FD" />
      <rect x="9" y="12" width="44" height="38" rx="9" fill="url(#brd-base)" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M9 20C9 15.58 12.58 12 17 12H45C49.42 12 53 15.58 53 20V23H9V20Z" fill="url(#brd-head)" />
      {/* Rings */}
      <rect x="18" y="8" width="4.5" height="8" rx="2.2" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.9" />
      <rect x="40" y="8" width="4.5" height="8" rx="2.2" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.9" />
      {/* Gantt / Timetable blocks */}
      <rect x="14" y="27" width="16" height="5.5" rx="2.2" fill="#34D399" />
      <rect x="33" y="27" width="14" height="5.5" rx="2.2" fill="#93C5FD" />
      <rect x="14" y="35" width="11" height="5.5" rx="2.2" fill="#FBBF24" />
      <rect x="28" y="35" width="19" height="5.5" rx="2.2" fill="#FB923C" />
      <rect x="14" y="43" width="22" height="4.5" rx="2" fill="#A78BFA" />
      {/* 3D Mini Clock Badge */}
      <circle cx="48" cy="46" r="8" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.8" />
      <path d="M48 42.5V46L50.5 47.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  </svg>
);

/** Step 4: 3D Glossy Printer */
export const Icon3DPrinter: React.FC<Icon3DProps> = ({ className = 'h-11 w-11' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="prt-body" x1="10" y1="22" x2="54" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F1F5F9" />
        <stop offset="50%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient id="prt-front" x1="14" y1="32" x2="50" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <filter id="prt-shadow" x="2" y="6" width="60" height="56" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="3.5" stdDeviation="2.5" floodColor="#1E293B" floodOpacity="0.22" />
      </filter>
    </defs>
    <g filter="url(#prt-shadow)">
      {/* Top Paper Tray */}
      <rect x="20" y="10" width="24" height="16" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <path d="M24 15H40M24 19H36" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
      {/* Printer Main Body */}
      <rect x="10" y="23" width="44" height="22" rx="7" fill="url(#prt-body)" stroke="#FFFFFF" strokeWidth="1.2" />
      <rect x="14" y="34" width="36" height="10" rx="3" fill="url(#prt-front)" />
      {/* Indicator LED */}
      <circle cx="46" cy="29" r="2.2" fill="#22C55E" />
      <circle cx="40" cy="29" r="1.8" fill="#3B82F6" />
      {/* Printed Output Sheet */}
      <path d="M19 39H45L47 54H17L19 39Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <rect x="23" y="43" width="8" height="3" rx="1" fill="#60A5FA" />
      <rect x="33" y="43" width="8" height="3" rx="1" fill="#34D399" />
      <rect x="23" y="48" width="18" height="2.5" rx="1" fill="#CBD5E1" />
    </g>
  </svg>
);

/** 3D Glossy Status Shield (Safe / Error / Warning) */
export const Icon3DShield: React.FC<Icon3DProps & { variant?: 'safe' | 'error' | 'warning' }> = ({
  className = 'h-8 w-8',
  variant = 'safe',
}) => {
  const colors =
    variant === 'error'
      ? { top: '#FB7185', mid: '#EF4444', bot: '#B91C1C', shadow: '#DC2626' }
      : variant === 'warning'
      ? { top: '#FCD34D', mid: '#F59E0B', bot: '#B45309', shadow: '#D97706' }
      : { top: '#6EE7B7', mid: '#22C55E', bot: '#15803D', shadow: '#16A34A' };
  const gid = `shd-${variant}`;

  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gid} x1="10" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.top} />
          <stop offset="50%" stopColor={colors.mid} />
          <stop offset="100%" stopColor={colors.bot} />
        </linearGradient>
        <filter id={`${gid}-f`} x="2" y="2" width="44" height="46" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={colors.shadow} floodOpacity="0.35" />
        </filter>
      </defs>
      <g filter={`url(#${gid}-f)`}>
        <path
          d="M24 5L39 11V23C39 33.2 32.5 40.3 24 43C15.5 40.3 9 33.2 9 23V11L24 5Z"
          fill={`url(#${gid})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        {/* Glossy Highlight */}
        <path
          d="M24 7.5L36.5 12.5V19C31 16 17 16 11.5 19V12.5L24 7.5Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
        {variant === 'safe' ? (
          <path
            d="M17.5 24.5L22 29L31 19.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <path d="M24 16V26" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="24" cy="31.5" r="2" fill="#FFFFFF" />
          </>
        )}
      </g>
    </svg>
  );
};
