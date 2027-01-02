import { useEffect, useState } from 'react';
import {
  Clapperboard,
  Film,
  Home,
  ListVideo,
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
  isTvMode?: boolean;
  onToggleTvMode?: () => void;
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
  isTvMode = false,
  onToggleTvMode,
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
  let dayName = '';
  let dayMonth = '';
  try {
    dayName = now.toLocaleDateString(dateLocale, { weekday: 'short' });
    dayMonth = now.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
  } catch {
    dayName = now.toDateString().slice(0, 3);
    dayMonth = `${now.getDate()}/${now.getMonth() + 1}`;
  }

  const isHome = view === 'home';

  return (
    <header className="sticky top-0 z-40 w-full pt-[env(safe-area-inset-top)]">
      <div
        className={`max-w-[1440px] mx-auto px-3 sm:px-8 h-14 sm:h-20 flex items-center justify-between gap-2 sm:gap-4 transition-colors duration-200 ${
          isHome
            ? 'bg-[#03091e]/60 backdrop-blur-md sm:bg-transparent sm:backdrop-blur-none'
            : 'tv-glass border-x-0 border-t-0 rounded-b-2xl'
        }`}
      >
        {/* Brand Logo Mark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 sm:gap-2.5 group whitespace-nowrap shrink-0 cursor-pointer min-w-0"
          dir="ltr"
        >
          <img
            src="/pwa-192x192.png"
            alt="Qaladze_IPTV"
            className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl object-cover shadow-lg shadow-blue-950/70 ring-1 ring-white/20 group-hover:scale-105 transition-transform shrink-0"
          />
          <span className="font-display text-base sm:text-2xl font-extrabold tracking-tight text-white drop-shadow">
            Qaladze<span className="text-sky-300">_IPTV</span>
          </span>
        </button>

        {/* Contextual single-line nav on desktop sub-pages */}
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
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <div className="hidden min-[380px]:block">
            <PWAInstallButton language={language} compact />
          </div>
          <LanguageSwitcher
            language={language}
            onChange={onLanguageChange}
            variant="header"
          />

          {!isHome && onToggleTvMode && (
            <button
              type="button"
              onClick={onToggleTvMode}
              title={isTvMode ? t.settings.tvModeOn : t.settings.tvModeOff}
              aria-label={isTvMode ? t.settings.tvModeOn : t.settings.tvModeOff}
              aria-pressed={isTvMode}
              className={`h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isTvMode
                  ? 'bg-amber-400 text-[#03091e] border-amber-300 shadow-lg shadow-amber-500/25'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              <Tv className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{isTvMode ? t.settings.tvModeOn : t.settings.tvModeOff}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSearch}
            title={t.nav.search}
            aria-label={t.nav.search}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            title={t.nav.favorites}
            aria-label={t.nav.favorites}
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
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
              <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-400 text-[#07194b] text-[9px] font-mono-nums font-extrabold flex items-center justify-center shadow">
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
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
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
    </header>
  );
}

interface MobileBottomNavProps {
  view: AppView;
  language: AppLanguage;
  onNavigate: (view: AppView) => void;
}

export function MobileBottomNav({ view, language, onNavigate }: MobileBottomNavProps) {
  const t = getDict(language);

  const items: { id: AppView; label: string; Icon: typeof Home }[] = [
    { id: 'home', label: t.nav.home, Icon: Home },
    { id: 'live', label: t.nav.live, Icon: Tv },
    { id: 'movies', label: t.nav.movies, Icon: Film },
    { id: 'series', label: t.nav.series, Icon: Clapperboard },
    { id: 'playlists', label: t.nav.playlists, Icon: ListVideo },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#040f2e]/95 backdrop-blur-xl border-t border-white/12 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(0,0,0,0.45)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {items.map(({ id, label, Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1 transition-colors cursor-pointer ${
                active
                  ? 'text-sky-300 bg-sky-500/15'
                  : 'text-slate-300/80 hover:text-white active:bg-white/5'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className={`text-[10px] leading-none truncate max-w-[66px] ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
