import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Film, Search, Tv, X } from 'lucide-react';
import type { AppLanguage, Channel, MovieItem, SeriesItem } from '../types/iptv';
import { getDict, translateCategory, translateChannelLang } from '../i18n/translations';
import { ChannelAvatar } from './ChannelAvatar';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  language?: AppLanguage;
  onSelectChannel: (ch: Channel) => void;
  onSelectMovie: (mov: MovieItem) => void;
  onSelectSeries: (ser: SeriesItem) => void;
}

const SUGGESTIONS = ['Rudaw', 'Channel 8', 'NRT Sport', 'AVA', 'Kurdsat', 'Sintel', '4K', 'منداڵان', 'هەواڵ'];

export function GlobalSearchModal({
  isOpen,
  onClose,
  channels,
  movies,
  series,
  language = 'ckb',
  onSelectChannel,
  onSelectMovie,
  onSelectSeries,
}: GlobalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'live' | 'movies' | 'series'>('all');
  const t = getDict(language);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchText = (parts: (string | undefined)[]) =>
      !q || parts.some((p) => p && p.toLowerCase().includes(q));

    const matchedChannels =
      scope === 'all' || scope === 'live'
        ? channels
            .filter((c) =>
              matchText([c.name, c.group, c.language, c.country, String(c.number)])
            )
            .slice(0, scope === 'live' ? 24 : 8)
        : [];

    const matchedMovies =
      scope === 'all' || scope === 'movies'
        ? movies
            .filter((m) =>
              matchText([m.title, m.subtitle, m.genre, m.language, m.country, m.quality, m.year])
            )
            .slice(0, scope === 'movies' ? 24 : 6)
        : [];

    const matchedSeries =
      scope === 'all' || scope === 'series'
        ? series
            .filter((s) =>
              matchText([s.title, s.subtitle, s.genre, s.language, s.country, s.quality, s.year])
            )
            .slice(0, scope === 'series' ? 24 : 6)
        : [];

    return { matchedChannels, matchedMovies, matchedSeries };
  }, [query, scope, channels, movies, series]);

  if (!isOpen) return null;

  const totalFound =
    results.matchedChannels.length +
    results.matchedMovies.length +
    results.matchedSeries.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.searchModal.ariaLabel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#07163e]/95 border border-sky-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-5 h-5 text-sky-300 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchModal.placeholder}
            className="flex-1 bg-transparent text-base text-white placeholder:text-sky-200/45 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-sky-200/70 hover:text-white cursor-pointer"
            >
              {t.searchModal.clear}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.vod.close}
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scope tabs */}
        <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', t.searchModal.scopeAll],
                ['live', t.searchModal.scopeLive],
                ['movies', t.searchModal.scopeMovies],
                ['series', t.searchModal.scopeSeries],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setScope(key)}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  scope === key
                    ? 'bg-sky-400 text-[#03091e] font-bold'
                    : 'bg-white/5 text-sky-100 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SUGGESTIONS.slice(0, 4).map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[11px] text-sky-200 whitespace-nowrap cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {totalFound === 0 ? (
            <div className="py-12 text-center text-sky-200/70 text-sm">
              {t.searchModal.noResultsPrefix}
              {query}
              {t.searchModal.noResultsSuffix}
            </div>
          ) : (
            <>
              {results.matchedChannels.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Tv className="w-3.5 h-3.5" />
                    {t.searchModal.liveSection} ({results.matchedChannels.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.matchedChannels.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          onSelectChannel(ch);
                          onClose();
                        }}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.05] hover:bg-sky-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <ChannelAvatar name={ch.name} logo={ch.logo} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">{ch.name}</p>
                          <p className="text-[11px] text-sky-200/70 truncate">
                            {String(ch.number).padStart(3, '0')} · {translateCategory(ch.group, language)}
                            {ch.language ? ` · ${translateChannelLang(ch.language, language)}` : ''}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedMovies.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-300">
                    <Film className="w-3.5 h-3.5" />
                    {t.searchModal.moviesSection} ({results.matchedMovies.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.matchedMovies.map((mov) => (
                      <button
                        key={mov.id}
                        type="button"
                        onClick={() => {
                          onSelectMovie(mov);
                          onClose();
                        }}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-violet-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{mov.title}</p>
                          <p className="text-[11px] text-sky-200/70 truncate">
                            {mov.genre} · {mov.year} · {mov.duration}
                          </p>
                        </div>
                        <span className="font-mono-nums text-[10px] font-bold px-2 py-0.5 rounded bg-violet-500/30 text-violet-100 shrink-0">
                          {mov.quality}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedSeries.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-fuchsia-300">
                    <Clapperboard className="w-3.5 h-3.5" />
                    {t.searchModal.seriesSection} ({results.matchedSeries.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.matchedSeries.map((ser) => (
                      <button
                        key={ser.id}
                        type="button"
                        onClick={() => {
                          onSelectSeries(ser);
                          onClose();
                        }}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-fuchsia-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{ser.title}</p>
                          <p className="text-[11px] text-sky-200/70 truncate">
                            {ser.genre} · {ser.seasons.length} {t.home.seasonsSuffix}
                          </p>
                        </div>
                        <span className="font-mono-nums text-[10px] font-bold px-2 py-0.5 rounded bg-fuchsia-500/30 text-fuchsia-100 shrink-0">
                          {ser.quality}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
