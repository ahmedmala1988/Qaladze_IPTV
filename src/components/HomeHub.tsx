import { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  ListVideo,
  Monitor,
  Settings,
  Tv,
} from 'lucide-react';
import type { AppLanguage, AppView, Channel, MovieItem, SeriesItem } from '../types/iptv';
import { getDict, translateCategory } from '../i18n/translations';
import { ChannelAvatar } from './ChannelAvatar';
import { VodPosterCard } from './VodPosterCard';

interface HomeHubProps {
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: Set<string>;
  language: AppLanguage;
  isTvMode?: boolean;
  onToggleTvMode?: () => void;
  onNavigate: (view: AppView) => void;
  onSelectChannel: (channel: Channel) => void;
  onSelectMovie: (movie: MovieItem) => void;
  onSelectSeries: (series: SeriesItem) => void;
}

export function HomeHub({
  channels,
  movies,
  series,
  favoriteIds,
  language,
  isTvMode = false,
  onToggleTvMode,
  onNavigate,
  onSelectChannel,
  onSelectMovie,
  onSelectSeries,
}: HomeHubProps) {
  const movieStripRef = useRef<HTMLDivElement | null>(null);
  const seriesStripRef = useRef<HTMLDivElement | null>(null);
  const t = getDict(language);
  const isRtl = t.dir === 'rtl';

  const recentMovies: MovieItem[] = [];
  for (let i = 0; i < movies.length && recentMovies.length < 20; i++) {
    if (movies[i].recentlyAdded) recentMovies.push(movies[i]);
  }
  if (recentMovies.length === 0) {
    recentMovies.push(...movies.slice(0, 20));
  }

  const kurdishChannels: Channel[] = [];
  for (let i = 0; i < channels.length && kurdishChannels.length < 8; i++) {
    if (channels[i].language === 'کوردی') {
      kurdishChannels.push(channels[i]);
    }
  }

  const scrollStrip = (ref: React.RefObject<HTMLDivElement | null>, dir: 'prev' | 'next') => {
    const el = ref.current;
    if (!el) return;
    const step = dir === 'next' ? 420 : -420;
    el.scrollBy({ left: isRtl ? -step : step, behavior: 'smooth' });
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-1 sm:px-8 pt-1 sm:pt-5 pb-6 sm:pb-12 space-y-7 sm:space-y-10">
      {/* Center Smart TV 3-over-2 Vibrant Launcher Grid */}
      <section aria-label={t.nav.home} className={`flex flex-col items-center ${isTvMode ? 'gap-5 py-4 sm:py-6' : 'gap-2.5 sm:gap-5 py-1 sm:py-4'}`}>
        <div className={`grid grid-cols-3 w-full ${isTvMode ? 'gap-5 sm:gap-6 max-w-[920px]' : 'gap-2.5 sm:gap-5 max-w-[540px]'}`}>
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={() => onNavigate('live')}
            className={`tv-tile flex flex-col items-center justify-center text-white border border-white/25 shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-48 sm:h-60 rounded-3xl p-5 sm:p-7 gap-3 sm:gap-4'
                : 'aspect-square rounded-2xl p-2.5 sm:p-6 gap-1.5 sm:gap-3'
            }`}
            style={{
              background: 'linear-gradient(145deg, #ff7070 0%, #ef3b5f 55%, #cf2955 100%)',
            }}
          >
            <Tv className={`${isTvMode ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-8 h-8 sm:w-14 sm:h-14'} stroke-[1.75] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-xl sm:text-2xl' : 'text-xs sm:text-base'} font-bold leading-snug line-clamp-2`}>{t.home.liveTitle}</p>
              <p className={`${isTvMode ? 'text-sm block' : 'text-[11px] hidden sm:block'} text-white/85 font-mono-nums mt-0.5`}>
                {t.home.liveSub} · {channels.length}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('movies')}
            className={`tv-tile flex flex-col items-center justify-center text-white border border-white/25 shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-48 sm:h-60 rounded-3xl p-5 sm:p-7 gap-3 sm:gap-4'
                : 'aspect-square rounded-2xl p-2.5 sm:p-6 gap-1.5 sm:gap-3'
            }`}
            style={{
              background: 'linear-gradient(145deg, #7c6cf6 0%, #5b45e8 55%, #4132b8 100%)',
            }}
          >
            <Film className={`${isTvMode ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-8 h-8 sm:w-14 sm:h-14'} stroke-[1.75] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-xl sm:text-2xl' : 'text-xs sm:text-base'} font-bold leading-snug line-clamp-2`}>{t.home.moviesTitle}</p>
              <p className={`${isTvMode ? 'text-sm block' : 'text-[11px] hidden sm:block'} text-white/85 font-mono-nums mt-0.5`}>
                {t.home.moviesSub} · {movies.length}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('series')}
            className={`tv-tile flex flex-col items-center justify-center text-white border border-white/25 shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-48 sm:h-60 rounded-3xl p-5 sm:p-7 gap-3 sm:gap-4'
                : 'aspect-square rounded-2xl p-2.5 sm:p-6 gap-1.5 sm:gap-3'
            }`}
            style={{
              background: 'linear-gradient(145deg, #d946a8 0%, #b8298e 55%, #8b2075 100%)',
            }}
          >
            <Clapperboard className={`${isTvMode ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-8 h-8 sm:w-14 sm:h-14'} stroke-[1.75] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-xl sm:text-2xl' : 'text-xs sm:text-base'} font-bold leading-snug line-clamp-2`}>{t.home.seriesTitle}</p>
              <p className={`${isTvMode ? 'text-sm block' : 'text-[11px] hidden sm:block'} text-white/85 font-mono-nums mt-0.5`}>
                {t.home.seriesSub} · {series.length}
              </p>
            </div>
          </button>
        </div>

        <div className={`grid grid-cols-3 w-full ${isTvMode ? 'gap-5 sm:gap-6 max-w-[920px]' : 'gap-2.5 sm:gap-5 max-w-[540px]'}`}>
          <button
            type="button"
            onClick={() => onNavigate('playlists')}
            className={`tv-tile flex flex-col items-center justify-center text-white border border-white/25 shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-36 sm:h-44 rounded-3xl p-4 sm:p-6 gap-2.5'
                : 'h-24 sm:h-32 rounded-2xl p-2.5 sm:p-4 gap-1.5 sm:gap-2'
            }`}
            style={{
              background: 'linear-gradient(145deg, #ffae2b 0%, #ff7a14 55%, #e65100 100%)',
            }}
          >
            <ListVideo className={`${isTvMode ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-7 h-7 sm:w-10 sm:h-10'} stroke-[1.75] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-lg sm:text-xl' : 'text-[11px] sm:text-sm'} font-bold leading-tight truncate`}>{t.home.playlistTitle}</p>
              <p className={`${isTvMode ? 'text-xs sm:text-sm block' : 'text-[10px] hidden sm:block'} text-white/85 mt-0.5 truncate`}>{t.home.playlistSub}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`tv-tile flex flex-col items-center justify-center text-white border border-white/25 shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-36 sm:h-44 rounded-3xl p-4 sm:p-6 gap-2.5'
                : 'h-24 sm:h-32 rounded-2xl p-2.5 sm:p-4 gap-1.5 sm:gap-2'
            }`}
            style={{
              background: 'linear-gradient(145deg, #1ea7f5 0%, #0d62b8 55%, #0c2e6b 100%)',
            }}
          >
            <Settings className={`${isTvMode ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-7 h-7 sm:w-10 sm:h-10'} stroke-[1.75] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-lg sm:text-xl' : 'text-[11px] sm:text-sm'} font-bold leading-tight truncate`}>{t.home.settingsTitle}</p>
              <p className={`${isTvMode ? 'text-xs sm:text-sm block' : 'text-[10px] hidden sm:block'} text-white/85 mt-0.5 truncate`}>{t.home.settingsSub}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleTvMode}
            aria-pressed={isTvMode}
            className={`tv-tile flex flex-col items-center justify-center border shadow-2xl cursor-pointer ${
              isTvMode
                ? 'h-36 sm:h-44 rounded-3xl p-4 sm:p-6 gap-2.5 text-[#03091e] border-amber-200/80'
                : 'h-24 sm:h-32 rounded-2xl p-2.5 sm:p-4 gap-1.5 sm:gap-2 text-white border-white/25'
            }`}
            style={{
              background: isTvMode
                ? 'linear-gradient(145deg, #fde047 0%, #f59e0b 55%, #d97706 100%)'
                : 'linear-gradient(145deg, #14b8a6 0%, #0d9488 55%, #0f766e 100%)',
            }}
          >
            <Monitor className={`${isTvMode ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-7 h-7 sm:w-10 sm:h-10'} stroke-[1.85] shrink-0`} />
            <div className="text-center min-w-0 w-full">
              <p className={`${isTvMode ? 'text-lg sm:text-xl' : 'text-[11px] sm:text-sm'} font-bold leading-tight truncate`}>
                {isTvMode ? t.settings.tvModeOn : t.settings.tvModeOff}
              </p>
              <p className={`${isTvMode ? 'text-xs sm:text-sm block text-[#03091e]/80' : 'text-[10px] hidden sm:block text-white/85'} mt-0.5 truncate`}>
                TV Mode
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recently Added Movies Shelf */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-bold text-white">{t.home.recentMovies}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('movies')}
              className="text-xs font-medium text-sky-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer mx-1"
            >
              {t.home.viewAll}
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(movieStripRef, 'prev')}
              aria-label={t.home.prev}
              className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center cursor-pointer"
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(movieStripRef, 'next')}
              aria-label={t.home.next}
              className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center cursor-pointer"
            >
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div ref={movieStripRef} className="flex gap-3 sm:gap-5 overflow-x-auto no-scrollbar pb-3 pt-2 snap-x snap-mandatory scroll-px-2">
          {recentMovies.map((movie) => (
            <div
              key={movie.id}
              className={`${isTvMode ? 'w-[205px] sm:w-[240px]' : 'w-[138px] sm:w-[190px] lg:w-[205px]'} shrink-0 snap-start`}
            >
              <VodPosterCard
                title={movie.title}
                subtitle={movie.subtitle}
                year={movie.year}
                genre={movie.genre}
                rating={movie.rating}
                quality={movie.quality}
                posterGradient={movie.posterGradient}
                posterAccent={movie.posterAccent}
                posterMotif={movie.posterMotif}
                posterImage={movie.posterImage}
                isFavorite={favoriteIds.has(movie.id)}
                onClick={() => onSelectMovie(movie)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Series Shelf */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base sm:text-xl font-bold text-white">{t.home.featuredSeries}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('series')}
              className="text-xs font-medium text-sky-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer mx-1"
            >
              {t.home.viewAll}
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(seriesStripRef, 'prev')}
              aria-label={t.home.prev}
              className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center cursor-pointer"
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(seriesStripRef, 'next')}
              aria-label={t.home.next}
              className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center cursor-pointer"
            >
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div ref={seriesStripRef} className="flex gap-3 sm:gap-5 overflow-x-auto no-scrollbar pb-3 pt-2 snap-x snap-mandatory scroll-px-2">
          {series.map((show) => (
            <div
              key={show.id}
              className={`${isTvMode ? 'w-[205px] sm:w-[240px]' : 'w-[138px] sm:w-[190px] lg:w-[205px]'} shrink-0 snap-start`}
            >
              <VodPosterCard
                title={show.title}
                subtitle={show.subtitle}
                year={show.year}
                genre={show.genre}
                rating={show.rating}
                quality={show.quality}
                badgeText={`${show.seasons.length} ${t.home.seasonsSuffix}`}
                posterGradient={show.posterGradient}
                posterAccent={show.posterAccent}
                posterMotif={show.posterMotif}
                posterImage={show.posterImage}
                isFavorite={favoriteIds.has(show.id)}
                onClick={() => onSelectSeries(show)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Fast Access Kurdish Live Channels Row */}
      {kurdishChannels.length > 0 && (
        <section className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-xl font-bold text-white">{t.home.quickKurdish}</h2>
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="text-xs font-medium text-sky-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.home.allChannels}
            </button>
          </div>

          <div className={isTvMode ? 'grid grid-cols-2 sm:grid-cols-4 gap-4' : 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3'}>
            {kurdishChannels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`tv-glass tv-poster flex flex-col items-center text-center hover:bg-white/10 cursor-pointer ${
                  isTvMode ? 'rounded-2xl p-4 sm:p-5 gap-3' : 'rounded-xl p-2.5 sm:p-3 gap-2'
                }`}
              >
                <ChannelAvatar name={ch.name} logo={ch.logo} size={isTvMode ? 'lg' : 'md'} />
                <div className="min-w-0 w-full">
                  <p className={`${isTvMode ? 'text-base' : 'text-xs'} font-semibold text-white truncate`}>{ch.name}</p>
                  <p className={`${isTvMode ? 'text-xs' : 'text-[11px]'} text-sky-200/80 truncate mt-0.5`}>
                    {translateCategory(ch.group, language)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
