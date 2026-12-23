import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { AppLanguage } from '../types/iptv';
import { TRANSLATIONS } from '../i18n/translations';

export const LANGUAGE_ORDER: AppLanguage[] = ['ckb', 'ar', 'en'];

/** Crisp inline SVG flag icons so they display cleanly across Smart TV, Windows, Linux & mobile */
export function LanguageFlagIcon({
  language,
  className = 'w-5 h-3.5',
}: {
  language: AppLanguage;
  className?: string;
}) {
  if (language === 'ckb') {
    // Flag of Kurdistan (Red / White / Green with golden 21-ray sun)
    return (
      <svg
        viewBox="0 0 30 20"
        className={`${className} rounded-[3px] shrink-0 shadow-sm ring-1 ring-white/20`}
        aria-hidden="true"
      >
        <rect width="30" height="6.67" y="0" fill="#ED2024" />
        <rect width="30" height="6.67" y="6.67" fill="#FFFFFF" />
        <rect width="30" height="6.67" y="13.33" fill="#278E43" />
        <g transform="translate(15,10)">
          <circle r="3.1" fill="#FEBD11" />
          <circle r="4.6" fill="none" stroke="#FEBD11" strokeWidth="1.3" strokeDasharray="0.9 0.9" />
        </g>
      </svg>
    );
  }

  if (language === 'ar') {
    // Flag of Iraq / Arabic emblem (Red / White / Black with green center accent)
    return (
      <svg
        viewBox="0 0 30 20"
        className={`${className} rounded-[3px] shrink-0 shadow-sm ring-1 ring-white/20`}
        aria-hidden="true"
      >
        <rect width="30" height="6.67" y="0" fill="#CE1126" />
        <rect width="30" height="6.67" y="6.67" fill="#FFFFFF" />
        <rect width="30" height="6.67" y="13.33" fill="#111111" />
        <text
          x="15"
          y="12.3"
          textAnchor="middle"
          fontSize="5.6"
          fontWeight="800"
          fill="#007A3D"
          fontFamily="sans-serif"
        >
          ع
        </text>
      </svg>
    );
  }

  // English (UK Union Jack simplified clean vector)
  return (
    <svg
      viewBox="0 0 30 20"
      className={`${className} rounded-[3px] shrink-0 shadow-sm ring-1 ring-white/20`}
      aria-hidden="true"
    >
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="3.6" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="1.8" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="5.4" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.2" />
    </svg>
  );
}

interface LanguageSwitcherProps {
  language: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  variant?: 'header' | 'settings';
}

export function LanguageSwitcher({
  language,
  onChange,
  variant = 'header',
}: LanguageSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || variant !== 'header') return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, variant]);

  if (variant === 'settings') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {LANGUAGE_ORDER.map((lang) => {
          const dict = TRANSLATIONS[lang];
          const active = language === lang;
          return (
            <button
              key={lang}
              type="button"
              onClick={() => onChange(lang)}
              className={`rounded-2xl p-4 flex items-center justify-between gap-3 border transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-br from-blue-500/35 to-indigo-600/35 border-blue-300/70 shadow-lg shadow-blue-600/20'
                  : 'tv-glass border-white/10 hover:border-blue-400/35'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <LanguageFlagIcon language={lang} className="w-9 h-6" />
                <div className="min-w-0 text-start">
                  <p className="text-sm font-bold text-white truncate">{dict.nativeName}</p>
                  <p className="text-[11px] text-blue-200/65">{dict.languageName}</p>
                </div>
              </div>
              {active && (
                <span className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  const current = TRANSLATIONS[language];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={current.nav.selectLanguage}
        title={current.nav.selectLanguage}
        className="h-10 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
      >
        <LanguageFlagIcon language={language} className="w-5 h-3.5" />
        <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
          {current.shortLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-sky-200 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={current.nav.selectLanguage}
          className={`absolute top-12 z-50 w-48 rounded-2xl tv-glass-strong border border-blue-300/25 shadow-2xl shadow-black/50 p-1.5 space-y-1 ${
            current.dir === 'rtl' ? 'left-0' : 'right-0'
          }`}
        >
          {LANGUAGE_ORDER.map((lang) => {
            const dict = TRANSLATIONS[lang];
            const active = language === lang;
            return (
              <button
                key={lang}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(lang);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600/80 text-white'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <LanguageFlagIcon language={lang} className="w-6 h-4" />
                  <span>{dict.nativeName}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-sky-200 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
