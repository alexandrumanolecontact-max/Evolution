import React from 'react';

export interface CustomIconProps {
  className?: string;
  active?: boolean;
}

/**
 * 100% original Cronica brand emblem:
 * Sculpted emerald-ocean tile with stylized open "C" chronicle ribbon,
 * rising botanical leaf curve, and warm golden guiding spark.
 */
export const CronicaLogoMark: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="crLogoBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#173D34" />
        <stop offset="52%" stopColor="#1F594B" />
        <stop offset="100%" stopColor="#1A4456" />
      </linearGradient>
      <radialGradient id="crLogoGlow" cx="76%" cy="26%" r="55%">
        <stop offset="0%" stopColor="#7EE0B5" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#7EE0B5" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="crLogoArc" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F2FCF7" />
        <stop offset="55%" stopColor="#9BEAC5" />
        <stop offset="100%" stopColor="#58C7DC" />
      </linearGradient>
      <linearGradient id="crLogoStar" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFE49E" />
        <stop offset="100%" stopColor="#E89A3C" />
      </linearGradient>
      <linearGradient id="crLogoLeaf" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stopColor="#F19B7D" />
        <stop offset="100%" stopColor="#FFE08A" />
      </linearGradient>
    </defs>

    <rect width="120" height="120" rx="30" fill="url(#crLogoBg)" />
    <rect width="120" height="120" rx="30" fill="url(#crLogoGlow)" />
    <rect
      x="2.5"
      y="2.5"
      width="115"
      height="115"
      rx="27.5"
      stroke="rgba(255,255,255,0.18)"
      strokeWidth="2"
    />

    <path
      d="M84 36.5 A33 33 0 1 0 84 83.5"
      stroke="url(#crLogoArc)"
      strokeWidth="12.5"
      strokeLinecap="round"
    />

    <path
      d="M44 68 C51 54, 62 50, 74 49 C68 61, 58 69, 44 68 Z"
      fill="url(#crLogoLeaf)"
      opacity="0.94"
    />
    <path
      d="M46 67 C54 62, 62 57, 70 51"
      stroke="#184138"
      strokeWidth="2.2"
      strokeLinecap="round"
      opacity="0.55"
    />

    <path
      d="M88 45 L91 54 L100 57 L91 60 L88 69 L85 60 L76 57 L85 54 Z"
      fill="url(#crLogoStar)"
    />
  </svg>
);

/**
 * Azi — Warm sunrise rising over serene horizon (replaces generic iOS Calendar grid)
 */
export const NavTodayIcon: React.FC<CustomIconProps> = ({ className = 'h-5 w-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 16a5 5 0 0 1 10 0H7Z"
      fill="currentColor"
      fillOpacity={active ? 0.24 : 0.1}
    />
    <path
      d="M7 16a5 5 0 0 1 10 0"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M3.5 16h17M6.5 19.5h11"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M12 4.5v2.4M6.4 7.6l1.6 1.6M17.6 7.6L16 9.2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Nutriție — Modern bowl with sprouting botanical leaf (bespoke, non-stock)
 */
export const NavNutritionIcon: React.FC<CustomIconProps> = ({ className = 'h-5 w-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 12.5h16a8 8 0 0 1-16 0Z"
      fill="currentColor"
      fillOpacity={active ? 0.22 : 0.08}
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path
      d="M12 12V8.2c0-2.4 2-4.2 4.8-4.2 0 2.7-1.6 4.7-4.8 4.7"
      fill="currentColor"
      fillOpacity={active ? 0.28 : 0.12}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 10.5c-1.8 0-3.3-1.2-3.7-3.1 1.8-.1 3.3.9 3.7 3.1Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Sală — Sculpted kettlebell emblem with inner kinetic sheen
 */
export const NavFitnessIcon: React.FC<CustomIconProps> = ({ className = 'h-5 w-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M8.5 9V7.2a3.5 3.5 0 0 1 7 0V9"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
    />
    <path
      d="M6.4 10.2C7.4 9 9.5 8.6 12 8.6s4.6.4 5.6 1.6c1.5 1.8 1.9 4.7 1.1 7.3-.6 1.9-2.2 3-4.3 3H9.6c-2.1 0-3.7-1.1-4.3-3-.8-2.6-.4-5.5 1.1-7.3Z"
      fill="currentColor"
      fillOpacity={active ? 0.22 : 0.08}
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 14.5h5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity={active ? 0.95 : 0.65}
    />
  </svg>
);

/**
 * Viață — 4-petal geometric harmony bloom (replaces Safari-like Compass!)
 */
export const NavLifeIcon: React.FC<CustomIconProps> = ({ className = 'h-5 w-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5c2.2 2.4 2.5 5.4 0 8.5-2.5-3.1-2.2-6.1 0-8.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.26 : 0.1}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M12 20.5c-2.2-2.4-2.5-5.4 0-8.5 2.5 3.1 2.2 6.1 0 8.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.06}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 12c2.4-2.2 5.4-2.5 8.5 0-3.1 2.5-6.1 2.2-8.5 0Z"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.06}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M20.5 12c-2.4 2.2-5.4 2.5-8.5 0 3.1-2.5 6.1-2.2 8.5 0Z"
      fill="currentColor"
      fillOpacity={active ? 0.26 : 0.1}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

/**
 * Progres — Smooth ascending peak curve with luminous summit dot (replaces generic iOS bars)
 */
export const NavProgressIcon: React.FC<CustomIconProps> = ({ className = 'h-5 w-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 18.5C6.5 18.5 7.5 13 10.5 13c2.2 0 2.6 2.5 4.5 2.5 2.2 0 3.2-5.5 5-8.5V19H4v-.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.22 : 0.08}
    />
    <path
      d="M4 17.5C6.5 17.5 7.5 12.2 10.5 12.2c2.2 0 2.6 2.6 4.5 2.6 2.1 0 3.2-4.6 4.8-7.6"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="19.8" cy="7.2" r="2.2" fill="currentColor" />
    <path d="M4 20h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" opacity="0.55" />
  </svg>
);

/**
 * Setări — Modern horizontal tactile control sliders (replaces Apple Settings cogwheel)
 */
export const NavSettingsIcon: React.FC<{ className?: string }> = ({ className = 'h-4.5 w-4.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.5 8h6M16.5 8h3M4.5 16h3M13.5 16h6"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle
      cx="13.5"
      cy="8"
      r="2.6"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
    />
    <circle
      cx="10.5"
      cy="16"
      r="2.6"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
    />
  </svg>
);

/**
 * Check-in / Energie — Organic heart-bloom emblem (replaces Apple Health EKG line)
 */
export const CheckInBloomIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 20s-7-4.4-8.3-9.2C2.8 7.5 5 5 8 5c1.8 0 3.2.9 4 2.2C12.8 5.9 14.2 5 16 5c3 0 5.2 2.5 4.3 5.8C19 15.6 12 20 12 20Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M12 10.5v4M10 12.5h4"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Tenis — Crisp modern tennis ball with organic seam
 */
export const TennisBallIcon: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill="currentColor"
      fillOpacity="0.15"
      stroke="currentColor"
      strokeWidth="1.9"
    />
    <path
      d="M5.6 6.4c2.8 2.4 2.8 8.8 0 11.2M18.4 6.4c-2.8 2.4-2.8 8.8 0 11.2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);
