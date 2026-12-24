import { useEffect, useMemo, useState } from 'react';
import { Clapperboard, Film, Play, Search, Star, X } from 'lucide-react';
import type { AppLanguage, MovieItem, SeriesEpisode, SeriesItem } from '../types/iptv';
import { getDict } from '../i18n/translations';
import { VodPosterCard } from './VodPosterCard';

interface MoviesViewProps {
  movies: MovieItem[];
  favoriteIds: Set<string>;
  language?: AppLanguage;
  onToggleFavoriteId: (id: string, label: string) => void;
  onPlayMovie: (movie: MovieItem) => void;
  selectedMovie: MovieItem | null;
  onSelectMovie: (movie: MovieItem | null) => void;
}

export function MoviesView({
  movies,
  favoriteIds,
  language = 'ckb',
  onToggleFavoriteId,
  onPlayMovie,
  selectedMovie,
  onSelectMovie,
}: MoviesViewProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('هەموو');
  const [qualityFilter, setQualityFilter] = useState('هەموو');
  const [visibleLimit, setVisibleLimit] = useState(50);
  const t = getDict(language);

  useEffect(() => {
    setVisibleLimit(50);
  }, [query, genre, qualityFilter]);

  const genres = useMemo(() => {
    const set = new Set<string>();
    movies.forEach((m) => set.add(m.genre));
    return ['هەموو', ...Array.from(set)];
  }, [movies]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movies.filter((m) => {
      if (genre !== 'هەموو' && m.genre !== genre) return false;
      if (qualityFilter !== 'هەموو' && m.quality !== qualityFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.subtitle && m.subtitle.toLowerCase().includes(q)) ||
        m.genre.toLowerCase().includes(q) ||
        m.year.includes(q)
      );
    });
  }, [movies, query, genre, qualityFilter]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white inline-flex items-center gap-2.5">
            <Film className="w-7 h-7 text-violet-400" />
            {t.vod.moviesTitle}
          </h1>
          <p className="text-sm text-sky-200/75 mt-1">
            {t.vod.moviesSubtitle} ·{' '}
            <span className="font-mono-nums text-white">{filtered.length}</span> {t.vod.moviesCountWord}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-sky-300/70 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.vod.searchMoviesPlaceholder}
              className="w-full sm:w-56 h-10 rounded-xl bg-[#040d28]/90 border border-white/15 ps-9 pe-3 text-sm text-white placeholder:text-sky-200/45 focus:outline-none focus:border-violet-400"
            />
          </div>

          <select
            value={qualityFilter}
            onChange={(e) => setQualityFilter(e.target.value)}
            aria-label={t.vod.allQualities}
            className="w-full sm:w-auto h-10 rounded-xl bg-[#040d28]/90 border border-white/15 px-3 text-xs font-medium text-white focus:outline-none focus:border-violet-400"
          >
            <option value="هەموو">{t.vod.allQualities}</option>
            <option value="4K">4K Ultra HD</option>
            <option value="FHD">Full HD (1080p)</option>
            <option value="HD">HD (720p)</option>
          </select>
        </div>
      </div>

      {/* Genre filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              genre === g
                ? 'bg-gradient-to-l from-violet-500 to-indigo-500 text-white font-bold shadow'
                : 'tv-glass text-sky-100 hover:bg-white/15'
            }`}
          >
            {g === 'هەموو' ? t.vod.allOption : g}
          </button>
        ))}
      </div>

      {/* Poster grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
        {filtered.slice(0, visibleLimit).map((movie) => (
          <VodPosterCard
            key={movie.id}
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
        ))}
      </div>
      {filtered.length > visibleLimit && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + 50)}
            className="h-10 px-6 rounded-xl tv-glass hover:bg-white/10 text-xs font-semibold text-violet-200 cursor-pointer font-mono-nums"
          >
            +{Math.min(50, filtered.length - visibleLimit)} ({visibleLimit}/{filtered.length})
          </button>
        </div>
      )}

      {/* Movie Detail Modal */}
      {selectedMovie && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
          onClick={() => onSelectMovie(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#06143a] border border-sky-400/30 shadow-2xl grid grid-cols-1 md:grid-cols-[240px_1fr]"
          >
            <div className="hidden md:block p-4 bg-black/30">
              <VodPosterCard
                title={selectedMovie.title}
                subtitle={selectedMovie.subtitle}
                year={selectedMovie.year}
                genre={selectedMovie.genre}
                rating={selectedMovie.rating}
                quality={selectedMovie.quality}
                posterGradient={selectedMovie.posterGradient}
                posterAccent={selectedMovie.posterAccent}
                posterMotif={selectedMovie.posterMotif}
                posterImage={selectedMovie.posterImage}
                onClick={() => onPlayMovie(selectedMovie)}
              />
            </div>

            <div className="p-4 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">{selectedMovie.title}</h2>
                    {selectedMovie.subtitle && (
                      <p className="text-sm text-sky-200 mt-0.5">{selectedMovie.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectMovie(null)}
                    aria-label={t.vod.close}
                    className="w-9 h-9 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/80">
                  <span className="font-mono-nums text-amber-300 font-bold inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                    {selectedMovie.rating}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">{selectedMovie.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedMovie.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedMovie.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums text-sky-300 font-bold">
                    {selectedMovie.quality}
                  </span>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">{selectedMovie.synopsis}</p>

                <div className="text-xs text-sky-200/75 space-y-1 pt-2 border-t border-white/10">
                  <p>
                    <span className="text-white font-semibold">{t.vod.director}</span>{' '}
                    {selectedMovie.director}
                  </p>
                  <p>
                    <span className="text-white font-semibold">{t.vod.countryLang}</span>{' '}
                    {selectedMovie.country} · {selectedMovie.language}
                  </p>
                  {selectedMovie.cast.length > 0 && (
                    <p>
                      <span className="text-white font-semibold">{t.vod.cast}</span>{' '}
                      {selectedMovie.cast.join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-3 sm:pt-4">
                <button
                  type="button"
                  onClick={() => onPlayMovie(selectedMovie)}
                  className="flex-1 sm:flex-initial h-11 px-5 sm:px-6 rounded-xl bg-gradient-to-l from-violet-500 to-indigo-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  {t.vod.watchNow}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleFavoriteId(selectedMovie.id, selectedMovie.title)
                  }
                  className={`flex-1 sm:flex-initial h-11 px-4 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                    favoriteIds.has(selectedMovie.id)
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                      : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      favoriteIds.has(selectedMovie.id) ? 'fill-amber-400' : ''
                    }`}
                  />
                  {favoriteIds.has(selectedMovie.id) ? t.vod.inFavorites : t.vod.addToFavorites}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface SeriesViewProps {
  seriesList: SeriesItem[];
  favoriteIds: Set<string>;
  language?: AppLanguage;
  onToggleFavoriteId: (id: string, label: string) => void;
  onPlayEpisode: (show: SeriesItem, seasonNumber: number, episode: SeriesEpisode) => void;
  selectedSeries: SeriesItem | null;
  onSelectSeries: (show: SeriesItem | null) => void;
}

export function SeriesView({
  seriesList,
  favoriteIds,
  language = 'ckb',
  onToggleFavoriteId,
  onPlayEpisode,
  selectedSeries,
  onSelectSeries,
}: SeriesViewProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('هەموو');
  const [activeSeasonNum, setActiveSeasonNum] = useState<number>(1);
  const t = getDict(language);

  const genres = useMemo(() => {
    const set = new Set<string>();
    seriesList.forEach((s) => set.add(s.genre));
    return ['هەموو', ...Array.from(set)];
  }, [seriesList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return seriesList.filter((s) => {
      if (genre !== 'هەموو' && s.genre !== genre) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        (s.subtitle && s.subtitle.toLowerCase().includes(q)) ||
        s.genre.toLowerCase().includes(q)
      );
    });
  }, [seriesList, query, genre]);

  const activeSeason = selectedSeries
    ? selectedSeries.seasons.find((sn) => sn.number === activeSeasonNum) ||
      selectedSeries.seasons[0]
    : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white inline-flex items-center gap-2.5">
            <Clapperboard className="w-7 h-7 text-fuchsia-400" />
            {t.vod.seriesTitle}
          </h1>
          <p className="text-sm text-sky-200/75 mt-1">
            {t.vod.seriesSubtitle} ·{' '}
            <span className="font-mono-nums text-white">{filtered.length}</span> {t.vod.seriesCountWord}
          </p>
        </div>

        <div className="relative w-full lg:w-auto">
          <Search className="w-4 h-4 text-sky-300/70 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.vod.searchSeriesPlaceholder}
            className="w-full sm:w-64 h-10 rounded-xl bg-[#040d28]/90 border border-white/15 ps-9 pe-3 text-sm text-white placeholder:text-sky-200/45 focus:outline-none focus:border-fuchsia-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              genre === g
                ? 'bg-gradient-to-l from-fuchsia-500 to-pink-600 text-white font-bold shadow'
                : 'tv-glass text-sky-100 hover:bg-white/15'
            }`}
          >
            {g === 'هەموو' ? t.vod.allOption : g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
        {filtered.map((show) => (
          <VodPosterCard
            key={show.id}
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
            onClick={() => {
              setActiveSeasonNum(show.seasons[0]?.number || 1);
              onSelectSeries(show);
            }}
          />
        ))}
      </div>

      {/* Series Detail & Season/Episode Picker Modal */}
      {selectedSeries && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
          onClick={() => onSelectSeries(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90dvh] rounded-2xl overflow-hidden bg-[#06143a] border border-fuchsia-400/30 shadow-2xl flex flex-col"
          >
            <div className="p-4 sm:p-6 border-b border-white/10 flex items-start justify-between gap-3 sm:gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/80">
                  <span className="font-mono-nums text-amber-300 font-bold inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                    {selectedSeries.rating}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">{selectedSeries.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSeries.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums text-fuchsia-300 font-bold">
                    {selectedSeries.quality}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">{selectedSeries.title}</h2>
                {selectedSeries.subtitle && (
                  <p className="text-sm text-sky-200">{selectedSeries.subtitle}</p>
                )}
                <p className="text-xs text-slate-200/90 max-w-xl leading-relaxed pt-1">
                  {selectedSeries.synopsis}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFavoriteId(selectedSeries.id, selectedSeries.title)}
                  aria-label={t.live.favorite}
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                    favoriteIds.has(selectedSeries.id)
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                      : 'bg-white/5 border-white/15 text-slate-200'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      favoriteIds.has(selectedSeries.id) ? 'fill-amber-400' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSeries(null)}
                  aria-label={t.vod.close}
                  className="w-9 h-9 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Season tabs */}
            <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
              {selectedSeries.seasons.map((sn) => (
                <button
                  key={sn.number}
                  type="button"
                  onClick={() => setActiveSeasonNum(sn.number)}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSeason?.number === sn.number
                      ? 'bg-fuchsia-500 text-white'
                      : 'bg-white/5 text-sky-100 hover:bg-white/15'
                  }`}
                >
                  {sn.title} ({sn.episodes.length})
                </button>
              ))}
            </div>

            {/* Episodes list */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-2.5">
              {activeSeason?.episodes.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onPlayEpisode(selectedSeries, activeSeason.number, ep)}
                  className="w-full p-3 sm:p-4 rounded-xl bg-white/[0.05] hover:bg-fuchsia-500/20 border border-white/10 flex items-center justify-between gap-3 sm:gap-4 text-right transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <span className="font-mono-nums text-xs sm:text-sm font-bold w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-fuchsia-500/25 text-fuchsia-200 flex items-center justify-center shrink-0">
                      {String(ep.number).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{ep.title}</p>
                      <p className="text-xs text-sky-200/75 line-clamp-1 mt-0.5">{ep.synopsis}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-sky-200/70 hidden sm:inline">
                      {ep.duration}
                    </span>
                    <span className="w-9 h-9 rounded-full bg-white text-[#07194b] flex items-center justify-center">
                      <Play className="w-4 h-4 fill-[#07194b]" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
