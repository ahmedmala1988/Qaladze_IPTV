import { useEffect, useState } from 'react';
import {
  Home,
  Play,
  RefreshCw,
  Search,
  Settings,
  Star,
  Tv,
} from 'lucide-react';
import type { AppLanguage, AppView } from '../types/iptv';
import { getDict } from '../i18n/translations';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SmartTvHeaderProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSearch: () => void;
  onRefresh: () => void;
  favoriteCount: number;
  clock24h: boolean;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
}

export function SmartTvHeader({
  view,
  onNavigate,
  onOpenSearch,
  onRefresh,
  favoriteCount,
  clock24h,
  language,
  onLanguageChange,
}: SmartTvHeaderProps) {
  const [now, setNow] = useState(() => new Date());
  const t = getDict(language);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const hours24 = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const formattedTime = clock24h
    ? `${String(hours24).padStart(2, '0')}:${minutes}`
    : `${hours12}:${minutes}`;

  const dateLocale = language === 'en' ? 'en-US' : language === 'ar' ? 'ar-IQ' : 'en-US';
  const dayName = now.toLocaleDateString(dateLocale, { weekday: 'short' });
  const dayMonth = now.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });

  const isHome = view === 'home';

  return (
    <header className="sticky top-0 z-40 w-full">
      <div
        className={`max-w-[1440px] mx-auto px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-4 transition-colors duration-200 ${
          isHome ? '' : 'tv-glass border-x-0 border-t-0 rounded-b-2xl'
        }`}
      >
        {/* Brand Logo Mark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 group whitespace-nowrap shrink-0 cursor-pointer"
          dir="ltr"
        >
          <img
            src="/pwa-192x192.png"
            alt="Qaladze_IPTV"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover shadow-lg shadow-blue-950/70 ring-1 ring-white/20 group-hover:scale-105 transition-transform"
          />
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white drop-shadow">
            Qaladze<span className="text-sky-300">_IPTV</span>
          </span>
        </button>

        {/* Contextual single-line nav when inside sub-pages */}
        {!isHome && (
          <nav
            aria-label={t.nav.home}
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-black/25 border border-white/10 text-xs font-medium"
          >
            {(
              [
                ['home', t.nav.home, Home],
                ['live', t.nav.live, Tv],
                ['movies', t.nav.movies, Play],
                ['series', t.nav.series, Play],
                ['favorites', t.nav.favorites, Star],
                ['playlists', t.nav.playlists, RefreshCw],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className={`px-3.5 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  view === key
                    ? 'bg-white text-[#07194b] font-semibold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}

        {/* Utility icons + Install + Language Switcher + Live Clock */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <PWAInstallButton language={language} compact />
          <LanguageSwitcher
            language={language}
            onChange={onLanguageChange}
            variant="header"
          />

          <button
            type="button"
            onClick={onOpenSearch}
            title={t.nav.search}
            aria-label={t.nav.search}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            title={t.nav.favorites}
            aria-label={t.nav.favorites}
            className={`relative w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              view === 'favorites'
                ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            <Star
              className={`w-4 h-4 ${
                favoriteCount > 0 ? 'fill-amber-400 text-amber-400' : ''
              }`}
            />
            {favoriteCount > 0 && (
              <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#07194b] text-[10px] font-mono-nums font-extrabold flex items-center justify-center shadow">
                {favoriteCount > 99 ? '99+' : favoriteCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            title={t.nav.refresh}
            aria-label={t.nav.refresh}
            className="hidden sm:flex w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title={t.nav.settings}
            aria-label={t.nav.settings}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              view === 'settings'
                ? 'bg-sky-400 text-[#03091e] border-sky-300'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Smart TV Clock & Date */}
          <div
            dir="ltr"
            className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-white/15 ml-1"
          >
            <div className="text-right leading-tight text-[11px] text-sky-100/80 font-medium">
              <div>{dayName}</div>
              <div>{dayMonth}</div>
            </div>
            <div className="flex items-baseline gap-1 font-display tabular-nums text-white">
              <span className="text-2xl font-bold tracking-tight">{formattedTime}</span>
              {!clock24h && <span className="text-xs font-semibold text-sky-200">{period}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Compact mobile nav bar on sub-pages */}
      {!isHome && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden flex items-center gap-2 px-4 py-2 overflow-x-auto no-scrollbar bg-[#051238]/95 backdrop-blur-md border-b border-white/10 text-xs font-medium shadow-md"
        >
          {(
            [
              ['home', t.nav.home],
              ['live', t.nav.live],
              ['movies', t.nav.movies],
              ['series', t.nav.series],
              ['favorites', t.nav.favorites],
              ['playlists', t.nav.playlists],
              ['settings', t.nav.settings],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                view === key ? 'bg-white text-[#07194b] font-semibold' : 'text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
