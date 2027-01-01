import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Home,
  List,
  Lock,
  Maximize,
  MoreVertical,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  Tv,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  Channel,
  PlayerTelemetry,
  PlaylistSource,
  QualityPreset,
  ScreenMode,
  StreamQualityLevel,
} from '../types/iptv';
import { getDict, translateCategory, translateChannelLang } from '../i18n/translations';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoPlayer } from './VideoPlayer';

const VIRTUAL_CAT_HISTORY = '__history__';
const VIRTUAL_CAT_RECENT = '__recent__';

interface TvLiveLayoutProps {
  channels: Channel[];
  allChannels: Channel[];
  activeChannel: Channel | null;
  favorites: Set<string>;
  favoriteChannels: Channel[];
  historyChannelIds: string[];
  playlists: PlaylistSource[];
  selectedPlaylistId: string;
  onSelectPlaylist: (id: string) => void;
  categories: { name: string; count: number }[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  language: AppLanguage;
  clock24h: boolean;
  isTvMode: boolean;
  onToggleTvMode: () => void;
  onSelectChannel: (channel: Channel) => void;
  onStepChannel: (delta: -1 | 1) => void;
  onToggleFavorite: (channel: Channel) => void;
  onPrefetchChannel?: (channel: Channel) => void;
  onOpenSearch: () => void;
  onOpenManager: () => void;
  onOpenAddModal: () => void;
  onOpenChannelListOverlay: () => void;
  onNavigateHome: () => void;
  onNavigateSettings: () => void;
  onRefresh: () => void;
  // Player props
  useProxy: boolean;
  autoProxyFallback: boolean;
  fastZapMode: boolean;
  onToggleProxy: () => void;
  screenMode: ScreenMode;
  onScreenModeChange: (mode: ScreenMode) => void;
  qualityPreset: QualityPreset;
  onQualityPresetChange: (preset: QualityPreset) => void;
  telemetry: PlayerTelemetry;
  onTelemetryChange: (telemetry: PlayerTelemetry) => void;
  availableLevels: StreamQualityLevel[];
  onLevelsChange: (levels: StreamQualityLevel[]) => void;
  selectedManualLevel: number;
  onSelectManualLevel: (lvl: number) => void;
  channelNumberBuffer: string;
  isPinSessionUnlocked: boolean;
  onRequestPinWatch: (channel: Channel) => void;
}

export function TvLiveLayout({
  channels,
  allChannels,
  activeChannel,
  favorites,
  favoriteChannels,
  historyChannelIds,
  playlists,
  selectedPlaylistId,
  onSelectPlaylist,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  language,
  clock24h,
  isTvMode,
  onToggleTvMode,
  onSelectChannel,
  onStepChannel,
  onToggleFavorite,
  onPrefetchChannel,
  onOpenSearch,
  onOpenManager,
  onOpenAddModal,
  onOpenChannelListOverlay,
  onNavigateHome,
  onNavigateSettings,
  onRefresh,
  useProxy,
  autoProxyFallback,
  fastZapMode,
  onToggleProxy,
  screenMode,
  onScreenModeChange,
  qualityPreset,
  onQualityPresetChange,
  telemetry,
  onTelemetryChange,
  onLevelsChange,
  selectedManualLevel,
  onSelectManualLevel,
  channelNumberBuffer,
  isPinSessionUnlocked,
  onRequestPinWatch,
}: TvLiveLayoutProps) {
  const t = getDict(language);
  const [catQuery, setCatQuery] = useState('');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(80);
  const [now, setNow] = useState(() => new Date());

  const catListRef = useRef<HTMLDivElement | null>(null);
  const chListRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showMoreMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showMoreMenu]);

  useEffect(() => {
    setVisibleLimit(80);
    if (chListRef.current) chListRef.current.scrollTop = 0;
  }, [selectedCategory, searchQuery, selectedPlaylistId]);

  // Live clock matching the TV screenshot style
  const hours24 = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const timeText = clock24h
    ? `${String(hours24).padStart(2, '0')}:${minutes}`
    : `${hours12}:${minutes} ${period}`;

  let dateText = '';
  try {
    dateText = now.toLocaleDateString(language === 'ar' ? 'ar-IQ' : 'en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    dateText = now.toDateString();
  }

  // Build History & Recently Added real lists
  const historyChannels = useMemo(() => {
    if (historyChannelIds.length === 0) return [];
    const byId = new Map<string, Channel>();
    for (let i = 0; i < allChannels.length; i++) {
      byId.set(allChannels[i].id, allChannels[i]);
    }
    const result: Channel[] = [];
    for (let i = 0; i < historyChannelIds.length; i++) {
      const ch = byId.get(historyChannelIds[i]);
      if (ch) result.push(ch);
    }
    return result;
  }, [allChannels, historyChannelIds]);

  const recentlyAddedChannels = useMemo(() => {
    const imported: Channel[] = [];
    for (let i = channels.length - 1; i >= 0; i--) {
      if (channels[i].playlistId !== 'builtin') {
        imported.push(channels[i]);
      }
    }
    if (imported.length > 0) return imported.slice(0, 60);
    return channels.slice(-20).reverse();
  }, [channels]);

  // Category sidebar rows matching the IPTV Smarters Pro reference image
  const categoryRows = useMemo(() => {
    const rows: { id: string; label: string; count: number }[] = [
      { id: 'هەموو', label: t.live.allCategories, count: channels.length },
      { id: 'دڵخوازەکان', label: t.nav.favorites, count: favoriteChannels.length },
      { id: VIRTUAL_CAT_HISTORY, label: t.live.channelHistory, count: historyChannels.length },
      { id: VIRTUAL_CAT_RECENT, label: t.live.recentlyAdded, count: recentlyAddedChannels.length },
    ];

    for (let i = 0; i < categories.length; i++) {
      const c = categories[i];
      if (c.name === 'هەموو' || c.name === 'دڵخوازەکان') continue;
      rows.push({
        id: c.name,
        label: translateCategory(c.name, language),
        count: c.count,
      });
    }

    const q = catQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.label.toLowerCase().indexOf(q) !== -1 || r.id.toLowerCase().indexOf(q) !== -1);
  }, [
    categories,
    catQuery,
    channels.length,
    favoriteChannels.length,
    historyChannels.length,
    language,
    recentlyAddedChannels.length,
    t.live.allCategories,
    t.live.channelHistory,
    t.live.recentlyAdded,
    t.nav.favorites,
  ]);

  // Channels filtered by selected category & channel search
  const filteredChannels = useMemo(() => {
    let base: Channel[];
    if (selectedCategory === 'هەموو') {
      base = channels;
    } else if (selectedCategory === 'دڵخوازەکان') {
      base = favoriteChannels;
    } else if (selectedCategory === VIRTUAL_CAT_HISTORY) {
      base = historyChannels;
    } else if (selectedCategory === VIRTUAL_CAT_RECENT) {
      base = recentlyAddedChannels;
    } else {
      base = channels.filter((ch) => (ch.group || 'گشتی') === selectedCategory);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (ch) =>
        ch.name.toLowerCase().indexOf(q) !== -1 ||
        String(ch.number).indexOf(q) !== -1 ||
        (ch.group && ch.group.toLowerCase().indexOf(q) !== -1) ||
        (ch.country && ch.country.toLowerCase().indexOf(q) !== -1)
    );
  }, [
    channels,
    favoriteChannels,
    historyChannels,
    recentlyAddedChannels,
    searchQuery,
    selectedCategory,
  ]);

  const visibleChannels = filteredChannels.slice(0, visibleLimit);
  const hasMoreChannels = filteredChannels.length > visibleLimit;
  const isActiveFavorite = activeChannel ? favorites.has(activeChannel.id) : false;

  const handleRowClick = (ch: Channel) => {
    if (activeChannel && activeChannel.id === ch.id) {
      // Classic IPTV Smarters Pro behavior: clicking the already-playing channel expands to Fullscreen!
      if (ch.locked && !isPinSessionUnlocked) {
        onRequestPinWatch(ch);
      } else {
        onScreenModeChange('fullscreen');
      }
      return;
    }
    onSelectChannel(ch);
  };

  const scrollPane = (ref: React.RefObject<HTMLDivElement | null>, delta: number, isChannelList?: boolean) => {
    const el = ref.current;
    if (!el) return;
    if (isChannelList && delta > 0 && hasMoreChannels) {
      const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 160;
      if (nearBottom) {
        setVisibleLimit((prev) => Math.min(prev + 80, filteredChannels.length));
      }
    }
    el.scrollTop = Math.max(0, el.scrollTop + delta);
  };

  const qualityOptions: { id: QualityPreset; label: string }[] = [
    { id: 'full', label: 'MAX' },
    { id: 'auto', label: t.live.qualityAuto },
    { id: '4k', label: '4K' },
    { id: 'hd', label: 'HD' },
    { id: 'sd', label: 'SD' },
  ];

  return (
    <div
      className={`fixed inset-0 ${
        screenMode === 'fullscreen' ? 'z-[115]' : 'z-20'
      } flex flex-col bg-gradient-to-br from-[#0e1b30] via-[#13233d] to-[#0a1324] text-white overflow-hidden pt-[env(safe-area-inset-top)]`}
    >
      {/* Classic IPTV Smarters Pro Top Header */}
      <header className="shrink-0 h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0c172a]/90">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 group"
            dir="ltr"
          >
            <img
              src="/pwa-192x192.png"
              alt="Qaladze_IPTV"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover ring-1 ring-white/20 shrink-0"
            />
            <span className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-white">
              Qaladze<span className="text-[#00b8f0]">_IPTV</span>
            </span>
          </button>
          <span className="text-white/35 text-lg sm:text-xl font-light select-none" aria-hidden="true">
            |
          </span>
          <span className="text-sm sm:text-lg font-bold text-white tracking-wide whitespace-nowrap">
            {t.live.liveBadgeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          {/* Clock & Date matching reference photo */}
          <div
            dir="ltr"
            className="hidden md:flex items-baseline gap-2.5 tabular-nums whitespace-nowrap"
          >
            <span className="text-base sm:text-lg font-bold text-white">{timeText}</span>
            <span className="text-xs sm:text-sm text-slate-300/90 font-medium">{dateText}</span>
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            title={t.nav.search}
            aria-label={t.nav.search}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              title={t.live.moreMenu}
              aria-label={t.live.moreMenu}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showMoreMenu && (
              <div className="absolute top-12 end-0 w-64 rounded-2xl bg-[#0e1c36] border border-white/15 shadow-2xl py-2 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onNavigateHome();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <Home className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{t.nav.home}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenManager();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <SlidersHorizontal className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{t.channelManager.buttonLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenAddModal();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <Plus className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{t.live.addChannelOrM3u}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onToggleTvMode();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <Tv className={`w-4 h-4 shrink-0 ${isTvMode ? 'text-amber-300' : 'text-sky-300'}`} />
                  <span>{isTvMode ? t.settings.tvModeOn : t.settings.tvModeOff}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onRefresh();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <RefreshCw className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{t.nav.refresh}</span>
                </button>
                <div className="my-1.5 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onNavigateSettings();
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white hover:bg-[#00b8f0]/20 flex items-center gap-3 cursor-pointer text-start"
                >
                  <Settings className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{t.nav.settings}</span>
                </button>
                {playlists.length > 1 && (
                  <div className="px-4 pt-2 pb-1">
                    <select
                      value={selectedPlaylistId}
                      onChange={(e) => {
                        onSelectPlaylist(e.target.value);
                        onSelectCategory('هەموو');
                        setShowMoreMenu(false);
                      }}
                      aria-label={t.live.allPlaylists}
                      className="w-full h-9 rounded-lg bg-[#081226] border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#00b8f0]"
                    >
                      <option value="all">{t.live.allPlaylists}</option>
                      {playlists.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.name} ({pl.channelCount})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Iconic 3-Column Live TV Workspace */}
      <div
        className={`flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden ${
          isTvMode ? 'pb-[78px]' : 'pb-20 lg:pb-0'
        }`}
      >
        {/* COLUMN 1: Categories List (with Search in Categories) */}
        <section
          aria-label="Categories"
          className="w-full md:w-[27%] lg:w-[24%] xl:w-[24%] md:h-full flex flex-col border-b md:border-b-0 md:border-e border-white/[0.12] bg-[#0c192d]/65 shrink-0 order-2 md:order-1 max-h-[260px] md:max-h-none"
        >
          {/* Search in Categories */}
          <div className="shrink-0 relative border-b border-white/[0.12] bg-[#162742]/75">
            <Search className="w-4 h-4 text-slate-300/80 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={catQuery}
              onChange={(e) => setCatQuery(e.target.value)}
              placeholder={t.live.searchCategories}
              aria-label={t.live.searchCategories}
              className="w-full h-11 sm:h-12 bg-transparent ps-10 pe-9 text-sm text-white placeholder:text-slate-300/65 focus:outline-none focus:bg-[#1c3254]/80 [&::-webkit-search-cancel-button]:hidden"
            />
            {catQuery && (
              <button
                type="button"
                onClick={() => setCatQuery('')}
                aria-label={t.searchModal.clear}
                className="w-7 h-7 rounded-lg absolute end-2 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div ref={catListRef} className="flex-1 overflow-y-auto overscroll-contain">
            {categoryRows.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`w-full px-4 ${
                    isTvMode ? 'py-3.5 text-base' : 'py-3 text-sm sm:text-[15px]'
                  } flex items-center justify-between gap-3 border-b border-white/[0.08] text-start transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#00b8f0]/28 text-white font-bold shadow-[inset_0_0_0_1px_rgba(0,184,240,0.45)]'
                      : 'text-slate-100/90 hover:bg-white/[0.07] font-medium'
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span
                    className={`font-mono-nums shrink-0 ${
                      isSelected ? 'text-[#7be3ff] font-bold' : 'text-slate-300/85'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {isTvMode && categoryRows.length > 6 && (
            <div className="shrink-0 grid grid-cols-2 border-t border-white/[0.12] bg-[#0a1426]">
              <button
                type="button"
                onClick={() => scrollPane(catListRef, -280)}
                aria-label={t.settings.tvScrollUp}
                className="h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 border-e border-white/10 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollPane(catListRef, 280)}
                aria-label={t.settings.tvScrollDown}
                className="h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          )}
        </section>

        {/* COLUMN 2: Channels List (with iconic solid cyan highlight bar) */}
        <section
          aria-label="Channels"
          className="w-full md:w-[36%] lg:w-[36%] xl:w-[36%] md:h-full flex flex-col border-b md:border-b-0 md:border-e border-white/[0.12] bg-[#0f1d35]/55 shrink-0 order-3 md:order-2 min-h-[340px] md:min-h-0"
        >
          {/* Compact Channel Search Strip */}
          <div className="shrink-0 relative border-b border-white/[0.12] bg-[#14243e]/65 flex items-center">
            <Search className="w-4 h-4 text-slate-300/75 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.live.searchPlaceholder}
              aria-label={t.live.searchPlaceholder}
              className="w-full h-11 sm:h-12 bg-transparent ps-10 pe-16 text-sm text-white placeholder:text-slate-300/60 focus:outline-none focus:bg-[#1a2f52]/80 [&::-webkit-search-cancel-button]:hidden"
            />
            <div className="absolute end-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label={t.searchModal.clear}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <span className="font-mono-nums text-xs text-slate-300/80">
                {filteredChannels.length}
              </span>
            </div>
          </div>

          <div
            ref={chListRef}
            data-tv-channel-list="true"
            className="flex-1 overflow-y-auto overscroll-contain"
          >
            {filteredChannels.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-base font-bold text-white">{t.live.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('هەموو');
                    onSearchChange('');
                  }}
                  className="h-10 px-5 rounded-xl bg-[#00b8f0] text-[#03101e] text-sm font-bold cursor-pointer"
                >
                  {t.live.clearFilters}
                </button>
              </div>
            ) : (
              <div>
                {visibleChannels.map((ch, idx) => {
                  const isActive = activeChannel?.id === ch.id;
                  const isFav = favorites.has(ch.id);

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-tv-channel-row="true"
                      data-tv-active-channel={isActive ? 'true' : undefined}
                      data-tv-autofocus={isActive || (!activeChannel && idx === 0) ? 'true' : undefined}
                      onClick={() => handleRowClick(ch)}
                      onMouseEnter={() => {
                        if (onPrefetchChannel && !isActive) onPrefetchChannel(ch);
                      }}
                      className={`w-full px-3.5 ${
                        isTvMode ? 'py-3 min-h-[62px]' : 'py-2.5 min-h-[56px]'
                      } flex items-center gap-3 border-b border-white/[0.09] text-start transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#00b8f0] text-white font-extrabold shadow-md'
                          : 'text-white/95 hover:bg-white/[0.08] font-semibold'
                      }`}
                    >
                      <ChannelAvatar name={ch.name} logo={ch.logo} size="md" />

                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        {isActive && (
                          <Play className="w-4 h-4 shrink-0 text-[#052c3d] fill-[#052c3d]" />
                        )}
                        <span
                          className={`truncate ${
                            isTvMode ? 'text-base sm:text-[17px]' : 'text-sm sm:text-[15px]'
                          }`}
                        >
                          {ch.name}
                        </span>
                        {ch.locked && (
                          <Lock
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#052c3d]' : 'text-amber-300'
                            }`}
                          />
                        )}
                      </div>

                      {isFav && (
                        <Star
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? 'text-[#052c3d] fill-[#facc15]'
                              : 'text-[#facc15] fill-[#facc15]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}

                {hasMoreChannels && (
                  <div className="p-3">
                    <button
                      type="button"
                      data-tv-load-more="true"
                      onClick={() =>
                        setVisibleLimit((prev) => Math.min(prev + 80, filteredChannels.length))
                      }
                      className="w-full h-11 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-sm font-bold text-sky-200 cursor-pointer font-mono-nums"
                    >
                      +{Math.min(80, filteredChannels.length - visibleLimit)} ({visibleLimit}/
                      {filteredChannels.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {isTvMode && filteredChannels.length > 6 && (
            <div className="shrink-0 grid grid-cols-2 border-t border-white/[0.12] bg-[#0a1426]">
              <button
                type="button"
                onClick={() => scrollPane(chListRef, -340, true)}
                className="h-11 flex items-center justify-center gap-1.5 text-sm font-bold text-slate-100 hover:bg-white/10 border-e border-white/10 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5 text-[#00b8f0]" />
                {t.settings.tvScrollUp}
              </button>
              <button
                type="button"
                onClick={() => scrollPane(chListRef, 340, true)}
                className="h-11 flex items-center justify-center gap-1.5 text-sm font-bold text-slate-100 hover:bg-white/10 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5 text-[#00b8f0]" />
                {t.settings.tvScrollDown}
              </button>
            </div>
          )}
        </section>

        {/* COLUMN 3: Live Video Preview + Channel Info + Bottom Yellow Favourite Shortcut */}
        <section
          aria-label="Live Preview"
          className="flex-1 min-w-0 md:h-full flex flex-col justify-between p-3.5 sm:p-5 lg:p-6 order-1 md:order-3 md:overflow-y-auto"
        >
          <div className="space-y-4">
            {/* 16:9 Live Preview Player */}
            {activeChannel?.locked && !isPinSessionUnlocked ? (
              <div className="aspect-video w-full rounded-xl bg-[#071327] border border-amber-300/35 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <Lock className="w-9 h-9 text-amber-300" />
                <h2 className="text-lg font-bold text-white">{activeChannel.name}</h2>
                <p className="text-xs text-amber-100/80">{t.pin.subtitleWatch}</p>
                <button
                  type="button"
                  onClick={() => onRequestPinWatch(activeChannel)}
                  className="h-10 px-5 rounded-xl bg-amber-400 text-[#07194b] text-sm font-bold cursor-pointer"
                >
                  {t.pin.unlock}
                </button>
              </div>
            ) : (
              <VideoPlayer
                channel={activeChannel}
                vodMedia={null}
                useProxy={useProxy}
                autoProxyFallback={autoProxyFallback}
                fastZapMode={fastZapMode}
                onToggleProxy={onToggleProxy}
                onPrevChannel={() => onStepChannel(-1)}
                onNextChannel={() => onStepChannel(1)}
                screenMode={screenMode}
                onScreenModeChange={onScreenModeChange}
                qualityPreset={qualityPreset}
                onQualityPresetChange={(preset) => {
                  onQualityPresetChange(preset);
                  onSelectManualLevel(-1);
                }}
                onTelemetryChange={onTelemetryChange}
                onLevelsChange={onLevelsChange}
                selectedManualLevel={selectedManualLevel}
                onSelectManualLevel={onSelectManualLevel}
                channelNumberBuffer={channelNumberBuffer}
                isTvMode={isTvMode}
                onOpenChannelList={onOpenChannelListOverlay}
              />
            )}

            {/* Clean unboxed channel details */}
            {activeChannel && (
              <div className="space-y-3.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-nums text-sm font-bold text-[#5cd6ff] shrink-0">
                      {String(activeChannel.number).padStart(3, '0')}
                    </span>
                    <span className="text-white/30" aria-hidden="true">·</span>
                    <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                      {activeChannel.name}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300/85 truncate">
                    {translateCategory(activeChannel.group, language)}
                    {activeChannel.language
                      ? ` · ${translateChannelLang(activeChannel.language, language)}`
                      : ''}
                    {telemetry.resolution !== '—' ? ` · ${telemetry.resolution}` : ''}
                    <span className="hidden sm:inline text-slate-400">
                      {' '}· {t.live.clickAgainFullscreen}
                    </span>
                  </p>
                </div>

                {/* Essential TV Receiver Quick Actions (CH-, CH+, Fullscreen, Grid List) */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStepChannel(-1)}
                    className={`h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-[#00b8f0] text-white hover:text-[#03101e] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer`}
                  >
                    <ChevronDown className="w-4 h-4" />
                    <span className="font-mono-nums">CH-</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStepChannel(1)}
                    className="h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-[#00b8f0] text-white hover:text-[#03101e] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span className="font-mono-nums">CH+</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onScreenModeChange('fullscreen')}
                    className="h-11 px-4 rounded-xl bg-[#00b8f0] hover:bg-[#22c8fc] text-[#03101e] text-sm font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Maximize className="w-4 h-4" />
                    {t.live.fullscreen}
                  </button>

                  {isTvMode && (
                    <button
                      type="button"
                      onClick={onOpenChannelListOverlay}
                      className="h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-white text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <List className="w-4 h-4" />
                      {t.settings.tvModeListBtn}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onToggleProxy}
                    className={`h-11 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      useProxy
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {t.live.proxy}
                  </button>
                </div>

                {/* Compact Quality Segmented Bar */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.08]">
                  <span className="text-xs text-slate-300/80 me-1">{t.live.quality}</span>
                  {qualityOptions.map((q) => {
                    const isActive = selectedManualLevel === -1 && qualityPreset === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          onQualityPresetChange(q.id);
                          onSelectManualLevel(-1);
                        }}
                        className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#00b8f0] text-[#03101e]'
                            : 'bg-white/[0.06] hover:bg-white/[0.14] text-slate-200'
                        }`}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Iconic Yellow Remote Key Favourite Action (exact circled spot in reference photo!) */}
          {activeChannel && (
            <div className="pt-6 mt-auto flex items-center justify-end">
              <button
                type="button"
                onClick={() => onToggleFavorite(activeChannel)}
                className={`h-12 px-5 rounded-xl inline-flex items-center gap-3 text-sm sm:text-base font-bold transition-colors cursor-pointer ${
                  isActiveFavorite
                    ? 'bg-[#facc15]/18 text-[#fde047] border border-[#facc15]/50'
                    : 'bg-transparent hover:bg-white/[0.08] text-white border border-white/10'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-5 h-3.5 rounded-[4px] bg-[#facc15] shadow-sm inline-block shrink-0"
                />
                <span>
                  {isActiveFavorite ? t.live.favouritedLabel : t.live.favouriteBtn}
                </span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
