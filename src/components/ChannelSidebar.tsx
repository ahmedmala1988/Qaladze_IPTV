import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Filter,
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
import { ChannelAvatar } from './ChannelAvatar';

type SortMode = 'custom' | 'number' | 'name' | 'category';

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
  onSelectChannel,
  onToggleFavorite,
  onPrefetchChannel,
  onOpenManager,
}: ChannelSidebarProps) {
  const t = getDict(language);
  const [showFilters, setShowFilters] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('custom');
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Rudaw',
    'Channel 8',
    'Sport',
    'AVA',
    'Kurdsat',
  ]);

  const canDeletePlaylist =
    selectedPlaylistId !== 'all' && selectedPlaylistId !== 'builtin';

  const sortedChannels = useMemo(() => {
    const copy = [...channels];
    if (sortMode === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === 'category') {
      copy.sort((a, b) => a.group.localeCompare(b.group) || a.number - b.number);
    } else if (sortMode === 'number') {
      copy.sort((a, b) => a.number - b.number);
    }
    return copy;
  }, [channels, sortMode]);

  const groupedSections = useMemo(() => {
    if (!groupByCategory || selectedCategory !== 'هەموو' || searchQuery.trim().length > 0) {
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
  }, [groupByCategory, selectedCategory, searchQuery, sortedChannels]);

  const toggleGroupCollapse = (name: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const applyQuickQuery = (q: string) => {
    onSearchChange(q);
    if (q.trim()) {
      setRecentSearches((prev) =>
        [q.trim(), ...prev.filter((item) => item !== q.trim())].slice(0, 6)
      );
    }
  };

  const renderChannelRow = (channel: Channel) => {
    const isActive = channel.id === activeChannelId;
    const isFav = favorites.has(channel.id);

    return (
      <div
        key={channel.id}
        onMouseEnter={() => onPrefetchChannel?.(channel)}
        onFocus={() => onPrefetchChannel?.(channel)}
        className={`flex items-center gap-2.5 px-3 py-2 transition-colors ${
          isActive
            ? 'bg-gradient-to-l from-sky-500/25 via-blue-600/15 to-transparent'
            : 'hover:bg-white/[0.06]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectChannel(channel)}
          className="flex-1 min-w-0 flex items-center gap-2.5 text-right cursor-pointer"
        >
          <span
            className={`font-mono-nums text-[11px] w-7 shrink-0 text-center ${
              isActive ? 'text-sky-300 font-bold' : 'text-sky-200/45'
            }`}
          >
            {String(channel.number).padStart(3, '0')}
          </span>

          <ChannelAvatar name={channel.name} logo={channel.logo} size="sm" />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <p
                className={`text-[13px] font-medium truncate ${
                  isActive ? 'text-white font-semibold' : 'text-slate-100'
                }`}
              >
                {channel.name}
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
            <p className="text-[11px] text-sky-100/55 truncate mt-0.5">
              {translateCategory(channel.group, language)}
              {channel.language ? ` · ${translateChannelLang(channel.language, language)}` : ''}
              {channel.country ? ` · ${channel.country}` : ''}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(channel)}
          aria-label={isFav ? t.live.removeFav : t.live.addFav}
          className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isFav
              ? 'text-amber-400 hover:bg-amber-400/15'
              : 'text-slate-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <aside className="tv-glass w-full md:w-[310px] lg:w-[350px] xl:w-[375px] shrink-0 rounded-2xl flex flex-col overflow-hidden max-h-[60vh] md:max-h-none md:h-[calc(100vh-112px)] md:sticky md:top-24 order-2 md:order-1">
      {/* Search & Filter Header */}
      <div className="p-3.5 border-b border-white/10 space-y-2.5">
        <div className="flex items-center gap-2">
          <select
            value={selectedPlaylistId}
            onChange={(e) => onSelectPlaylist(e.target.value)}
            aria-label={t.live.allPlaylists}
            className="flex-1 h-9 rounded-xl bg-[#040d28]/90 border border-white/15 px-3 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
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
            className={`w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              showFilters || selectedLanguage !== 'هەموو'
                ? 'bg-sky-400/25 border-sky-400/60 text-sky-200'
                : 'bg-[#040d28]/90 border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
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
          <Search className="w-4 h-4 text-sky-300/70 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                applyQuickQuery(searchQuery);
              }
            }}
            placeholder={t.live.searchPlaceholder}
            className="w-full h-10 rounded-xl bg-[#040d28]/95 border border-white/15 ps-9 pe-8 text-sm text-white placeholder:text-sky-200/45 focus:outline-none focus:border-sky-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.searchModal.clear}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Quick suggestion chips when search box is empty */}
        {!searchQuery && showFilters && (
          <div className="space-y-2 pt-1">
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
                  {translateChannelLang(lang, language)}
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

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <Sparkles className="w-3 h-3 text-sky-300 shrink-0" />
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applyQuickQuery(term)}
                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[10px] text-sky-100/80 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Separated Category Tabs with live channel counts */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
                <span>{translateCategory(cat.name, language)}</span>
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
      <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between text-[11px] text-sky-100/70">
        <span>
          {selectedCategory === 'هەموو'
            ? t.home.allChannels
            : translateCategory(selectedCategory, language)}
          {selectedLanguage !== 'هەموو'
            ? ` · ${translateChannelLang(selectedLanguage, language)}`
            : ''}
        </span>
        <span className="font-mono-nums text-sky-200 font-semibold">
          {sortedChannels.length} {t.live.channelCountShort}
        </span>
      </div>

      {/* Channel List — Grouped by Category or Flat */}
      <div className="flex-1 overflow-y-auto">
        {sortedChannels.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-white">
              {selectedCategory === 'دڵخوازەکان' ? t.favorites.emptyTitle : t.live.noResults}
            </p>
            <p className="text-xs text-sky-200/60">
              {selectedCategory === 'دڵخوازەکان'
                ? t.favorites.emptySubtitle
                : t.live.clearFilters}
            </p>
            {(searchQuery || selectedLanguage !== 'هەموو') && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onSelectLanguage('هەموو');
                }}
                className="mt-2 px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-200 text-xs font-medium cursor-pointer"
              >
                {t.live.clearFilters}
              </button>
            )}
          </div>
        ) : groupedSections ? (
          <div>
            {groupedSections.map((section) => {
              const isCollapsed = Boolean(collapsedGroups[section.name]);
              return (
                <div key={section.name} className="border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapse(section.name)}
                    className="w-full px-3.5 py-2.5 bg-[#06143a]/70 hover:bg-[#081d52]/80 flex items-center justify-between text-xs font-bold text-sky-200 transition-colors cursor-pointer sticky top-0 z-10 backdrop-blur-md"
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
                      {section.items.length}
                    </span>
                  </button>
                  {!isCollapsed && (
                    <div className="divide-y divide-white/[0.06]">
                      {section.items.map(renderChannelRow)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {sortedChannels.map(renderChannelRow)}
          </div>
        )}
      </div>
    </aside>
  );
}
