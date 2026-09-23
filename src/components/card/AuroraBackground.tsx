import React from 'react';
import { resolveTheme } from '../../utils/themes';

interface AuroraBackgroundProps {
  theme?: string;
  inCard?: boolean;
}

/**
 * Atmospheric Aurora Background with multi-theme support.
 * Visibly renders smooth animated ambient glow orbs & flowing hairline SVG paths
 * tailored to each active theme (Warm Ivory, Obsidian Dark, Nordic Emerald, Cosmic Indigo, Sunset Amber, Frost Minimal).
 */
export const AuroraBackground: React.FC<AuroraBackgroundProps> = ({ 
  theme = 'ivory',
  inCard = false 
}) => {
  const currentTheme = resolveTheme(theme);
  const { orbs, isDark } = currentTheme;

  return (
    <div
      className={`${
        inCard ? 'absolute' : 'fixed'
      } inset-0 pointer-events-none overflow-hidden select-none z-0`}
      aria-hidden="true"
    >
      {/* 1. Visible Atmospheric Aurora Light Orbs */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Orb 1 - Top Left */}
        <div
          className={`aurora-orb-1 absolute -top-[12%] -left-[15%] w-[80vw] h-[80vw] max-w-[420px] max-h-[420px] rounded-full filter blur-[55px] sm:blur-[70px] transition-colors duration-700 ${orbs.color1}`}
          style={{ willChange: 'transform' }}
        />

        {/* Orb 2 - Mid Right */}
        <div
          className={`aurora-orb-2 absolute top-[28%] -right-[18%] w-[85vw] h-[85vw] max-w-[440px] max-h-[440px] rounded-full filter blur-[60px] sm:blur-[75px] transition-colors duration-700 ${orbs.color2}`}
          style={{ willChange: 'transform' }}
        />

        {/* Orb 3 - Bottom Left */}
        <div
          className={`aurora-orb-3 absolute -bottom-[10%] -left-[10%] w-[80vw] h-[80vw] max-w-[400px] max-h-[400px] rounded-full filter blur-[55px] sm:blur-[70px] transition-colors duration-700 ${orbs.color3}`}
          style={{ willChange: 'transform' }}
        />

        {/* Orb 4 - High Ambient Glow (above headshot) */}
        <div
          className={`aurora-orb-4 absolute -top-[5%] left-[20%] w-[65vw] h-[65vw] max-w-[320px] max-h-[320px] rounded-full filter blur-[50px] sm:blur-[65px] transition-colors duration-700 ${orbs.color4}`}
          style={{ willChange: 'transform' }}
        />
      </div>

      {/* 2. Flowing Minimalist Hairline SVG Contours */}
      <svg
        className="aurora-svg-paths absolute inset-0 w-full h-full opacity-85"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="aurora-curve-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={orbs.curves[0]} stopOpacity={isDark ? '0.38' : '0.32'} />
            <stop offset="50%" stopColor={orbs.curves[1]} stopOpacity={isDark ? '0.28' : '0.25'} />
            <stop offset="100%" stopColor={orbs.curves[2]} stopOpacity="0.08" />
          </linearGradient>

          <linearGradient id="aurora-curve-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={orbs.curves[1]} stopOpacity={isDark ? '0.30' : '0.26'} />
            <stop offset="55%" stopColor={orbs.curves[0]} stopOpacity={isDark ? '0.24' : '0.22'} />
            <stop offset="100%" stopColor={orbs.curves[2]} stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="aurora-curve-3" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={orbs.curves[2]} stopOpacity={isDark ? '0.32' : '0.26'} />
            <stop offset="65%" stopColor={orbs.curves[0]} stopOpacity={isDark ? '0.20' : '0.18'} />
            <stop offset="100%" stopColor={orbs.curves[1]} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Upper Contour Wave (flows gracefully above headshot) */}
        <path
          d="M-50,65 C220,115 420,25 680,80 C920,125 1020,45 1150,70"
          fill="none"
          stroke="url(#aurora-curve-1)"
          strokeWidth="1.25"
          className="aurora-path-1"
        />

        {/* Mid-Lower Contour Wave (flows below profile text and actions) */}
        <path
          d="M-60,560 C180,470 480,630 740,500 C960,420 1040,580 1160,520"
          fill="none"
          stroke="url(#aurora-curve-2)"
          strokeWidth="1.35"
          className="aurora-path-2"
        />

        {/* Base Ambient Wave Contour */}
        <path
          d="M-40,840 C260,780 540,910 820,810 C980,750 1050,860 1140,820"
          fill="none"
          stroke="url(#aurora-curve-3)"
          strokeWidth="1.2"
          className="aurora-path-3"
        />
      </svg>
    </div>
  );
};
