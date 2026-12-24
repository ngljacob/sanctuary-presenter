import React from 'react';
import { SermonElementIcon, SlideFontFamily } from '../types/presentation';

export const SLIDE_FONT_OPTIONS: Array<{
  id: SlideFontFamily;
  label: string;
  cssValue: string;
  feel: string;
}> = [
  {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    cssValue: "'Atkinson Hyperlegible', 'Source Sans 3', system-ui, sans-serif",
    feel: 'Maximum readability from the back row',
  },
  {
    id: 'source-sans',
    label: 'Source Sans 3',
    cssValue: "'Source Sans 3', system-ui, sans-serif",
    feel: 'Clean modern sans-serif',
  },
  {
    id: 'inter',
    label: 'Inter',
    cssValue: "'Inter', system-ui, sans-serif",
    feel: 'Crisp modern geometric sans',
  },
  {
    id: 'trebuchet',
    label: 'Trebuchet MS',
    cssValue: "'Trebuchet MS', 'Segoe UI', sans-serif",
    feel: 'Warm humanist worship sans',
  },
  {
    id: 'lora',
    label: 'Lora Serif',
    cssValue: "'Lora', Georgia, serif",
    feel: 'Warm editorial worship serif',
  },
  {
    id: 'georgia',
    label: 'Classic Georgia',
    cssValue: 'Georgia, "Times New Roman", serif',
    feel: 'Traditional scripture serif',
  },
  {
    id: 'palatino',
    label: 'Palatino',
    cssValue: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
    feel: 'Classic hymnal book serif',
  },
  {
    id: 'garamond',
    label: 'Garamond',
    cssValue: 'Garamond, "Times New Roman", serif',
    feel: 'Graceful cathedral serif',
  },
  {
    id: 'display',
    label: 'Bold Display',
    cssValue: '"Bahnschrift", "Franklin Gothic Medium", "Arial Black", sans-serif',
    feel: 'Strong modern stage display',
  },
  {
    id: 'script',
    label: 'Handwritten Script',
    cssValue: '"Segoe Script", "Lucida Handwriting", "Brush Script MT", cursive',
    feel: 'Expressive handwritten worship accent',
  },
];

export function resolveSlideFontCss(fontFamily?: SlideFontFamily): string | undefined {
  if (!fontFamily) return undefined;
  return SLIDE_FONT_OPTIONS.find((f) => f.id === fontFamily)?.cssValue;
}

export const SERMON_ELEMENT_ICONS: Array<{ id: SermonElementIcon; label: string }> = [
  { id: 'cross', label: 'Empty Cross' },
  { id: 'bible', label: 'Open Bible' },
  { id: 'dove', label: 'Dove of Peace' },
  { id: 'crown', label: 'Crown' },
  { id: 'heart', label: 'Grace Heart' },
  { id: 'sunburst', label: 'Light Rays' },
  { id: 'olive', label: 'Olive Branch' },
  { id: 'waves', label: 'Still Waters' },
];

export const SermonGraphicSvg: React.FC<{
  icon: SermonElementIcon;
  color: string;
  className?: string;
}> = ({ icon, color, className }) => {
  switch (icon) {
    case 'cross':
      return (
        <svg className={className} viewBox="0 0 80 100" fill="none" aria-hidden="true">
          <line x1="40" y1="8" x2="40" y2="92" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <line x1="16" y1="34" x2="64" y2="34" stroke={color} strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'bible':
      return (
        <svg className={className} viewBox="0 0 100 80" fill="none" aria-hidden="true">
          <path
            d="M50 22 C38 14, 20 14, 10 20 L10 64 C20 58, 38 58, 50 66 C62 58, 80 58, 90 64 L90 20 C80 14, 62 14, 50 22 Z"
            stroke={color}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <line x1="50" y1="22" x2="50" y2="66" stroke={color} strokeWidth="4" />
          <line x1="22" y1="34" x2="40" y2="34" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.65" />
          <line x1="22" y1="45" x2="38" y2="45" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.65" />
          <line x1="60" y1="34" x2="78" y2="34" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.65" />
          <line x1="62" y1="45" x2="78" y2="45" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );

    case 'dove':
      return (
        <svg className={className} viewBox="0 0 100 84" fill="none" aria-hidden="true">
          <path
            d="M18 58 C34 56, 46 46, 54 32 C60 22, 70 18, 80 22 C74 28, 72 34, 72 42 C72 56, 58 66, 38 66 C28 66, 20 63, 18 58 Z"
            stroke={color}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M48 38 C36 22, 24 14, 14 14 C18 28, 28 40, 42 46"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M80 22 L88 20" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'crown':
      return (
        <svg className={className} viewBox="0 0 100 76" fill="none" aria-hidden="true">
          <path
            d="M14 58 L20 22 L38 40 L50 14 L62 40 L80 22 L86 58 Z"
            stroke={color}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <line x1="14" y1="66" x2="86" y2="66" stroke={color} strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'heart':
      return (
        <svg className={className} viewBox="0 0 92 84" fill="none" aria-hidden="true">
          <path
            d="M46 74 C46 74, 12 52, 12 28 C12 16, 21 8, 32 8 C39 8, 44 12, 46 17 C48 12, 53 8, 60 8 C71 8, 80 16, 80 28 C80 52, 46 74, 46 74 Z"
            stroke={color}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'sunburst':
      return (
        <svg className={className} viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <circle cx="48" cy="48" r="15" stroke={color} strokeWidth="4.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="48"
              y1="10"
              x2="48"
              y2="24"
              stroke={color}
              strokeWidth="4.2"
              strokeLinecap="round"
              transform={`rotate(${deg} 48 48)`}
            />
          ))}
        </svg>
      );

    case 'olive':
      return (
        <svg className={className} viewBox="0 0 110 64" fill="none" aria-hidden="true">
          <path d="M12 48 Q55 36 98 16" stroke={color} strokeWidth="3.8" strokeLinecap="round" />
          <ellipse cx="34" cy="34" rx="11" ry="5" transform="rotate(-35 34 34)" stroke={color} strokeWidth="3" />
          <ellipse cx="52" cy="42" rx="11" ry="5" transform="rotate(20 52 42)" stroke={color} strokeWidth="3" />
          <ellipse cx="64" cy="24" rx="11" ry="5" transform="rotate(-40 64 24)" stroke={color} strokeWidth="3" />
          <ellipse cx="80" cy="30" rx="10" ry="4.5" transform="rotate(15 80 30)" stroke={color} strokeWidth="3" />
        </svg>
      );

    case 'waves':
      return (
        <svg className={className} viewBox="0 0 110 56" fill="none" aria-hidden="true">
          <path d="M8 20 Q24 8 40 20 T72 20 T102 20" stroke={color} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M8 38 Q24 26 40 38 T72 38 T102 38" stroke={color} strokeWidth="4.2" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
  }
};

export const SlideDividerElement: React.FC<{ color: string }> = ({ color }) => (
  <div className="stage-divider" aria-hidden="true">
    <span className="stage-divider-line" style={{ backgroundColor: color }} />
    <span className="stage-divider-diamond" style={{ backgroundColor: color }} />
    <span className="stage-divider-line" style={{ backgroundColor: color }} />
  </div>
);

export const SlideFrameBorderElement: React.FC<{ color: string }> = ({ color }) => (
  <svg
    className="stage-frame-border"
    viewBox="0 0 1280 720"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <rect
      x="34"
      y="28"
      width="1212"
      height="664"
      rx="10"
      fill="none"
      stroke={color}
      strokeOpacity="0.45"
      strokeWidth="2.4"
    />
    <rect
      x="48"
      y="42"
      width="1184"
      height="636"
      rx="6"
      fill="none"
      stroke={color}
      strokeOpacity="0.22"
      strokeWidth="1.2"
    />
  </svg>
);
