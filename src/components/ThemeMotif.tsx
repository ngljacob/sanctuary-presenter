import React, { useId } from 'react';
import { WorshipTheme } from '../types/presentation';

interface ThemeMotifProps {
  theme: WorshipTheme;
  /** When true, displays slow, calming ambient motion behind the text */
  subtleMotion?: boolean;
}

/**
 * Studio-grade background layering for Sanctuary worship slides:
 * 1. Subtle 2%–3% SVG noise/linen/silk/velvet grain overlay (tactile paper & velvet finish)
 * 2. Delicate, non-distracting decorative SVG artwork that respects a clean center safe-zone
 * 3. Optional Subtle Motion layer (slow light rays, floating motes, breathing aurora, or drifting clouds)
 */
export const ThemeMotif: React.FC<ThemeMotifProps> = ({ theme, subtleMotion = false }) => {
  const uid = useId().replace(/:/g, '');
  const accent = theme.accentColor;

  const renderMotionLayer = () => {
    if (!subtleMotion) return null;

    if (theme.motionType === 'rays') {
      return (
        <div
          className="stage-motion-layer stage-motion-layer--rays"
          style={{ '--motion-accent': accent } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="motion-ray motion-ray--1" />
          <span className="motion-ray motion-ray--2" />
          <span className="motion-ray motion-ray--3" />
        </div>
      );
    }

    if (theme.motionType === 'motes') {
      return (
        <div
          className="stage-motion-layer stage-motion-layer--motes"
          style={{ '--motion-accent': accent } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="motion-mote motion-mote--1" />
          <span className="motion-mote motion-mote--2" />
          <span className="motion-mote motion-mote--3" />
          <span className="motion-mote motion-mote--4" />
          <span className="motion-mote motion-mote--5" />
          <span className="motion-mote motion-mote--6" />
        </div>
      );
    }

    if (theme.motionType === 'aurora') {
      return (
        <div
          className="stage-motion-layer stage-motion-layer--aurora"
          style={{ '--motion-accent': accent } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="motion-aurora motion-aurora--1" />
          <span className="motion-aurora motion-aurora--2" />
        </div>
      );
    }

    if (theme.motionType === 'clouds') {
      return (
        <div
          className="stage-motion-layer stage-motion-layer--clouds"
          style={{ '--motion-accent': accent } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="motion-cloud motion-cloud--1" />
          <span className="motion-cloud motion-cloud--2" />
        </div>
      );
    }

    // Default: pearlescent shimmer
    return (
      <div
        className="stage-motion-layer stage-motion-layer--shimmer"
        style={{ '--motion-accent': accent } as React.CSSProperties}
        aria-hidden="true"
      >
        <span className="motion-orb motion-orb--1" />
        <span className="motion-orb motion-orb--2" />
      </div>
    );
  };

  const renderArtwork = () => {
    // 1. NEW — Pastel Rose Quartz: blush silk sheen ribbons + delicate pearl orbs
    if (theme.motif === 'rose-silk') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`silk1-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
              <stop offset="48%" stopColor={accent} stopOpacity="0.09" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`silk2-${uid}`} x1="100%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.14" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Sweeping top-left silk fold */}
          <path
            d="M 0 0 L 560 0 C 420 110, 260 170, 0 265 Z"
            fill={`url(#silk1-${uid})`}
          />
          <path
            d="M 0 175 C 185 110, 355 55, 515 0"
            fill="none"
            stroke={accent}
            strokeOpacity="0.16"
            strokeWidth="1.4"
          />
          {/* Sweeping bottom-right silk fold */}
          <path
            d="M 1280 720 L 720 720 C 865 610, 1020 550, 1280 445 Z"
            fill={`url(#silk2-${uid})`}
          />
          <path
            d="M 760 720 C 920 658, 1095 602, 1280 518"
            fill="none"
            stroke={accent}
            strokeOpacity="0.15"
            strokeWidth="1.3"
          />
          {/* Minimal hairline outer frame */}
          <rect
            x="32"
            y="28"
            width="1216"
            height="664"
            rx="14"
            fill="none"
            stroke={accent}
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
        </svg>
      );
    }

    // 2. NEW — Pastel Matcha & Oat: watercolor sage corner washes + delicate sprig
    if (theme.motif === 'matcha-wash') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`matchaTL-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#8DB087" stopOpacity="0.34" />
              <stop offset="62%" stopColor="#A9C7A2" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#A9C7A2" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`matchaBR-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7EA478" stopOpacity="0.32" />
              <stop offset="60%" stopColor="#A5C39E" stopOpacity="0.13" />
              <stop offset="100%" stopColor="#A5C39E" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Organic corner watercolor washes outside lyric safe-zone */}
          <ellipse cx="95" cy="90" rx="310" ry="220" transform="rotate(-14 95 90)" fill={`url(#matchaTL-${uid})`} />
          <ellipse cx="1185" cy="635" rx="320" ry="230" transform="rotate(-12 1185 635)" fill={`url(#matchaBR-${uid})`} />
          {/* Fine organic corner botanical line-art */}
          <g stroke={accent} strokeOpacity="0.26" fill={accent} fillOpacity="0.11" strokeWidth="1.6">
            <path d="M 12 205 Q 88 130 182 26" fill="none" strokeLinecap="round" />
            <ellipse cx="56" cy="144" rx="20" ry="8" transform="rotate(-44 56 144)" />
            <ellipse cx="92" cy="148" rx="18" ry="7.5" transform="rotate(14 92 148)" />
            <ellipse cx="106" cy="96" rx="19" ry="7.5" transform="rotate(-50 106 96)" />
            <ellipse cx="144" cy="94" rx="17" ry="7" transform="rotate(10 144 94)" />
            <ellipse cx="152" cy="48" rx="15" ry="6.5" transform="rotate(-54 152 48)" />
          </g>
          <g
            stroke={accent}
            strokeOpacity="0.26"
            fill={accent}
            fillOpacity="0.11"
            strokeWidth="1.6"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 12 205 Q 88 130 182 26" fill="none" strokeLinecap="round" />
            <ellipse cx="56" cy="144" rx="20" ry="8" transform="rotate(-44 56 144)" />
            <ellipse cx="92" cy="148" rx="18" ry="7.5" transform="rotate(14 92 148)" />
            <ellipse cx="106" cy="96" rx="19" ry="7.5" transform="rotate(-50 106 96)" />
            <ellipse cx="144" cy="94" rx="17" ry="7" transform="rotate(10 144 94)" />
            <ellipse cx="152" cy="48" rx="15" ry="6.5" transform="rotate(-54 152 48)" />
          </g>
        </svg>
      );
    }

    // 3. NEW — Pastel Periwinkle Cloud: layered cloud silhouettes along the bottom
    if (theme.motif === 'periwinkle-cloud') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`cloudBack-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.56" />
              <stop offset="100%" stopColor="#D6DEF9" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id={`cloudFront-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#E9ECFD" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          {/* Soft upper atmospheric arc */}
          <path
            d="M 140 0 Q 640 120 1140 0"
            fill="none"
            stroke={accent}
            strokeOpacity="0.11"
            strokeWidth="1.5"
          />
          {/* Back translucent cloud bank (strictly bottom 24% of frame) */}
          <path
            d="M 0 605 C 90 555, 190 562, 270 594 C 350 542, 470 538, 560 582 C 650 536, 770 542, 855 588 C 945 548, 1060 554, 1140 596 C 1205 572, 1250 578, 1280 592 L 1280 720 L 0 720 Z"
            fill={`url(#cloudBack-${uid})`}
          />
          {/* Mid cloud ridge */}
          <path
            d="M 0 644 C 120 598, 250 608, 360 642 C 470 596, 610 598, 715 640 C 835 592, 980 604, 1085 642 C 1165 614, 1230 622, 1280 638 L 1280 720 L 0 720 Z"
            fill={`url(#cloudFront-${uid})`}
          />
          {/* Delicate silver-periwinkle cloud crest line */}
          <path
            d="M 0 644 C 120 598, 250 608, 360 642 C 470 596, 610 598, 715 640 C 835 592, 980 604, 1085 642 C 1165 614, 1230 622, 1280 638"
            fill="none"
            stroke={accent}
            strokeOpacity="0.14"
            strokeWidth="1.4"
          />
        </svg>
      );
    }

    // 4. NEW — Stained Glass Prism: pastel geometric light shards refracting from top corners
    if (theme.motif === 'stained-glass') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Top-left translucent pastel prism shards */}
          <g fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.2">
            <polygon points="0,0 245,0 135,165 0,130" fill="#E39EC5" />
            <polygon points="245,0 410,0 250,122 135,165" fill="#F2C88B" />
            <polygon points="0,130 135,165 78,315 0,275" fill="#A9B8EA" />
            <polygon points="135,165 250,122 190,235 78,315" fill="#9FD3C8" fillOpacity="0.15" />
            <polygon points="410,0 535,0 350,82 250,122" fill="#C9A8E6" fillOpacity="0.16" />
          </g>
          {/* Top-right translucent pastel prism shards */}
          <g fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.2">
            <polygon points="1280,0 1035,0 1145,165 1280,130" fill="#8DC2EB" />
            <polygon points="1035,0 870,0 1030,122 1145,165" fill="#C7A6E8" />
            <polygon points="1280,130 1145,165 1202,315 1280,275" fill="#F2C693" />
            <polygon points="1145,165 1030,122 1090,235 1202,315" fill="#E5A7C6" fillOpacity="0.15" />
            <polygon points="870,0 745,0 930,82 1030,122" fill="#9FD3C8" fillOpacity="0.16" />
          </g>
          {/* Delicate bottom refraction glint */}
          <polygon
            points="0,720 190,720 65,610 0,635"
            fill="#E39EC5"
            fillOpacity="0.12"
          />
          <polygon
            points="1280,720 1090,720 1215,610 1280,635"
            fill="#8DC2EB"
            fillOpacity="0.12"
          />
          {/* Minimal hairline border */}
          <rect
            x="30"
            y="26"
            width="1220"
            height="668"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />
        </svg>
      );
    }

    // 5. NEW — Sanctuary Cross Glow: minimal thin-line cross with soft radial golden backlight
    if (theme.motif === 'cross-glow') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`crossBacklight-${uid}`} cx="50%" cy="42%" r="36%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
              <stop offset="40%" stopColor={accent} stopOpacity="0.12" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`crossLineV-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.06" />
              <stop offset="35%" stopColor={accent} stopOpacity="0.36" />
              <stop offset="65%" stopColor={accent} stopOpacity="0.28" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id={`crossLineH-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.04" />
              <stop offset="50%" stopColor={accent} stopOpacity="0.36" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.04" />
            </linearGradient>
          </defs>
          {/* Soft radial golden backlight */}
          <circle cx="640" cy="300" r="290" fill={`url(#crossBacklight-${uid})`} />
          <circle
            cx="640"
            cy="300"
            r="175"
            fill="none"
            stroke={accent}
            strokeOpacity="0.11"
            strokeWidth="1"
          />
          <circle
            cx="640"
            cy="300"
            r="250"
            fill="none"
            stroke={accent}
            strokeOpacity="0.07"
            strokeWidth="1"
          />
          {/* Refined thin-line sanctuary cross silhouette */}
          <line
            x1="640"
            y1="88"
            x2="640"
            y2="632"
            stroke={`url(#crossLineV-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <line
            x1="468"
            y1="278"
            x2="812"
            y2="278"
            stroke={`url(#crossLineH-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Subtle inner sanctuary frame */}
          <rect
            x="40"
            y="34"
            width="1200"
            height="652"
            rx="12"
            fill="none"
            stroke={accent}
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
        </svg>
      );
    }

    // 6. NEW — Botanical Gold Frame: double-hairline antique gold border + corner eucalyptus/olive art
    if (theme.motif === 'botanical-gold') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Minimalist double-hairline antique gold border */}
          <rect
            x="32"
            y="28"
            width="1216"
            height="664"
            rx="8"
            fill="none"
            stroke={accent}
            strokeOpacity="0.46"
            strokeWidth="1.8"
          />
          <rect
            x="44"
            y="40"
            width="1192"
            height="640"
            rx="5"
            fill="none"
            stroke={accent}
            strokeOpacity="0.24"
            strokeWidth="1"
          />
          {/* Corner diamond ornaments on open corners */}
          <rect
            x="1229"
            y="35"
            width="9"
            height="9"
            transform="rotate(45 1233.5 39.5)"
            fill={accent}
            fillOpacity="0.44"
          />
          <rect
            x="40"
            y="676"
            width="9"
            height="9"
            transform="rotate(45 44.5 680.5)"
            fill={accent}
            fillOpacity="0.44"
          />
          {/* Top-left delicate olive & eucalyptus botanical line-art */}
          <g stroke={accent} strokeOpacity="0.52" fill={accent} fillOpacity="0.11" strokeWidth="1.6">
            <path d="M 38 228 Q 92 132 232 36" fill="none" strokeLinecap="round" />
            <path d="M 60 164 Q 112 152 152 126" fill="none" strokeLinecap="round" strokeOpacity="0.38" />
            <ellipse cx="64" cy="176" rx="19" ry="7" transform="rotate(-48 64 176)" />
            <ellipse cx="96" cy="168" rx="17" ry="6.5" transform="rotate(14 96 168)" />
            <ellipse cx="104" cy="118" rx="20" ry="7" transform="rotate(-44 104 118)" />
            <ellipse cx="144" cy="112" rx="18" ry="6.5" transform="rotate(12 144 112)" />
            <ellipse cx="152" cy="72" rx="19" ry="6.5" transform="rotate(-38 152 72)" />
            <ellipse cx="192" cy="68" rx="16" ry="6" transform="rotate(8 192 68)" />
            <ellipse cx="206" cy="45" rx="14" ry="5.5" transform="rotate(-24 206 45)" />
            <circle cx="80" cy="142" r="3" fill={accent} fillOpacity="0.38" />
            <circle cx="132" cy="92" r="2.8" fill={accent} fillOpacity="0.38" />
            <circle cx="176" cy="54" r="2.5" fill={accent} fillOpacity="0.35" />
          </g>
          {/* Bottom-right mirrored botanical sprig */}
          <g
            stroke={accent}
            strokeOpacity="0.52"
            fill={accent}
            fillOpacity="0.11"
            strokeWidth="1.6"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 38 228 Q 92 132 232 36" fill="none" strokeLinecap="round" />
            <path d="M 60 164 Q 112 152 152 126" fill="none" strokeLinecap="round" strokeOpacity="0.38" />
            <ellipse cx="64" cy="176" rx="19" ry="7" transform="rotate(-48 64 176)" />
            <ellipse cx="96" cy="168" rx="17" ry="6.5" transform="rotate(14 96 168)" />
            <ellipse cx="104" cy="118" rx="20" ry="7" transform="rotate(-44 104 118)" />
            <ellipse cx="144" cy="112" rx="18" ry="6.5" transform="rotate(12 144 112)" />
            <ellipse cx="152" cy="72" rx="19" ry="6.5" transform="rotate(-38 152 72)" />
            <ellipse cx="192" cy="68" rx="16" ry="6" transform="rotate(8 192 68)" />
            <ellipse cx="206" cy="45" rx="14" ry="5.5" transform="rotate(-24 206 45)" />
            <circle cx="80" cy="142" r="3" fill={accent} fillOpacity="0.38" />
            <circle cx="132" cy="92" r="2.8" fill={accent} fillOpacity="0.38" />
            <circle cx="176" cy="54" r="2.5" fill={accent} fillOpacity="0.35" />
          </g>
        </svg>
      );
    }

    // 7. NEW — Christmas Eve Candlelight: antique gold frame + top Bethlehem Star + corner evergreen/berry sprigs
    if (theme.motif === 'christmas-candlelight') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`xmasStarGlow-${uid}`} cx="50%" cy="11%" r="22%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
              <stop offset="55%" stopColor={accent} stopOpacity="0.1" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`xmasCandle-${uid}`} cx="50%" cy="100%" r="48%">
              <stop offset="0%" stopColor="#F5B951" stopOpacity="0.28" />
              <stop offset="58%" stopColor="#D97736" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#D97736" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill={`url(#xmasStarGlow-${uid})`} />
          <rect width="1280" height="720" fill={`url(#xmasCandle-${uid})`} />
          {/* Double antique gold hairline border */}
          <rect
            x="30"
            y="26"
            width="1220"
            height="668"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.38"
            strokeWidth="1.6"
          />
          <rect
            x="42"
            y="38"
            width="1196"
            height="644"
            rx="6"
            fill="none"
            stroke={accent}
            strokeOpacity="0.18"
            strokeWidth="1"
          />
          {/* Radiant Star of Bethlehem cleanly above lyric safe-zone */}
          <g transform="translate(640 78)" stroke={accent} fill={accent}>
            <line x1="0" y1="-34" x2="0" y2="42" strokeWidth="1.8" strokeOpacity="0.72" />
            <line x1="-30" y1="0" x2="30" y2="0" strokeWidth="1.8" strokeOpacity="0.72" />
            <line x1="-15" y1="-15" x2="15" y2="15" strokeWidth="1.1" strokeOpacity="0.45" />
            <line x1="15" y1="-15" x2="-15" y2="15" strokeWidth="1.1" strokeOpacity="0.45" />
            <circle cx="0" cy="0" r="4.5" fillOpacity="0.9" />
          </g>
          {/* Corner evergreen pine & crimson holly berry sprigs (top-left & bottom-right) */}
          <g stroke="#68A37D" strokeOpacity="0.52" fill="#2D6A4F" fillOpacity="0.26" strokeWidth="1.5">
            <path d="M 38 205 Q 90 120 210 38" fill="none" strokeLinecap="round" />
            <ellipse cx="66" cy="160" rx="18" ry="6.5" transform="rotate(-48 66 160)" />
            <ellipse cx="102" cy="112" rx="19" ry="6.5" transform="rotate(-42 102 112)" />
            <ellipse cx="148" cy="70" rx="18" ry="6" transform="rotate(-32 148 70)" />
            <ellipse cx="96" cy="154" rx="16" ry="5.5" transform="rotate(14 96 154)" />
            <ellipse cx="138" cy="108" rx="16" ry="5.5" transform="rotate(12 138 108)" />
            <circle cx="88" cy="134" r="4.2" fill="#D64550" stroke="none" fillOpacity="0.78" />
            <circle cx="96" cy="140" r="3.6" fill="#E05A64" stroke="none" fillOpacity="0.78" />
            <circle cx="144" cy="86" r="3.8" fill="#D64550" stroke="none" fillOpacity="0.72" />
          </g>
          <g
            stroke="#68A37D"
            strokeOpacity="0.52"
            fill="#2D6A4F"
            fillOpacity="0.26"
            strokeWidth="1.5"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 38 205 Q 90 120 210 38" fill="none" strokeLinecap="round" />
            <ellipse cx="66" cy="160" rx="18" ry="6.5" transform="rotate(-48 66 160)" />
            <ellipse cx="102" cy="112" rx="19" ry="6.5" transform="rotate(-42 102 112)" />
            <ellipse cx="148" cy="70" rx="18" ry="6" transform="rotate(-32 148 70)" />
            <ellipse cx="96" cy="154" rx="16" ry="5.5" transform="rotate(14 96 154)" />
            <ellipse cx="138" cy="108" rx="16" ry="5.5" transform="rotate(12 138 108)" />
            <circle cx="88" cy="134" r="4.2" fill="#D64550" stroke="none" fillOpacity="0.78" />
            <circle cx="96" cy="140" r="3.6" fill="#E05A64" stroke="none" fillOpacity="0.78" />
            <circle cx="144" cy="86" r="3.8" fill="#D64550" stroke="none" fillOpacity="0.72" />
          </g>
        </svg>
      );
    }

    // 8. NEW — Bethlehem Star & Snow: radiant star above + gentle winter snow hills below
    if (theme.motif === 'christmas-bethlehem') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`bethStar-${uid}`} cx="50%" cy="13%" r="28%">
              <stop offset="0%" stopColor="#FFF4CC" stopOpacity="0.48" />
              <stop offset="45%" stopColor={accent} stopOpacity="0.14" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill={`url(#bethStar-${uid})`} />
          {/* Bethlehem Star centered cleanly at the top */}
          <g transform="translate(640 90)" stroke="#FFF3C4" fill="#FFF7D6">
            <line x1="0" y1="-56" x2="0" y2="76" strokeWidth="2.2" strokeOpacity="0.78" />
            <line x1="-52" y1="0" x2="52" y2="0" strokeWidth="2" strokeOpacity="0.74" />
            <line x1="-24" y1="-24" x2="24" y2="24" strokeWidth="1.2" strokeOpacity="0.45" />
            <line x1="24" y1="-24" x2="-24" y2="24" strokeWidth="1.2" strokeOpacity="0.45" />
            <circle cx="0" cy="0" r="5.5" fillOpacity="0.95" />
          </g>
          {/* Distant winter stars & soft drifting snowflakes outside center safe-zone */}
          <g fill="#FFFFFF" fillOpacity="0.58">
            <circle cx="124" cy="76" r="2.2" />
            <circle cx="242" cy="134" r="1.5" />
            <circle cx="380" cy="64" r="1.8" />
            <circle cx="910" cy="72" r="2" />
            <circle cx="1044" cy="128" r="1.6" />
            <circle cx="1162" cy="86" r="2.3" />
            <circle cx="152" cy="542" r="1.8" />
            <circle cx="1136" cy="532" r="1.8" />
            <circle cx="286" cy="576" r="1.4" />
            <circle cx="994" cy="566" r="1.5" />
          </g>
          {/* Layered snow-dusted Bethlehem hills along bottom edge */}
          <path
            d="M 0 644 Q 260 594 560 634 T 1280 618 L 1280 720 L 0 720 Z"
            fill="#93B8E8"
            fillOpacity="0.14"
          />
          <path
            d="M 0 668 Q 360 626 740 664 T 1280 648 L 1280 720 L 0 720 Z"
            fill="#E2EEFC"
            fillOpacity="0.18"
          />
          <path
            d="M 0 668 Q 360 626 740 664 T 1280 648"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
        </svg>
      );
    }

    // 9. NEW — Pastel Winter Holly: warm alabaster frame with frosted sage-pine & crimson berries
    if (theme.motif === 'christmas-holly') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x="32"
            y="28"
            width="1216"
            height="664"
            rx="10"
            fill="none"
            stroke="#B68B3C"
            strokeOpacity="0.38"
            strokeWidth="1.6"
          />
          <rect
            x="44"
            y="40"
            width="1192"
            height="640"
            rx="6"
            fill="none"
            stroke="#2D6A4F"
            strokeOpacity="0.18"
            strokeWidth="1"
          />
          {/* Top-left frosted pine & holly sprig */}
          <g stroke="#2D6A4F" strokeOpacity="0.44" fill="#3B7A5E" fillOpacity="0.14" strokeWidth="1.6">
            <path d="M 38 224 Q 94 128 228 36" fill="none" strokeLinecap="round" />
            <ellipse cx="66" cy="172" rx="20" ry="7.5" transform="rotate(-48 66 172)" />
            <ellipse cx="104" cy="118" rx="21" ry="7.5" transform="rotate(-42 104 118)" />
            <ellipse cx="154" cy="70" rx="19" ry="7" transform="rotate(-34 154 70)" />
            <ellipse cx="102" cy="166" rx="17" ry="6.5" transform="rotate(14 102 166)" />
            <ellipse cx="148" cy="112" rx="17" ry="6.5" transform="rotate(12 148 112)" />
            <circle cx="88" cy="142" r="4.8" fill={accent} stroke="none" fillOpacity="0.68" />
            <circle cx="97" cy="148" r="4" fill={accent} stroke="none" fillOpacity="0.58" />
            <circle cx="144" cy="90" r="4.2" fill={accent} stroke="none" fillOpacity="0.64" />
          </g>
          {/* Bottom-right mirrored frosted pine & holly sprig */}
          <g
            stroke="#2D6A4F"
            strokeOpacity="0.44"
            fill="#3B7A5E"
            fillOpacity="0.14"
            strokeWidth="1.6"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 38 224 Q 94 128 228 36" fill="none" strokeLinecap="round" />
            <ellipse cx="66" cy="172" rx="20" ry="7.5" transform="rotate(-48 66 172)" />
            <ellipse cx="104" cy="118" rx="21" ry="7.5" transform="rotate(-42 104 118)" />
            <ellipse cx="154" cy="70" rx="19" ry="7" transform="rotate(-34 154 70)" />
            <ellipse cx="102" cy="166" rx="17" ry="6.5" transform="rotate(14 102 166)" />
            <ellipse cx="148" cy="112" rx="17" ry="6.5" transform="rotate(12 148 112)" />
            <circle cx="88" cy="142" r="4.8" fill={accent} stroke="none" fillOpacity="0.68" />
            <circle cx="97" cy="148" r="4" fill={accent} stroke="none" fillOpacity="0.58" />
            <circle cx="144" cy="90" r="4.2" fill={accent} stroke="none" fillOpacity="0.64" />
          </g>
        </svg>
      );
    }

    // 10. NEW — Easter Resurrection Sunrise: radiant dawn halo, garden horizon arc & slender top cross crest
    if (theme.motif === 'easter-sunrise') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`easterSun-${uid}`} cx="50%" cy="18%" r="42%">
              <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.52" />
              <stop offset="48%" stopColor={accent} stopOpacity="0.14" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill={`url(#easterSun-${uid})`} />
          {/* Gentle diagonal dawn sunbeams */}
          <g stroke={accent} strokeOpacity="0.16" strokeWidth="1.5">
            <line x1="640" y1="68" x2="210" y2="290" />
            <line x1="640" y1="68" x2="380" y2="330" />
            <line x1="640" y1="68" x2="900" y2="330" />
            <line x1="640" y1="68" x2="1070" y2="290" />
          </g>
          {/* Slender Easter cross crest centered cleanly above the lyric safe-zone */}
          <g stroke={accent} strokeOpacity="0.56" strokeLinecap="round">
            <line x1="640" y1="36" x2="640" y2="124" strokeWidth="3.2" />
            <line x1="612" y1="64" x2="668" y2="64" strokeWidth="3.2" />
          </g>
          <circle cx="640" cy="64" r="34" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="1.1" />
          {/* Peaceful garden hill horizon arc along the bottom */}
          <path
            d="M 0 658 Q 340 606 640 636 Q 960 666 1280 618 L 1280 720 L 0 720 Z"
            fill={accent}
            fillOpacity="0.09"
          />
          <path
            d="M 0 658 Q 340 606 640 636 Q 960 666 1280 618"
            fill="none"
            stroke={accent}
            strokeOpacity="0.32"
            strokeWidth="1.6"
          />
          {/* Subtle hairline editorial border */}
          <rect
            x="32"
            y="26"
            width="1216"
            height="668"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
        </svg>
      );
    }

    // 11. NEW — Easter Empty Tomb Glory: arched stone doorway glow along bottom + subtle radiant rays
    if (theme.motif === 'easter-empty-tomb') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`tombGlow-${uid}`} cx="50%" cy="88%" r="36%">
              <stop offset="0%" stopColor="#FFE8A3" stopOpacity="0.46" />
              <stop offset="46%" stopColor={accent} stopOpacity="0.16" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill={`url(#tombGlow-${uid})`} />
          {/* Radiant golden arch of the empty tomb cleanly framed at bottom */}
          <path
            d="M 548 720 L 548 632 A 92 92 0 0 1 732 632 L 732 720 Z"
            fill={accent}
            fillOpacity="0.14"
            stroke={accent}
            strokeOpacity="0.42"
            strokeWidth="1.8"
          />
          {/* Rolled-away stone outline to the right */}
          <circle
            cx="774"
            cy="672"
            r="52"
            fill={accent}
            fillOpacity="0.06"
            stroke={accent}
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          {/* Soft rays rising from behind the open tomb */}
          <g stroke={accent} strokeOpacity="0.16" strokeWidth="1.4">
            <line x1="640" y1="540" x2="430" y2="210" />
            <line x1="640" y1="540" x2="560" y2="140" />
            <line x1="640" y1="540" x2="720" y2="140" />
            <line x1="640" y1="540" x2="850" y2="210" />
          </g>
          {/* Minimalist gold frame */}
          <rect
            x="34"
            y="28"
            width="1212"
            height="664"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.26"
            strokeWidth="1.3"
          />
        </svg>
      );
    }

    // 12. NEW — Easter Risen King Purple & Gold: antique gold frame + crown crest + corner palm fronds
    if (theme.motif === 'easter-crown') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Regal double gold hairline frame */}
          <rect
            x="30"
            y="26"
            width="1220"
            height="668"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.44"
            strokeWidth="1.8"
          />
          <rect
            x="42"
            y="38"
            width="1196"
            height="644"
            rx="6"
            fill="none"
            stroke={accent}
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          {/* Minimalist Royal Crown crest at top-center */}
          <g stroke={accent} strokeOpacity="0.62" fill={accent} fillOpacity="0.16" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M 608 82 L 614 54 L 628 68 L 640 46 L 652 68 L 666 54 L 672 82 Z" />
            <line x1="606" y1="90" x2="674" y2="90" strokeLinecap="round" />
          </g>
          {/* Top-left delicate palm frond */}
          <g stroke={accent} strokeOpacity="0.42" fill="none" strokeWidth="1.6" strokeLinecap="round">
            <path d="M 44 218 Q 92 122 214 42" />
            <path d="M 74 166 Q 112 150 144 156" />
            <path d="M 98 130 Q 140 116 176 124" />
            <path d="M 128 96 Q 170 84 206 94" />
            <path d="M 88 144 Q 76 108 82 78" />
            <path d="M 120 108 Q 112 72 122 48" />
          </g>
          {/* Bottom-right mirrored palm frond */}
          <g
            stroke={accent}
            strokeOpacity="0.42"
            fill="none"
            strokeWidth="1.6"
            strokeLinecap="round"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 44 218 Q 92 122 214 42" />
            <path d="M 74 166 Q 112 150 144 156" />
            <path d="M 98 130 Q 140 116 176 124" />
            <path d="M 128 96 Q 170 84 206 94" />
            <path d="M 88 144 Q 76 108 82 78" />
            <path d="M 120 108 Q 112 72 122 48" />
          </g>
        </svg>
      );
    }

    // 13. NEW — Pastel Easter Lilies: soft editorial border + opposite-corner Easter lily blossoms
    if (theme.motif === 'easter-lilies') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x="32"
            y="28"
            width="1216"
            height="664"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          {/* Top-left stylized Easter Lily sprig */}
          <g stroke={accent} strokeOpacity="0.46" fill={accent} fillOpacity="0.09" strokeWidth="1.6">
            <path d="M 46 226 Q 94 134 210 48" fill="none" strokeLinecap="round" />
            <path d="M 118 112 C 138 78, 178 72, 198 86 C 176 104, 152 118, 118 112 Z" />
            <path d="M 118 112 C 92 84, 96 48, 118 36 C 132 58, 134 86, 118 112 Z" />
            <path d="M 118 112 C 146 118, 174 140, 172 164 C 148 158, 126 138, 118 112 Z" />
            <ellipse cx="76" cy="170" rx="22" ry="7" transform="rotate(-48 76 170)" />
            <ellipse cx="164" cy="64" rx="18" ry="6" transform="rotate(-18 164 64)" />
            <circle cx="144" cy="96" r="3" fill="#C99B3B" stroke="none" fillOpacity="0.65" />
            <circle cx="154" cy="108" r="2.6" fill="#C99B3B" stroke="none" fillOpacity="0.65" />
          </g>
          {/* Bottom-right mirrored Easter Lily sprig */}
          <g
            stroke={accent}
            strokeOpacity="0.46"
            fill={accent}
            fillOpacity="0.09"
            strokeWidth="1.6"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M 46 226 Q 94 134 210 48" fill="none" strokeLinecap="round" />
            <path d="M 118 112 C 138 78, 178 72, 198 86 C 176 104, 152 118, 118 112 Z" />
            <path d="M 118 112 C 92 84, 96 48, 118 36 C 132 58, 134 86, 118 112 Z" />
            <path d="M 118 112 C 146 118, 174 140, 172 164 C 148 158, 126 138, 118 112 Z" />
            <ellipse cx="76" cy="170" rx="22" ry="7" transform="rotate(-48 76 170)" />
            <ellipse cx="164" cy="64" rx="18" ry="6" transform="rotate(-18 164 64)" />
            <circle cx="144" cy="96" r="3" fill="#C99B3B" stroke="none" fillOpacity="0.65" />
            <circle cx="154" cy="108" r="2.6" fill="#C99B3B" stroke="none" fillOpacity="0.65" />
          </g>
        </svg>
      );
    }

    // === UPGRADED EXISTING 11 MOTIFS (all strictly respecting center lyric safe-zone) ===

    if (theme.motif === 'water') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0 568 Q 320 526 640 568 T 1280 564 L 1280 720 L 0 720 Z"
            fill={accent}
            fillOpacity="0.06"
          />
          <path
            d="M0 568 Q 320 526 640 568 T 1280 564"
            fill="none"
            stroke={accent}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <path
            d="M0 618 Q 360 578 720 618 T 1280 612"
            fill="none"
            stroke={accent}
            strokeOpacity="0.16"
            strokeWidth="1.6"
          />
          <path
            d="M0 664 Q 280 634 580 664 T 1280 656"
            fill="none"
            stroke={accent}
            strokeOpacity="0.11"
            strokeWidth="1.5"
          />
          <circle
            cx="640"
            cy="-180"
            r="420"
            fill="none"
            stroke={accent}
            strokeOpacity="0.09"
            strokeWidth="1.4"
          />
        </svg>
      );
    }

    if (theme.motif === 'cross') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle cx="640" cy="275" r="240" fill={accent} fillOpacity="0.06" />
          <line
            x1="640"
            y1="78"
            x2="640"
            y2="642"
            stroke={accent}
            strokeOpacity="0.12"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <line
            x1="468"
            y1="258"
            x2="812"
            y2="258"
            stroke={accent}
            strokeOpacity="0.12"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <rect
            x="40"
            y="34"
            width="1200"
            height="652"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
        </svg>
      );
    }

    if (theme.motif === 'stars') {
      const stars = [
        [118, 96, 2.3],
        [245, 168, 1.5],
        [386, 76, 1.9],
        [892, 108, 2.5],
        [1054, 166, 1.7],
        [1172, 92, 2.1],
        [164, 548, 1.5],
        [1112, 560, 1.9],
        [996, 442, 1.3],
        [278, 430, 1.4],
        [108, 312, 1.2],
        [1168, 326, 1.4],
      ];
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path
            d="M 120 675 Q 640 595 1160 675"
            fill="none"
            stroke={accent}
            strokeOpacity="0.13"
            strokeWidth="1.4"
          />
          {stars.map(([cx, cy, r], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r={r * 3.2} fill={accent} fillOpacity="0.09" />
              <circle cx={cx} cy={cy} r={r} fill={accent} fillOpacity="0.46" />
            </g>
          ))}
        </svg>
      );
    }

    if (theme.motif === 'pastel-bloom') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle cx="96" cy="96" r="245" fill={accent} fillOpacity="0.08" />
          <circle cx="1184" cy="624" r="270" fill={accent} fillOpacity="0.09" />
          <circle
            cx="96"
            cy="96"
            r="192"
            fill="none"
            stroke={accent}
            strokeOpacity="0.16"
            strokeWidth="1.4"
          />
          <circle
            cx="1184"
            cy="624"
            r="222"
            fill="none"
            stroke={accent}
            strokeOpacity="0.16"
            strokeWidth="1.4"
          />
          <rect
            x="34"
            y="28"
            width="1212"
            height="664"
            rx="12"
            fill="none"
            stroke={accent}
            strokeOpacity="0.12"
            strokeWidth="1.1"
          />
        </svg>
      );
    }

    if (theme.motif === 'arch') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 76 682 L 76 300 Q 76 90 640 38 Q 1204 90 1204 300 L 1204 682 Z"
            fill="none"
            stroke={accent}
            strokeOpacity="0.32"
            strokeWidth="2.2"
          />
          <path
            d="M 96 664 L 96 308 Q 96 116 640 62 Q 1184 116 1184 308 L 1184 664 Z"
            fill="none"
            stroke={accent}
            strokeOpacity="0.17"
            strokeWidth="1.3"
          />
          <circle
            cx="640"
            cy="78"
            r="14"
            fill="none"
            stroke={accent}
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <circle cx="640" cy="78" r="4" fill={accent} fillOpacity="0.32" />
        </svg>
      );
    }

    if (theme.motif === 'sunbeams') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <polygon points="150,0 410,0 110,720 0,720" fill={accent} fillOpacity="0.065" />
          <polygon points="500,0 740,0 420,720 200,720" fill={accent} fillOpacity="0.05" />
          <polygon points="840,0 1080,0 790,720 570,720" fill={accent} fillOpacity="0.045" />
          <circle cx="640" cy="-100" r="340" fill={accent} fillOpacity="0.08" />
          <path
            d="M 160 0 Q 640 135 1120 0"
            fill="none"
            stroke={accent}
            strokeOpacity="0.13"
            strokeWidth="1.4"
          />
        </svg>
      );
    }

    if (theme.motif === 'botanical') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g stroke={accent} strokeOpacity="0.3" fill={accent} fillOpacity="0.14" strokeWidth="1.8">
            <path d="M -10 194 Q 95 140 202 32" fill="none" strokeLinecap="round" />
            <ellipse cx="52" cy="148" rx="22" ry="8.5" transform="rotate(-38 52 148)" />
            <ellipse cx="95" cy="156" rx="21" ry="8.5" transform="rotate(14 95 156)" />
            <ellipse cx="110" cy="100" rx="21" ry="8.5" transform="rotate(-48 110 100)" />
            <ellipse cx="152" cy="105" rx="20" ry="8" transform="rotate(8 152 105)" />
            <ellipse cx="164" cy="52" rx="18" ry="7.5" transform="rotate(-55 164 52)" />
          </g>
          <g
            stroke={accent}
            strokeOpacity="0.3"
            fill={accent}
            fillOpacity="0.14"
            strokeWidth="1.8"
            transform="translate(1280 720) rotate(180)"
          >
            <path d="M -10 194 Q 95 140 202 32" fill="none" strokeLinecap="round" />
            <ellipse cx="52" cy="148" rx="22" ry="8.5" transform="rotate(-38 52 148)" />
            <ellipse cx="95" cy="156" rx="21" ry="8.5" transform="rotate(14 95 156)" />
            <ellipse cx="110" cy="100" rx="21" ry="8.5" transform="rotate(-48 110 100)" />
            <ellipse cx="152" cy="105" rx="20" ry="8" transform="rotate(8 152 105)" />
            <ellipse cx="164" cy="52" rx="18" ry="7.5" transform="rotate(-55 164 52)" />
          </g>
          <rect
            x="34"
            y="28"
            width="1212"
            height="664"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.12"
            strokeWidth="1.1"
          />
        </svg>
      );
    }

    if (theme.motif === 'linen-frame') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x="36"
            y="30"
            width="1208"
            height="660"
            rx="10"
            fill="none"
            stroke={accent}
            strokeOpacity="0.38"
            strokeWidth="2"
          />
          <rect
            x="50"
            y="44"
            width="1180"
            height="632"
            rx="6"
            fill="none"
            stroke={accent}
            strokeOpacity="0.2"
            strokeWidth="1.2"
          />
          <rect x="44" y="38" width="10" height="10" transform="rotate(45 49 43)" fill={accent} fillOpacity="0.38" />
          <rect x="1226" y="38" width="10" height="10" transform="rotate(45 1231 43)" fill={accent} fillOpacity="0.38" />
          <rect x="44" y="672" width="10" height="10" transform="rotate(45 49 677)" fill={accent} fillOpacity="0.38" />
          <rect x="1226" y="672" width="10" height="10" transform="rotate(45 1231 677)" fill={accent} fillOpacity="0.38" />
        </svg>
      );
    }

    if (theme.motif === 'aurora') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`auroraR1-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0" />
              <stop offset="34%" stopColor="#C084FC" stopOpacity="0.24" />
              <stop offset="68%" stopColor="#67E8F9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`auroraR2-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F472B6" stopOpacity="0" />
              <stop offset="45%" stopColor="#A5B4FC" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 0 165 C 320 55, 620 250, 960 110 C 1100 54, 1210 85, 1280 112 L 1280 238 C 1020 202, 740 328, 380 228 C 200 182, 80 215, 0 240 Z"
            fill={`url(#auroraR1-${uid})`}
          />
          <path
            d="M 0 548 C 340 448, 760 618, 1280 472 L 1280 600 C 860 676, 420 568, 0 656 Z"
            fill={`url(#auroraR2-${uid})`}
          />
        </svg>
      );
    }

    if (theme.motif === 'horizon') {
      return (
        <svg
          className="stage-motif"
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="640" cy="665" r="370" fill={accent} fillOpacity="0.14" />
          <circle cx="640" cy="665" r="225" fill={accent} fillOpacity="0.13" />
          <path
            d="M 0 622 Q 340 572 640 602 T 1280 596 L 1280 720 L 0 720 Z"
            fill="#1A0E1F"
            fillOpacity="0.34"
          />
          <path
            d="M 0 622 Q 340 572 640 602 T 1280 596"
            fill="none"
            stroke={accent}
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
        </svg>
      );
    }

    // Default ('light'): soft sanctuary light arcs + minimal outer hairline frame
    return (
      <svg
        className="stage-motif"
        viewBox="0 0 1280 720"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <circle
          cx="640"
          cy="-155"
          r="510"
          fill="none"
          stroke={accent}
          strokeOpacity="0.15"
          strokeWidth="1.8"
        />
        <circle
          cx="640"
          cy="-155"
          r="675"
          fill="none"
          stroke={accent}
          strokeOpacity="0.09"
          strokeWidth="1.4"
        />
        <rect
          x="36"
          y="30"
          width="1208"
          height="660"
          rx="12"
          fill="none"
          stroke={accent}
          strokeOpacity="0.14"
          strokeWidth="1.2"
        />
      </svg>
    );
  };

  return (
    <>
      <div
        className={`stage-texture-overlay stage-texture-overlay--${theme.texture} ${
          theme.isDark ? 'stage-texture-overlay--dark' : 'stage-texture-overlay--light'
        }`}
        aria-hidden="true"
      />
      {renderArtwork()}
      {renderMotionLayer()}
    </>
  );
};
