import React, { useId } from 'react';
import { SiteFontStyle, SvgTitleStyle } from '../types/spin';

export const FONT_FAMILY_MAP: Record<SiteFontStyle, string> = {
  default: "'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif",
  esports: "'Barlow Condensed', 'Montserrat', 'Hind Siliguri', sans-serif",
  royal: "'Cinzel', 'Montserrat', 'Hind Siliguri', serif",
  bangla: "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif",
  neon: "'Orbitron', 'Montserrat', 'Hind Siliguri', sans-serif",
};

const SVG_TITLE_FONT_MAP: Record<SiteFontStyle, string> = {
  default: "'Montserrat', 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
  esports: "'Barlow Condensed', 'Montserrat', 'Hind Siliguri', sans-serif",
  royal: "'Cinzel', 'Montserrat', 'Hind Siliguri', serif",
  bangla: "'Hind Siliguri', 'Montserrat', sans-serif",
  neon: "'Orbitron', 'Montserrat', 'Hind Siliguri', sans-serif",
};

interface SvgBrandTitleProps {
  text: string;
  fontStyle?: SiteFontStyle;
  svgTitleStyle?: SvgTitleStyle;
  className?: string;
  heightPx?: number;
}

export const SvgBrandTitle: React.FC<SvgBrandTitleProps> = ({
  text,
  fontStyle = 'default',
  svgTitleStyle = 'none',
  className = '',
  heightPx = 30,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const label = (text || 'Crazy_Top_Up (24)').trim();
  const fontFamily = SVG_TITLE_FONT_MAP[fontStyle] || SVG_TITLE_FONT_MAP.default;

  if (!svgTitleStyle || svgTitleStyle === 'none') {
    return (
      <span className={className} style={{ fontFamily }}>
        {label}
      </span>
    );
  }

  const estWidth = Math.max(150, Math.min(460, label.length * 16 + 24));
  const gradId = `svg-title-grad-${uid}`;
  const glowId = `svg-title-glow-${uid}`;

  const palette =
    svgTitleStyle === 'neon_svg'
      ? {
          stops: ['#e0f2fe', '#38bdf8', '#2563eb'],
          stroke: '#030712',
          glowColor: '#38bdf8',
        }
      : svgTitleStyle === 'fire_svg'
      ? {
          stops: ['#fef08a', '#fb923c', '#ef4444'],
          stroke: '#1a0608',
          glowColor: '#f97316',
        }
      : {
          stops: ['#fffbeb', '#fde047', '#d97706'],
          stroke: '#110a00',
          glowColor: '#f59e0b',
        };

  return (
    <svg
      viewBox={`0 0 ${estWidth} 38`}
      height={heightPx}
      role="img"
      aria-label={label}
      className={`inline-block w-auto max-w-[165px] sm:max-w-[270px] overflow-visible select-none ${className}`}
      style={{ height: `${heightPx}px` }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.stops[0]} />
          <stop offset="52%" stopColor={palette.stops[1]} />
          <stop offset="100%" stopColor={palette.stops[2]} />
        </linearGradient>
        <filter id={glowId} x="-10%" y="-20%" width="120%" height="140%">
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1.8"
            floodColor={palette.glowColor}
            floodOpacity="0.48"
          />
        </filter>
      </defs>
      <text
        x="4"
        y="28"
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        filter={`url(#${glowId})`}
        style={{
          fontFamily,
          fontSize: fontStyle === 'esports' ? '26px' : fontStyle === 'neon' ? '20px' : '22px',
          fontWeight: 900,
          letterSpacing: fontStyle === 'esports' ? '0.04em' : '0.01em',
        }}
      >
        {label}
      </text>
    </svg>
  );
};
