import React from 'react';

interface SanctuaryBrandLogoProps {
  theme: 'dark' | 'light' | 'pink';
  size?: number;
}

/**
 * Crisp adaptive Sanctuary brand emblem (cathedral arch + cross + overlapping slides + scrubber)
 * that automatically matches Dark, Light, and Pink Pastel operator console themes with high contrast.
 */
export const SanctuaryBrandLogo: React.FC<SanctuaryBrandLogoProps> = ({
  theme,
  size = 28,
}) => {
  const palette =
    theme === 'pink'
      ? {
          bg1: '#FFE4ED',
          bg2: '#F4BACE',
          border: '#B2426A',
          archFill: '#FFFBFD',
          inner1: '#FEE8F0',
          inner2: '#F9CEDE',
          backSlide: '#D66C90',
          frontSlide: '#FFFCFD',
          frontStroke: '#C24D78',
          halo: '#FFFFFF',
          cross: '#8A224A',
          innerStroke: '#AE3E66',
          outerStroke: '#8E264C',
          trackBg: '#E8B0C6',
          trackFg: '#A2305A',
          dot: '#8E264C',
        }
      : theme === 'light'
        ? {
            bg1: '#FFFFFF',
            bg2: '#E8EFFA',
            border: '#1E3A5F',
            archFill: '#FFFFFF',
            inner1: '#EEF4FC',
            inner2: '#DCE7F8',
            backSlide: '#6B8AB8',
            frontSlide: '#FFFFFF',
            frontStroke: '#2B4C7E',
            halo: '#FFFFFF',
            cross: '#B47B14',
            innerStroke: '#36588A',
            outerStroke: '#1E3A5F',
            trackBg: '#CBD5E1',
            trackFg: '#1E3A5F',
            dot: '#B47B14',
          }
        : {
            bg1: '#1E2942',
            bg2: '#111827',
            border: '#E5B85B',
            archFill: '#0F172A',
            inner1: '#1D2B48',
            inner2: '#131C30',
            backSlide: '#3B5284',
            frontSlide: '#1F2F52',
            frontStroke: '#D9A441',
            halo: '#0F172A',
            cross: '#F4CE74',
            innerStroke: '#B88934',
            outerStroke: '#E5B85B',
            trackBg: '#334155',
            trackFg: '#E5B85B',
            dot: '#F4CE74',
          };

  const gradId = `sanc-bg-${theme}`;
  const innerGradId = `sanc-in-${theme}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <defs>
        <linearGradient id={gradId} x1="16" y1="16" x2="240" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.bg1} />
          <stop offset="100%" stopColor={palette.bg2} />
        </linearGradient>
        <linearGradient id={innerGradId} x1="128" y1="48" x2="128" y2="188" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.inner1} />
          <stop offset="100%" stopColor={palette.inner2} />
        </linearGradient>
      </defs>

      <rect
        x="10"
        y="10"
        width="236"
        height="236"
        rx="54"
        fill={`url(#${gradId})`}
        stroke={palette.border}
        strokeWidth="9"
      />

      <path
        d="M60 214 L60 128 C60 82 86 48 128 34 C170 48 196 82 196 128 L196 214 Z"
        fill={palette.archFill}
        stroke={palette.outerStroke}
        strokeWidth="8"
        strokeLinejoin="round"
      />

      <path
        d="M72 188 L72 128 C72 88 94 60 128 48 C162 60 184 88 184 128 L184 188 Z"
        fill={`url(#${innerGradId})`}
        stroke={palette.innerStroke}
        strokeWidth="4.5"
      />

      <polygon points="83,108 158,118 158,164 83,174" fill={palette.backSlide} opacity="0.9" />
      <polygon
        points="96,130 172,120 172,182 96,172"
        fill={palette.frontSlide}
        stroke={palette.frontStroke}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />

      <line x1="128" y1="68" x2="128" y2="158" stroke={palette.halo} strokeWidth="20" strokeLinecap="round" />
      <line x1="98" y1="96" x2="158" y2="96" stroke={palette.halo} strokeWidth="20" strokeLinecap="round" />
      <line x1="128" y1="68" x2="128" y2="158" stroke={palette.cross} strokeWidth="12" />
      <line x1="98" y1="96" x2="158" y2="96" stroke={palette.cross} strokeWidth="12" />

      <line x1="76" y1="201" x2="180" y2="201" stroke={palette.trackBg} strokeWidth="7" strokeLinecap="round" />
      <line x1="76" y1="201" x2="148" y2="201" stroke={palette.trackFg} strokeWidth="7" strokeLinecap="round" />
      <circle cx="148" cy="201" r="8" fill={palette.dot} />
    </svg>
  );
};
