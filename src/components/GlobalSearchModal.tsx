import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Film, History, Search, Sparkles, Tv, X } from 'lucide-react';
import type { AppLanguage, Channel, MovieItem, SeriesItem } from '../types/iptv';
import { getDict, translateCategory, translateChannelLang } from '../i18n/translations';
import {
  findHighlightRanges,
  scoreChannelMatch,
  scoreTextMatch,
  type SearchFieldFilter,
} from '../utils/channelSearch';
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
const GLOBAL_HISTORY_KEY = 'qaladze_iptv_global_search_history_v1';

function HighlightText({ text, query }: { text: string; query: string }) {
  const ranges = useMemo(() => findHighlightRanges(text, query), [text, query]);
  if (ranges.length === 0) return <>{text}</>;
  const parts: { text: string; highlight: boolean }[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push({ text: text.slice(cursor, start), highlight: false });
    parts.push({ text: text.slice(start, end), highlight: true });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), highlight: false });
  return (
    <>
      {parts.map((part, idx) =>
        part.highlight ? (
          <mark key={idx} className="bg-sky-400/35 text-white rounded px-0.5 font-semibold">
            {part.text}
          </mark>
        ) : (
          <Fragment key={idx}>{part.text}</Fragment>
        )
      )}
    </>
  );
}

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
  const [channelField, setChannelField] = useState<SearchFieldFilter>('all');
  const [onlyFhd, setOnlyFhd] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GLOBAL_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return SUGGESTIONS.slice(0, 5);
  });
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

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(GLOBAL_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const deferredQuery = useDeferredValue(query);

  const results = useMemo(() => {
    if (!isOpen) {
      return { matchedChannels: [], matchedMovies: [], matchedSeries: [] };
    }

    const q = deferredQuery.trim();
    const channelLimit = scope === 'live' ? 30 : 10;
    const movieLimit = scope === 'movies' ? 24 : 6;
    const seriesLimit = scope === 'series' ? 24 : 6;

    let matchedChannels: Channel[] = [];
    if (scope === 'all' || scope === 'live') {
      if (!q) {
        for (let i = 0; i < channels.length && matchedChannels.length < channelLimit; i++) {
          const ch = channels[i];
          if (!onlyFhd || ch.isFullQualityHint) {
            matchedChannels.push(ch);
          }
        }
      } else {
        matchedChannels = channels
          .filter((c) => !onlyFhd || c.isFullQualityHint)
          .map((c) => ({
            item: c,
            match: scoreChannelMatch(c, q, { field: channelField, uiLanguage: language }),
          }))
          .filter(
            (entry): entry is { item: Channel; match: NonNullable<typeof entry.match> } =>
              Boolean(entry.match)
          )
          .sort((a, b) => b.match.score - a.match.score || a.item.number - b.item.number)
          .slice(0, channelLimit)
          .map((entry) => entry.item);
      }
    }

    let matchedMovies: MovieItem[] = [];
    if (scope === 'all' || scope === 'movies') {
      if (!q) {
        for (let i = 0; i < movies.length && matchedMovies.length < movieLimit; i++) {
          const mov = movies[i];
          if (!onlyFhd || /4k|fhd|1080/i.test(mov.quality)) {
            matchedMovies.push(mov);
          }
        }
      } else {
        matchedMovies = movies
          .filter((m) => !onlyFhd || /4k|fhd|1080/i.test(m.quality))
          .map((m) => ({
            item: m,
            score: scoreTextMatch(
              [m.title, m.subtitle, m.genre, m.language, m.country, m.quality, m.year],
              q
            ),
          }))
          .filter((entry): entry is { item: MovieItem; score: number } => entry.score !== null)
          .sort((a, b) => b.score - a.score)
          .slice(0, movieLimit)
          .map((entry) => entry.item);
      }
    }

    let matchedSeries: SeriesItem[] = [];
    if (scope === 'all' || scope === 'series') {
      if (!q) {
        for (let i = 0; i < series.length && matchedSeries.length < seriesLimit; i++) {
          const ser = series[i];
          if (!onlyFhd || /4k|fhd|1080/i.test(ser.quality)) {
            matchedSeries.push(ser);
          }
        }
      } else {
        matchedSeries = series
          .filter((s) => !onlyFhd || /4k|fhd|1080/i.test(s.quality))
          .map((s) => ({
            item: s,
            score: scoreTextMatch(
              [s.title, s.subtitle, s.genre, s.language, s.country, s.quality, s.year],
              q
            ),
          }))
          .filter((entry): entry is { item: SeriesItem; score: number } => entry.score !== null)
          .sort((a, b) => b.score - a.score)
          .slice(0, seriesLimit)
          .map((entry) => entry.item);
      }
    }

    return { matchedChannels, matchedMovies, matchedSeries };
  }, [isOpen, deferredQuery, scope, channelField, onlyFhd, channels, movies, series, language]);

  if (!isOpen) return null;

  const totalFound =
    results.matchedChannels.length +
    results.matchedMovies.length +
    results.matchedSeries.length;

  const handleEnterQuickSelect = () => {
    recordSearch(query);
    if (results.matchedChannels.length > 0) {
      onSelectChannel(results.matchedChannels[0]);
      onClose();
    } else if (results.matchedMovies.length > 0) {
      onSelectMovie(results.matchedMovies[0]);
      onClose();
    } else if (results.matchedSeries.length > 0) {
      onSelectSeries(results.matchedSeries[0]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4 pt-6 sm:pt-20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.searchModal.ariaLabel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#07163e]/95 border border-sky-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[86dvh]"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-5 h-5 text-sky-300 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && totalFound > 0) {
                e.preventDefault();
                handleEnterQuickSelect();
              }
            }}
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

        {/* Scope tabs & Advanced Filters */}
        <div className="px-4 py-2.5 border-b border-white/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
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

            <button
              type="button"
              onClick={() => setOnlyFhd((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                onlyFhd
                  ? 'bg-amber-400 text-[#03091e]'
                  : 'bg-white/5 text-amber-200 hover:bg-white/15 border border-white/10'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              FHD / 4K
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {(scope === 'all' || scope === 'live') && (
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['all', t.live.searchFieldAll],
                    ['name', t.live.searchFieldName],
                    ['number', t.live.searchFieldNumber],
                    ['category', t.live.searchFieldCategory],
                    ['origin', t.live.searchFieldOrigin],
                  ] as const
                ).map(([fid, flabel]) => (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setChannelField(fid)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                      channelField === fid
                        ? 'bg-sky-500/35 border border-sky-400/60 text-white'
                        : 'bg-white/[0.04] text-sky-200/75 hover:bg-white/10'
                    }`}
                  >
                    {flabel}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <History className="w-3 h-3 text-sky-300 shrink-0" />
              {history.slice(0, 5).map((term) => (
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
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {totalFound === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sky-200/80 text-sm">
                {t.searchModal.noResultsPrefix}
                {query}
                {t.searchModal.noResultsSuffix}
              </p>
              <p className="text-xs text-sky-200/50">{t.live.searchTips}</p>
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
                          recordSearch(query);
                          onSelectChannel(ch);
                          onClose();
                        }}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.05] hover:bg-sky-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <ChannelAvatar name={ch.name} logo={ch.logo} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              <HighlightText text={ch.name} query={query} />
                            </p>
                            {ch.isFullQualityHint && (
                              <span className="font-mono-nums text-[9px] font-bold px-1 py-0.5 rounded bg-sky-400/20 text-sky-200 shrink-0">
                                FHD
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-sky-200/70 truncate">
                            {String(ch.number).padStart(3, '0')} · {translateCategory(ch.group, language)}
                            {ch.language ? ` · ${translateChannelLang(ch.language, language)}` : ''}
                            {ch.country ? ` · ${ch.country}` : ''}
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
                          recordSearch(query);
                          onSelectMovie(mov);
                          onClose();
                        }}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-violet-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            <HighlightText text={mov.title} query={query} />
                          </p>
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
                          recordSearch(query);
                          onSelectSeries(ser);
                          onClose();
                        }}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-fuchsia-500/20 border border-white/10 text-start transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            <HighlightText text={ser.title} query={query} />
                          </p>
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
