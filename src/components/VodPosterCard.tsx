import { useState } from 'react';
import { Play, Star } from 'lucide-react';
import type { PosterMotif } from '../types/iptv';

interface VodPosterCardProps {
  title: string;
  subtitle?: string;
  year: string;
  genre: string;
  rating: string;
  quality: string;
  posterGradient: string;
  posterAccent: string;
  posterMotif: PosterMotif;
  posterImage?: string;
  badgeText?: string;
  isFavorite?: boolean;
  onClick: () => void;
}

function MotifArtwork({ motif, accent }: { motif: PosterMotif; accent: string }) {
  switch (motif) {
    case 'rift':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-75">
          <defs>
            <radialGradient id="riftGlow" cx="50%" cy="42%" r="48%">
              <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.95" />
              <stop offset="35%" stopColor={accent} stopOpacity="0.7" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="100" cy="118" rx="72" ry="96" fill="url(#riftGlow)" />
          <path d="M0,0 L72,96 L52,280 L0,280 Z" fill="rgba(0,0,0,0.48)" />
          <path d="M200,0 L128,96 L148,280 L200,280 Z" fill="rgba(0,0,0,0.48)" />
          <line x1="100" y1="22" x2="100" y2="210" stroke="#fef3c7" strokeWidth="1.5" opacity="0.45" />
          <circle cx="100" cy="118" r="24" fill="none" stroke="#ffedd5" strokeWidth="1.5" opacity="0.65" />
        </svg>
      );
    case 'blade':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-70">
          <circle cx="135" cy="78" r="64" fill={accent} fillOpacity="0.22" />
          <circle cx="135" cy="78" r="46" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1.5" />
          <path d="M128,18 L134,195 L122,205 L116,195 Z" fill="rgba(226,232,240,0.42)" />
          <path d="M100,152 L152,152" stroke="rgba(226,232,240,0.6)" strokeWidth="4" strokeLinecap="round" />
          <path d="M0,210 Q80,175 200,235 L200,280 L0,280 Z" fill="rgba(2,6,23,0.58)" />
        </svg>
      );
    case 'noir':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-65">
          <rect x="24" y="24" width="152" height="232" fill="none" stroke={accent} strokeOpacity="0.25" />
          <line x1="0" y1="45" x2="200" y2="175" stroke={accent} strokeWidth="2" strokeOpacity="0.35" />
          <line x1="0" y1="90" x2="200" y2="220" stroke="#e2e8f0" strokeWidth="1" strokeOpacity="0.22" />
          <circle cx="96" cy="112" r="52" fill={accent} fillOpacity="0.16" />
          <circle cx="96" cy="112" r="32" fill="none" stroke="#e2e8f0" strokeOpacity="0.35" strokeWidth="1.5" />
        </svg>
      );
    case 'cyber':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-75">
          <circle cx="100" cy="100" r="68" fill={accent} fillOpacity="0.24" />
          <path d="M18,240 L70,135 L100,180 L132,120 L185,240" fill="none" stroke={accent} strokeWidth="2" opacity="0.65" />
          <line x1="0" y1="165" x2="200" y2="165" stroke="#c4b5fd" strokeWidth="1" opacity="0.3" />
          <line x1="0" y1="190" x2="200" y2="190" stroke="#c4b5fd" strokeWidth="1" opacity="0.25" />
          <line x1="0" y1="215" x2="200" y2="215" stroke="#c4b5fd" strokeWidth="1" opacity="0.2" />
        </svg>
      );
    case 'ocean':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-80">
          <circle cx="105" cy="84" r="52" fill={accent} fillOpacity="0.28" />
          <path d="M0,155 Q50,120 100,155 T200,155 L200,280 L0,280 Z" fill="rgba(8,47,73,0.65)" />
          <path d="M0,182 Q60,150 120,185 T200,175" fill="none" stroke={accent} strokeWidth="2" opacity="0.6" />
          <path d="M0,208 Q50,185 100,210 T200,202" fill="none" stroke="#bae6fd" strokeWidth="1.2" opacity="0.45" />
        </svg>
      );
    case 'cosmos':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-80">
          <circle cx="100" cy="108" r="50" fill={accent} fillOpacity="0.32" />
          <ellipse
            cx="100"
            cy="108"
            rx="84"
            ry="20"
            fill="none"
            stroke="#fdf2f8"
            strokeWidth="2"
            strokeOpacity="0.55"
            transform="rotate(-18 100 108)"
          />
          <circle cx="38" cy="48" r="2" fill="#fff" opacity="0.7" />
          <circle cx="164" cy="62" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="152" cy="168" r="2" fill="#fff" opacity="0.6" />
          <circle cx="42" cy="184" r="1.5" fill="#fff" opacity="0.6" />
        </svg>
      );
    case 'forest':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-75">
          <circle cx="100" cy="96" r="58" fill={accent} fillOpacity="0.22" />
          <polygon points="52,220 82,110 112,220" fill="rgba(5,46,22,0.75)" />
          <polygon points="94,225 130,90 166,225" fill="rgba(2,44,34,0.8)" />
          <polygon points="14,230 48,132 82,230" fill="rgba(20,83,45,0.68)" />
        </svg>
      );
    case 'ember':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-80">
          <circle cx="100" cy="128" r="68" fill={accent} fillOpacity="0.32" />
          <path d="M100,45 C140,105 148,150 100,192 C52,150 60,105 100,45 Z" fill="rgba(255,237,213,0.22)" />
          <path d="M100,82 C122,118 126,144 100,170 C74,144 78,118 100,82 Z" fill="rgba(254,215,170,0.34)" />
        </svg>
      );
    case 'gold':
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-75">
          <circle cx="100" cy="96" r="64" fill={accent} fillOpacity="0.34" />
          <circle cx="100" cy="96" r="42" fill="none" stroke="#fef3c7" strokeWidth="1.5" opacity="0.55" />
          <path d="M0,195 Q100,130 200,195 L200,280 L0,280 Z" fill="rgba(28,25,23,0.62)" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 200 280" className="w-full h-full opacity-75">
          <polygon points="100,34 166,158 34,158" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6" />
          <polygon points="100,66 146,148 54,148" fill={accent} fillOpacity="0.18" />
          <line x1="18" y1="128" x2="182" y2="86" stroke="#e0f2fe" strokeWidth="1.5" opacity="0.45" />
        </svg>
      );
  }
}

export function VodPosterCard({
  title,
  subtitle,
  year,
  genre,
  rating,
  quality,
  posterGradient,
  posterAccent,
  posterMotif,
  posterImage,
  badgeText,
  isFavorite,
  onClick,
}: VodPosterCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className="tv-poster group relative aspect-[2/3] w-full rounded-xl overflow-hidden text-right border border-white/15 bg-slate-950 focus:outline-none cursor-pointer shrink-0"
    >
      {/* Background gradient & artistic SVG motif */}
      <div className={`absolute inset-0 bg-gradient-to-br ${posterGradient}`} />
      {posterImage && !imgFailed ? (
        <img
          src={posterImage}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0">
          <MotifArtwork motif={posterMotif} accent={posterAccent} />
        </div>
      )}

      {/* Subtle cinema sheen */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black/35 via-transparent to-white/12 pointer-events-none" />

      {/* Top row: Quality & optional favorite */}
      <div className="relative z-10 flex items-center justify-between p-2.5 sm:p-3">
        <span className="font-mono-nums text-[10px] font-bold px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-sky-200 border border-white/15">
          {badgeText || quality}
        </span>
        {isFavorite && (
          <Star className="w-4 h-4 fill-amber-400 text-amber-400 drop-shadow" />
        )}
      </div>

      {/* Hover play button */}
      <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 bg-black/30">
        <div className="w-12 h-12 rounded-full bg-white/95 text-slate-950 flex items-center justify-center shadow-2xl">
          <Play className="w-5 h-5 fill-slate-950 -mr-0.5" />
        </div>
      </div>

      {/* Bottom measured contrast scrim & poster title */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-2.5 sm:p-3.5 pt-12 sm:pt-16 bg-gradient-to-t from-black/95 via-black/75 to-transparent">
        <p className="font-display text-sm sm:text-base font-extrabold text-white leading-tight line-clamp-2 drop-shadow">
          {title}
        </p>
        {subtitle && (
          <p className="text-[10px] sm:text-[11px] text-slate-200/90 mt-0.5 truncate">{subtitle}</p>
        )}
        <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] text-slate-300 mt-1 sm:mt-1.5 font-medium">
          <span className="inline-flex items-center gap-1 text-amber-300 font-mono-nums shrink-0">
            <Star className="w-3 h-3 fill-amber-300" />
            {rating}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-nums shrink-0">{year}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{genre}</span>
        </div>
      </div>
    </button>
  );
}
