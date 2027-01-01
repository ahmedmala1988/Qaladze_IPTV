import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  CornerDownLeft,
  Filter,
  History,
  Lock,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage, Channel, PlaylistSource } from '../types/iptv';
import { getDict, translateCategory, translateChannelLang } from '../i18n/translations';
import {
  findHighlightRanges,
  scoreChannelMatch,
  type ChannelMatchResult,
  type SearchFieldFilter,
} from '../utils/channelSearch';
import { ChannelAvatar } from './ChannelAvatar';

type SortMode = 'custom' | 'number' | 'name' | 'category';

const RECENT_SEARCHES_KEY = 'qaladze_iptv_recent_searches_v1';

interface ChannelSidebarProps {
  channels: Channel[];
  activeChannelId: string | null;
  favorites: Set<string>;
  favoriteCount: number;
  playlists: PlaylistSource[];
  selectedPlaylistId: string;
  onSelectPlaylist: (id: string) => void;
  onRemovePlaylist: (id: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  categories: { name: string; count: number }[];
  selectedLanguage: string;
  onSelectLanguage: (lang: string) => void;
  languages: string[];
  language?: AppLanguage;
  isTvMode?: boolean;
  onSelectChannel: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel) => void;
  onPrefetchChannel?: (channel: Channel) => void;
  onOpenManager?: () => void;
}

const CATEGORY_ORDER = [
  'دڵخوازەکان',
  'هەواڵ',
  'وەرزش',
  'منداڵان',
  'فیلم و سینەما',
  'کوردی',
  'موزیک',
  'بەڵگەنامەیی',
  'گشتی',
];

const DEFAULT_QUICK_SEARCHES = ['Rudaw', 'Channel 8', 'Sport', 'AVA', 'Kurdsat', 'FHD'];

function HighlightedText({ text, query }: { text: string; query: string }) {
  const ranges = useMemo(() => findHighlightRanges(text, query), [text, query]);
  if (ranges.length === 0) return <>{text}</>;

  const parts: { text: string; highlight: boolean }[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) {
      parts.push({ text: text.slice(cursor, start), highlight: false });
    }
    parts.push({ text: text.slice(start, end), highlight: true });
    cursor = end;
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), highlight: false });
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.highlight ? (
          <mark
            key={idx}
            className="bg-sky-400/35 text-white rounded px-0.5 font-semibold"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={idx}>{part.text}</Fragment>
        )
      )}
    </>
  );
}

export function ChannelSidebar({
  channels,
  activeChannelId,
  favorites,
  favoriteCount,
  playlists,
  selectedPlaylistId,
  onSelectPlaylist,
  onRemovePlaylist,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categories,
  selectedLanguage,
  onSelectLanguage,
  languages,
  language = 'ckb',
  isTvMode = false,
  onSelectChannel,
  onToggleFavorite,
  onPrefetchChannel,
  onOpenManager,
}: ChannelSidebarProps) {
  const t = getDict(language);
  const [showFilters, setShowFilters] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchField, setSearchField] = useState<SearchFieldFilter>('all');
  const [onlyFhd, setOnlyFhd] = useState(false);
  const [onlyFavoritesFilter, setOnlyFavoritesFilter] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('custom');
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_QUICK_SEARCHES;
  });

  const canDeletePlaylist =
    selectedPlaylistId !== 'all' && selectedPlaylistId !== 'builtin';

  const trimmedQuery = searchQuery.trim();
  const deferredQuery = useDeferredValue(trimmedQuery);
  const hasSearchQuery = deferredQuery.length > 0;

  useEffect(() => {
    setHighlightedIndex(0);
    setVisibleLimit(60);
  }, [
    deferredQuery,
    selectedPlaylistId,
    selectedCategory,
    selectedLanguage,
    searchField,
    sortMode,
    groupByCategory,
    onlyFhd,
    onlyFavoritesFilter,
  ]);

  // 1) Category + Language + Quality/Favorites filtering
  const facetFilteredChannels = useMemo(() => {
    return channels.filter((ch) => {
      if (selectedCategory === 'دڵخوازەکان') {
        if (!favorites.has(ch.id)) return false;
      } else if (selectedCategory !== 'هەموو') {
        const chGroup = ch.group || 'گشتی';
        if (chGroup !== selectedCategory) return false;
      }

      if (selectedLanguage !== 'هەموو' && ch.language !== selectedLanguage) {
        return false;
      }

      if (onlyFhd && !ch.isFullQualityHint) {
        return false;
      }

      if (onlyFavoritesFilter && !favorites.has(ch.id)) {
        return false;
      }

      return true;
    });
  }, [channels, favorites, onlyFavoritesFilter, onlyFhd, selectedCategory, selectedLanguage]);

  // 2) Advanced ranked search over facet-filtered channels
  const { sortedChannels, matchMeta } = useMemo(() => {
    const metaMap = new Map<string, ChannelMatchResult>();

    if (!hasSearchQuery) {
      const copy = [...facetFilteredChannels];
      if (sortMode === 'name') {
        copy.sort((a, b) => a.name.localeCompare(b.name));
      } else if (sortMode === 'category') {
        copy.sort((a, b) => a.group.localeCompare(b.group) || a.number - b.number);
      } else if (sortMode === 'number') {
        copy.sort((a, b) => a.number - b.number);
      }
      return { sortedChannels: copy, matchMeta: metaMap };
    }

    const scored: { channel: Channel; match: ChannelMatchResult }[] = [];
    for (const ch of facetFilteredChannels) {
      const res = scoreChannelMatch(ch, deferredQuery, {
        field: searchField,
        uiLanguage: language,
      });
      if (res) {
        metaMap.set(ch.id, res);
        scored.push({ channel: ch, match: res });
      }
    }

    scored.sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      return a.channel.number - b.channel.number;
    });

    return {
      sortedChannels: scored.map((item) => item.channel),
      matchMeta: metaMap,
    };
  }, [facetFilteredChannels, hasSearchQuery, language, searchField, sortMode, deferredQuery]);

  // Count how many channels match in ALL categories when user searches inside a single category
  const allCategoriesSearchCount = useMemo(() => {
    if (!hasSearchQuery || selectedCategory === 'هەموو') return 0;
    let count = 0;
    for (const ch of channels) {
      if (selectedLanguage !== 'هەموو' && ch.language !== selectedLanguage) continue;
      if (onlyFhd && !ch.isFullQualityHint) continue;
      if (onlyFavoritesFilter && !favorites.has(ch.id)) continue;
      if (scoreChannelMatch(ch, deferredQuery, { field: searchField, uiLanguage: language })) {
        count++;
      }
    }
    return count;
  }, [
    channels,
    favorites,
    hasSearchQuery,
    language,
    onlyFavoritesFilter,
    onlyFhd,
    searchField,
    selectedCategory,
    selectedLanguage,
    deferredQuery,
  ]);

  const groupedSections = useMemo(() => {
    if (!groupByCategory || selectedCategory !== 'هەموو' || hasSearchQuery) {
      return null;
    }

    const map = new Map<string, Channel[]>();
    for (const ch of sortedChannels) {
      const key = ch.group || 'گشتی';
      const arr = map.get(key) || [];
      arr.push(ch);
      map.set(key, arr);
    }

    const keys = Array.from(map.keys()).sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a);
      const ib = CATEGORY_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    return keys.map((name) => ({ name, items: map.get(name) || [] }));
  }, [groupByCategory, hasSearchQuery, selectedCategory, sortedChannels]);

  const hasMoreChannels = sortedChannels.length > visibleLimit;

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const root = listScrollRef.current;
    if (!root || !hasMoreChannels) return;
    if (typeof IntersectionObserver === 'undefined') {
      const onScroll = () => {
        if (root.scrollTop + root.clientHeight >= root.scrollHeight - 240) {
          setVisibleLimit((prev) => Math.min(prev + 80, sortedChannels.length));
        }
      };
      root.addEventListener('scroll', onScroll, { passive: true });
      return () => root.removeEventListener('scroll', onScroll);
    }
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit((prev) => Math.min(prev + 80, sortedChannels.length));
        }
      },
      { root, rootMargin: '240px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreChannels, sortedChannels.length, visibleLimit]);

  const visibleGroupedSections = useMemo(() => {
    if (!groupedSections) return null;
    let remaining = visibleLimit;
    const sliced: { name: string; items: Channel[]; totalCount: number }[] = [];
    for (const section of groupedSections) {
      if (remaining <= 0) break;
      const take = collapsedGroups[section.name]
        ? []
        : section.items.slice(0, remaining);
      remaining -= take.length;
      sliced.push({
        name: section.name,
        items: take,
        totalCount: section.items.length,
      });
    }
    return sliced;
  }, [groupedSections, visibleLimit, collapsedGroups]);

  const visibleFlatChannels = useMemo(
    () => (groupedSections ? [] : sortedChannels.slice(0, visibleLimit)),
    [groupedSections, sortedChannels, visibleLimit]
  );

  const toggleGroupCollapse = (name: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const applyQuickQuery = (q: string) => {
    onSearchChange(q);
    saveRecentSearch(q);
  };

  const clearAllFilters = () => {
    onSearchChange('');
    onSelectCategory('هەموو');
    onSelectLanguage('هەموو');
    setSearchField('all');
    setOnlyFhd(false);
    setOnlyFavoritesFilter(false);
  };

  const activeFilterCount =
    (selectedLanguage !== 'هەموو' ? 1 : 0) +
    (searchField !== 'all' ? 1 : 0) +
    (onlyFhd ? 1 : 0) +
    (onlyFavoritesFilter ? 1 : 0);

  const searchFieldOptions: { id: SearchFieldFilter; label: string }[] = [
    { id: 'all', label: t.live.searchFieldAll },
    { id: 'name', label: t.live.searchFieldName },
    { id: 'number', label: t.live.searchFieldNumber },
    { id: 'category', label: t.live.searchFieldCategory },
    { id: 'origin', label: t.live.searchFieldOrigin },
  ];

  const matchBadgeLabels: Record<string, string> = {
    name: t.live.matchBadgeName,
    number: t.live.matchBadgeNumber,
    category: t.live.matchBadgeCategory,
    origin: t.live.matchBadgeOrigin,
    quality: 'FHD',
  };

  const renderChannelRow = (channel: Channel, flatIdx?: number) => {
    const isActive = channel.id === activeChannelId;
    const isFav = favorites.has(channel.id);
    const isKeyboardFocused = hasSearchQuery && flatIdx === highlightedIndex;
    const match = matchMeta.get(channel.id);

    return (
      <div
        key={channel.id}
        onMouseEnter={() => {
          if (hasSearchQuery && typeof flatIdx === 'number') {
            setHighlightedIndex(flatIdx);
          }
        }}
        className={`flex items-center gap-2.5 px-3 py-2 transition-colors ${
          isActive
            ? 'bg-gradient-to-l from-sky-500/25 via-blue-600/15 to-transparent'
            : isKeyboardFocused
            ? 'bg-sky-500/15'
            : 'hover:bg-white/[0.06]'
        }`}
      >
        <button
          type="button"
          data-tv-channel-row="true"
          data-tv-active-channel={isActive ? 'true' : undefined}
          onClick={() => {
            if (trimmedQuery) saveRecentSearch(trimmedQuery);
            onPrefetchChannel?.(channel);
            onSelectChannel(channel);
          }}
          className={`flex-1 min-w-0 flex items-center text-start cursor-pointer rounded-xl transition-colors ${
            isTvMode ? 'gap-3.5 py-2.5 px-2' : 'gap-2.5'
          }`}
        >
          <span
            className={`font-mono-nums shrink-0 text-center ${
              isTvMode ? 'text-sm w-10 font-bold' : 'text-[11px] w-7'
            } ${
              isActive ? 'text-sky-300 font-bold' : 'text-sky-200/45'
            }`}
          >
            {String(channel.number).padStart(3, '0')}
          </span>

          <ChannelAvatar name={channel.name} logo={channel.logo} size={isTvMode ? 'md' : 'sm'} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <p
                className={`truncate ${
                  isTvMode ? 'text-base font-bold' : 'text-[13px] font-medium'
                } ${
                  isActive ? 'text-white font-semibold' : 'text-slate-100'
                }`}
              >
                {hasSearchQuery ? (
                  <HighlightedText text={channel.name} query={deferredQuery} />
                ) : (
                  channel.name
                )}
              </p>
              {channel.locked && (
                <Lock
                  className="w-3 h-3 text-amber-300 shrink-0"
                  aria-label={t.channelManager.lockedBadge}
                />
              )}
              {channel.isFullQualityHint && (
                <span className="font-mono-nums text-[9px] font-bold px-1 py-0.5 rounded bg-sky-400/15 text-sky-300 shrink-0">
                  FHD
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
              <p className={`${isTvMode ? 'text-xs' : 'text-[11px]'} text-sky-100/60 truncate`}>
                {translateCategory(channel.group, language)}
                {channel.language ? ` · ${translateChannelLang(channel.language, language)}` : ''}
                {channel.country ? ` · ${channel.country}` : ''}
              </p>
              {hasSearchQuery && match && match.matchedFields.length > 0 && (
                <span className="shrink-0 text-[9px] px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-400/30 text-sky-200 font-medium">
                  {matchBadgeLabels[match.matchedFields[0]]}
                </span>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(channel)}
          aria-label={isFav ? t.live.removeFav : t.live.addFav}
          className={`shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isTvMode ? 'w-10 h-10' : 'w-8 h-8'
          } ${
            isFav
              ? 'text-amber-400 hover:bg-amber-400/15'
              : 'text-slate-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <Star className={`${isTvMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} ${isFav ? 'fill-amber-400' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <aside
      className={`tv-glass w-full shrink-0 rounded-2xl flex flex-col overflow-hidden md:sticky md:top-24 order-2 md:order-1 ${
        isTvMode
          ? 'h-[580px] md:h-[calc(100vh-150px)]'
          : 'md:w-[310px] lg:w-[350px] xl:w-[375px] h-[440px] sm:h-[520px] md:h-[calc(100vh-112px)]'
      }`}
    >
      {/* Search & Filter Header */}
      <div className="p-3 sm:p-3.5 border-b border-white/10 space-y-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <select
            value={selectedPlaylistId}
            onChange={(e) => onSelectPlaylist(e.target.value)}
            aria-label={t.live.allPlaylists}
            className="flex-1 min-w-0 h-9 rounded-xl bg-[#040d28]/90 border border-white/15 px-2.5 sm:px-3 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
          >
            <option value="all">{t.live.allPlaylists}</option>
            {playlists.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.name} ({pl.channelCount})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            title={t.live.filterTooltip}
            aria-label={t.live.filterTooltip}
            className={`relative w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              showFilters || activeFilterCount > 0
                ? 'bg-sky-400/25 border-sky-400/60 text-sky-200'
                : 'bg-[#040d28]/90 border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-sky-400 text-[#03091e] text-[9px] font-bold flex items-center justify-center font-mono-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          {onOpenManager && (
            <button
              type="button"
              onClick={onOpenManager}
              title={t.channelManager.buttonLabel}
              aria-label={t.channelManager.buttonLabel}
              className="w-9 h-9 shrink-0 rounded-xl bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}

          {canDeletePlaylist && (
            <button
              type="button"
              onClick={() => onRemovePlaylist(selectedPlaylistId)}
              title={t.live.deletePlaylist}
              aria-label={t.live.deletePlaylist}
              className="w-9 h-9 shrink-0 rounded-xl bg-[#040d28]/90 border border-white/15 text-slate-400 hover:text-rose-400 hover:border-rose-500/50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Advanced Multi-Field Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-sky-300/80 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && sortedChannels.length > 0) {
                e.preventDefault();
                setHighlightedIndex((prev) => Math.min(prev + 1, sortedChannels.length - 1));
              } else if (e.key === 'ArrowUp' && sortedChannels.length > 0) {
                e.preventDefault();
                setHighlightedIndex((prev) => Math.max(prev - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                const target = sortedChannels[highlightedIndex] ?? sortedChannels[0];
                if (trimmedQuery) saveRecentSearch(trimmedQuery);
                if (target) onSelectChannel(target);
              } else if (e.key === 'Escape' && searchQuery) {
                e.stopPropagation();
                onSearchChange('');
              }
            }}
            placeholder={t.live.searchPlaceholder}
            aria-label={t.live.searchPlaceholder}
            className="w-full h-10 rounded-xl bg-[#040d28]/95 border border-white/15 ps-9 pe-20 text-sm text-white placeholder:text-sky-200/45 focus:outline-none focus:border-sky-400 [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute end-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {hasSearchQuery && sortedChannels.length > 0 && (
              <span
                title={t.live.enterToPlay}
                className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono-nums px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/25"
              >
                <CornerDownLeft className="w-2.5 h-2.5" />
                {sortedChannels.length}
              </span>
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.searchModal.clear}
                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Search Field Scope & Quick Filter Chips (visible while searching, focused, or filter drawer open) */}
        {(showFilters || searchFocused || hasSearchQuery || activeFilterCount > 0) && (
          <div className="space-y-2 pt-0.5">
            {/* Search field chips + FHD/Fav toggles */}
            <div className="flex flex-wrap items-center gap-1">
              {searchFieldOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setSearchField(opt.id)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                    searchField === opt.id
                      ? 'bg-sky-400 text-[#03091e]'
                      : 'bg-white/[0.06] text-sky-100/80 hover:bg-white/15 border border-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setOnlyFhd((v) => !v)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  onlyFhd
                    ? 'bg-amber-400 text-[#03091e]'
                    : 'bg-white/[0.06] text-amber-200/85 hover:bg-white/15 border border-white/10'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {t.live.onlyFhd}
              </button>

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setOnlyFavoritesFilter((v) => !v)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  onlyFavoritesFilter
                    ? 'bg-amber-400 text-[#03091e]'
                    : 'bg-white/[0.06] text-sky-100/80 hover:bg-white/15 border border-white/10'
                }`}
              >
                <Star className={`w-2.5 h-2.5 ${onlyFavoritesFilter ? 'fill-[#03091e]' : ''}`} />
                {t.live.onlyFavorites}
              </button>
            </div>

            {/* Extended Filter Controls (Languages, Sort, Grouping) */}
            {showFilters && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-sky-200/65 me-1">{t.live.languageFilter}</span>
                  {languages.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onSelectLanguage(lang)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        selectedLanguage === lang
                          ? 'bg-sky-400 text-[#03091e] font-semibold'
                          : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      {lang === 'هەموو' ? t.live.allLanguages : translateChannelLang(lang, language)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label={t.live.sortLabel}
                    className="flex-1 h-8 rounded-lg bg-[#040d28]/90 border border-white/10 px-2.5 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400"
                  >
                    <option value="custom">{t.channelManager.customOrderLabel}</option>
                    <option value="number">{t.live.sortLabel} {t.live.sortNumber}</option>
                    <option value="name">{t.live.sortLabel} {t.live.sortName}</option>
                    <option value="category">{t.live.sortLabel} {t.live.sortCategory}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setGroupByCategory((v) => !v)}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border whitespace-nowrap transition-colors cursor-pointer ${
                      groupByCategory
                        ? 'bg-sky-400/20 border-sky-400/50 text-sky-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {t.live.groupByCategory}
                  </button>
                </div>
              </>
            )}

            {/* Quick/Recent searches */}
            {!hasSearchQuery && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <History className="w-3 h-3 text-sky-300 shrink-0" />
                <span className="text-[10px] text-sky-200/60 shrink-0">{t.live.recentSearchesLabel}</span>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyQuickQuery(term)}
                    className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[10px] text-sky-100/85 whitespace-nowrap shrink-0 cursor-pointer border border-white/5"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Separated Category Tabs with live channel counts (wrap cleanly when <= 12 categories) */}
        <div
          className={
            categories.length <= 12
              ? 'flex flex-wrap items-center gap-1.5'
              : 'flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5'
          }
        >
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.name;
            const count = cat.name === 'دڵخوازەکان' ? favoriteCount : cat.count;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-gradient-to-l from-sky-400 to-blue-500 text-[#03091e] font-bold shadow'
                    : 'bg-white/[0.06] text-sky-100/85 hover:bg-white/15 border border-white/10'
                }`}
              >
                <span>
                  {cat.name === 'هەموو'
                    ? t.live.allCategories
                    : translateCategory(cat.name, language)}
                </span>
                <span
                  className={`font-mono-nums text-[10px] ${
                    isActive ? 'text-[#03091e]/80' : 'text-sky-200/55'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subheader */}
      <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-2 text-[11px] text-sky-100/70">
        <span className="truncate">
          {selectedCategory === 'هەموو'
            ? t.home.allChannels
            : translateCategory(selectedCategory, language)}
          {selectedLanguage !== 'هەموو'
            ? ` · ${translateChannelLang(selectedLanguage, language)}`
            : ''}
          {hasSearchQuery ? ` · «${trimmedQuery}»` : ''}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {hasSearchQuery && selectedCategory !== 'هەموو' && allCategoriesSearchCount > sortedChannels.length && (
            <button
              type="button"
              onClick={() => onSelectCategory('هەموو')}
              className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 font-semibold cursor-pointer"
            >
              {t.live.allCategories} ({allCategoriesSearchCount})
            </button>
          )}
          <span className="font-mono-nums text-sky-200 font-semibold">
            {sortedChannels.length} {t.live.channelCountShort}
          </span>
        </div>
      </div>

      {/* TV Mode Big Scroll Up Button (no tiny scrollbar dragging) */}
      {isTvMode && sortedChannels.length > 0 && (
        <button
          type="button"
          onClick={() => {
            if (listScrollRef.current) {
              listScrollRef.current.scrollTop = Math.max(0, listScrollRef.current.scrollTop - 360);
            }
          }}
          className="shrink-0 h-11 px-3 bg-[#081f57] hover:bg-[#0f3185] border-b border-sky-400/30 text-sky-100 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <ChevronUp className="w-5 h-5 text-amber-300" />
          {t.settings.tvScrollUp}
        </button>
      )}

      {/* Channel List — Progressive Windowed Rendering */}
      <div
        ref={listScrollRef}
        data-tv-channel-list="true"
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        {sortedChannels.length === 0 ? (
          <div className="p-8 text-center space-y-2.5">
            <p className="text-sm font-semibold text-white">
              {selectedCategory === 'دڵخوازەکان' ? t.favorites.emptyTitle : t.live.noResults}
            </p>
            <p className="text-xs text-sky-200/60">
              {hasSearchQuery
                ? t.live.searchTips
                : selectedCategory === 'دڵخوازەکان'
                ? t.favorites.emptySubtitle
                : t.live.clearFilters}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {hasSearchQuery && selectedCategory !== 'هەموو' && allCategoriesSearchCount > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectCategory('هەموو')}
                  className="px-3 py-1.5 rounded-lg bg-sky-400 text-[#03091e] text-xs font-bold cursor-pointer"
                >
                  {t.live.allCategories} ({allCategoriesSearchCount})
                </button>
              )}
              {(hasSearchQuery || selectedCategory !== 'هەموو' || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-xs font-medium cursor-pointer"
                >
                  {t.live.clearFilters}
                </button>
              )}
            </div>
          </div>
        ) : visibleGroupedSections ? (
          <div>
            {visibleGroupedSections.map((section) => {
              const isCollapsed = Boolean(collapsedGroups[section.name]);
              return (
                <div key={section.name} className="border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapse(section.name)}
                    className="w-full px-3.5 py-2.5 bg-[#06143a]/95 hover:bg-[#081d52] flex items-center justify-between text-xs font-bold text-sky-200 transition-colors cursor-pointer sticky top-0 z-10"
                  >
                    <span className="inline-flex items-center gap-2">
                      {isCollapsed ? (
                        <ChevronLeft className="w-3.5 h-3.5 text-sky-300" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-sky-300" />
                      )}
                      {translateCategory(section.name, language)}
                    </span>
                    <span className="font-mono-nums text-[11px] text-sky-300/80">
                      {section.totalCount}
                    </span>
                  </button>
                  {!isCollapsed && (
                    <div className="divide-y divide-white/[0.06]">
                      {section.items.map((ch) => renderChannelRow(ch))}
                    </div>
                  )}
                </div>
              );
            })}
            {hasMoreChannels && (
              <div ref={loadMoreRef} className="p-3 text-center">
                <button
                  type="button"
                  data-tv-load-more="true"
                  onClick={() => setVisibleLimit((prev) => Math.min(prev + 80, sortedChannels.length))}
                  className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-sky-200 cursor-pointer font-mono-nums"
                >
                  +{Math.min(80, sortedChannels.length - visibleLimit)} ({visibleLimit}/{sortedChannels.length})
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {visibleFlatChannels.map((ch, idx) => renderChannelRow(ch, idx))}
            {hasMoreChannels && (
              <div ref={loadMoreRef} className="p-3 text-center">
                <button
                  type="button"
                  data-tv-load-more="true"
                  onClick={() => setVisibleLimit((prev) => Math.min(prev + 80, sortedChannels.length))}
                  className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-sky-200 cursor-pointer font-mono-nums"
                >
                  +{Math.min(80, sortedChannels.length - visibleLimit)} ({visibleLimit}/{sortedChannels.length})
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* TV Mode Big Scroll Down / Load More Button */}
      {isTvMode && sortedChannels.length > 0 && (
        <button
          type="button"
          onClick={() => {
            const el = listScrollRef.current;
            if (!el) return;
            const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 160;
            if (nearBottom && hasMoreChannels) {
              setVisibleLimit((prev) => Math.min(prev + 80, sortedChannels.length));
            }
            el.scrollTop = el.scrollTop + 360;
          }}
          className="shrink-0 h-11 px-3 bg-[#081f57] hover:bg-[#0f3185] border-t border-sky-400/30 text-sky-100 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <ChevronDown className="w-5 h-5 text-amber-300" />
          {t.settings.tvScrollDown}
        </button>
      )}
    </aside>
  );
}
