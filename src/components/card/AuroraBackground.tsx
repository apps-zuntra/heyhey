import React from 'react';

interface AuroraBackgroundProps {
  theme?: 'light' | 'dark';
  inCard?: boolean;
}

/**
 * 21st.dev inspired Aurora Background
 * Soft animated atmospheric gradient & flowing SVG paths.
 * Visibly renders warm ivory, lavender, amber, and soft blue ambient light
 * directly behind the card elements with smooth, continuous drift.
 */
export const AuroraBackground: React.FC<AuroraBackgroundProps> = ({ 
  theme = 'light',
  inCard = false 
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`${
        inCard ? 'absolute' : 'fixed'
      } inset-0 pointer-events-none overflow-hidden select-none z-0`}
      aria-hidden="true"
    >
      {/* 1. Visible Atmospheric Aurora Light Orbs */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Warm Terracotta / Amber Orb - Top Left */}
        <div
          className={`aurora-orb-1 absolute -top-[12%] -left-[15%] w-[80vw] h-[80vw] max-w-[420px] max-h-[420px] rounded-full filter blur-[55px] sm:blur-[70px] transition-colors duration-700 ${
            isDark
              ? 'bg-[#CC785C]/20'
              : 'bg-[#E2856E]/22'
          }`}
          style={{ willChange: 'transform' }}
        />

        {/* Soft Lavender Orb - Mid Right */}
        <div
          className={`aurora-orb-2 absolute top-[28%] -right-[18%] w-[85vw] h-[85vw] max-w-[440px] max-h-[440px] rounded-full filter blur-[60px] sm:blur-[75px] transition-colors duration-700 ${
            isDark
              ? 'bg-[#8B74B8]/18'
              : 'bg-[#9D88C7]/22'
          }`}
          style={{ willChange: 'transform' }}
        />

        {/* Serene Atmospheric Soft Blue - Bottom Left */}
        <div
          className={`aurora-orb-3 absolute -bottom-[10%] -left-[10%] w-[80vw] h-[80vw] max-w-[400px] max-h-[400px] rounded-full filter blur-[55px] sm:blur-[70px] transition-colors duration-700 ${
            isDark
              ? 'bg-[#3D72A4]/18'
              : 'bg-[#6BA4D6]/20'
          }`}
          style={{ willChange: 'transform' }}
        />

        {/* Warm Gold / Peach Ambient Highlight - Center/Top */}
        <div
          className={`aurora-orb-4 absolute top-[10%] left-[25%] w-[65vw] h-[65vw] max-w-[320px] max-h-[320px] rounded-full filter blur-[50px] sm:blur-[65px] transition-colors duration-700 ${
            isDark
              ? 'bg-[#D97706]/12'
              : 'bg-[#F7D8B5]/35'
          }`}
          style={{ willChange: 'transform' }}
        />
      </div>

      {/* 2. Distinct, Flowing Minimalist Hairline SVG Contours */}
      <svg
        className="aurora-svg-paths absolute inset-0 w-full h-full opacity-85"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="aurora-curve-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#CC785C' : '#CC785C'} stopOpacity={isDark ? '0.35' : '0.32'} />
            <stop offset="50%" stopColor={isDark ? '#9D88C7' : '#8B74B8'} stopOpacity={isDark ? '0.28' : '0.25'} />
            <stop offset="100%" stopColor={isDark ? '#6BA4D6' : '#6BA4D6'} stopOpacity="0.08" />
          </linearGradient>

          <linearGradient id="aurora-curve-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#C4BEB5' : '#8E8B82'} stopOpacity={isDark ? '0.25' : '0.26'} />
            <stop offset="55%" stopColor={isDark ? '#CC785C' : '#D97706'} stopOpacity={isDark ? '0.22' : '0.22'} />
            <stop offset="100%" stopColor={isDark ? '#8B74B8' : '#9D88C7'} stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="aurora-curve-3" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#6BA4D6' : '#6BA4D6'} stopOpacity={isDark ? '0.28' : '0.26'} />
            <stop offset="65%" stopColor={isDark ? '#D5CEC5' : '#CC785C'} stopOpacity={isDark ? '0.18' : '0.18'} />
            <stop offset="100%" stopColor={isDark ? '#CC785C' : '#9D88C7'} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Primary Flowing Contour Wave across top & profile */}
        <path
          d="M-50,180 C200,310 400,90 700,210 C920,300 1020,160 1150,220"
          fill="none"
          stroke="url(#aurora-curve-1)"
          strokeWidth="1.5"
          className="aurora-path-1"
        />

        {/* Harmonic Counter-Wave passing behind CTA button */}
        <path
          d="M-60,520 C180,410 480,620 740,470 C960,340 1040,540 1160,480"
          fill="none"
          stroke="url(#aurora-curve-2)"
          strokeWidth="1.35"
          className="aurora-path-2"
        />

        {/* Subtle Lower Wave contour below QR code */}
        <path
          d="M-40,820 C260,720 540,890 820,770 C980,710 1050,830 1140,790"
          fill="none"
          stroke="url(#aurora-curve-3)"
          strokeWidth="1.4"
          className="aurora-path-3"
        />
      </svg>
    </div>
  );
};
