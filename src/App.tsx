import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Home,
  List,
  Lock,
  Maximize,
  Minimize2,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tv,
  Undo2,
  Zap,
} from 'lucide-react';
import { ChannelAvatar } from './components/ChannelAvatar';
import { ChannelGuideGrid } from './components/ChannelGuideGrid';
import { ChannelManagerModal } from './components/ChannelManagerModal';
import { ChannelSidebar } from './components/ChannelSidebar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HomeHub } from './components/HomeHub';
import { OfflineIndicator } from './components/PWAInstallButton';
import { registerBackgroundSyncCapabilities } from './hooks/usePWAInstall';
import {
  detectSmartTvBrowser,
  triggerTvNav,
  useTvSpatialNavigation,
} from './hooks/useTvSpatialNavigation';
import { PinPromptModal, type PinPurpose } from './components/PinPromptModal';
import { PlaylistModal } from './components/PlaylistModal';
import { PlaylistsView } from './components/PlaylistsView';
import { SettingsView } from './components/SettingsView';
import { MobileBottomNav, SmartTvHeader } from './components/SmartTvHeader';
import { TvBackground } from './components/TvBackground';
import { TvChannelOverlay } from './components/TvChannelOverlay';
import { MoviesView, SeriesView } from './components/VodBrowser';
import { VideoPlayer, prefetchStreamManifest } from './components/VideoPlayer';
import { VodPosterCard } from './components/VodPosterCard';
import { DEFAULT_CHANNELS } from './data/defaultChannels';
import { DEFAULT_MOVIES, DEFAULT_SERIES } from './data/vodCatalog';
import type {
  ActiveVodMedia,
  AppLanguage,
  AppSettings,
  AppView,
  Channel,
  ChannelOverride,
  MovieItem,
  PlayerTelemetry,
  PlaylistSource,
  PublicPack,
  QualityPreset,
  ScreenMode,
  SeriesEpisode,
  SeriesItem,
  StreamQualityLevel,
} from './types/iptv';
import { getDict, translateCategory, translateChannelLang } from './i18n/translations';
import { parseM3uPlaylistFull } from './utils/m3uParser';

const STORAGE_KEYS = {
  playlists: 'qaladze_iptv_playlists_v2',
  importedChannels: 'qaladze_iptv_channels_v2',
  importedMovies: 'qaladze_iptv_movies_v1',
  favorites: 'qaladze_iptv_favorites_v2',
  favoriteChannels: 'qaladze_iptv_favorite_channels_v2',
  vodFavorites: 'qaladze_iptv_vod_favorites_v1',
  activeChannelId: 'qaladze_iptv_active_channel_v2',
  useProxy: 'qaladze_iptv_use_proxy_v1',
  qualityPreset: 'qaladze_iptv_quality_preset_v2',
  settings: 'qaladze_iptv_settings_v1',
  channelOverrides: 'qaladze_iptv_channel_overrides_v1',
  channelOrder: 'qaladze_iptv_channel_order_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  language: 'ckb',
  defaultQuality: 'auto',
  autoProxyFallback: true,
  fastZapMode: true,
  clock24h: false,
  showQuickStrip: true,
  autoPlayNextEpisode: true,
  parentalPin: '0000',
  tvMode: 'auto',
};

const BUILTIN_PLAYLIST: PlaylistSource = {
  id: 'builtin',
  name: 'کەناڵە بنەڕەتییەکانی Qaladze_IPTV',
  type: 'builtin',
  channelCount: DEFAULT_CHANNELS.length,
  movieCount: DEFAULT_MOVIES.length,
  seriesCount: DEFAULT_SERIES.length,
  addedAt: 'بنەڕەتی',
};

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

function safeGetStorage(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = safeGetStorage(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readJsonWithFallback<T>(primaryKey: string, legacyKey: string, fallback: T): T {
  const primary = safeGetStorage(primaryKey);
  if (primary !== null) {
    try {
      return JSON.parse(primary) as T;
    } catch {
      return fallback;
    }
  }
  return readJson<T>(legacyKey, fallback);
}

function formatAddedDate(): string {
  try {
    return new Date().toLocaleDateString('ckb-IQ');
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

const DEFAULT_CHANNEL_URL_SET = new Set(DEFAULT_CHANNELS.map((ch) => ch.url.trim()));

function normalizeImportedChannels(items: Channel[]): Channel[] {
  const seenUrls = new Set(DEFAULT_CHANNEL_URL_SET);
  const normalized: Channel[] = [];
  let nextNum = DEFAULT_CHANNELS.length + 1;

  for (const ch of items) {
    const cleanUrl = (ch.url || '').trim();
    if (!cleanUrl || seenUrls.has(cleanUrl)) continue;
    seenUrls.add(cleanUrl);
    const sourceId =
      ch.sourceId || (ch.playlistId && ch.playlistId !== 'builtin' ? ch.playlistId : undefined);
    normalized.push({
      ...ch,
      url: cleanUrl,
      playlistId: 'builtin',
      sourceId,
      isCustom: true,
      number: nextNum++,
    });
  }

  return normalized;
}

function normalizeImportedMovies(items: MovieItem[]): MovieItem[] {
  return items.map((m) => ({
    ...m,
    playlistId: 'builtin',
    sourceId: m.sourceId || (m.playlistId && m.playlistId !== 'builtin' ? m.playlistId : undefined),
  }));
}

export default function App() {
  const [view, setView] = useState<AppView>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('view');
      const allowed: AppView[] = [
        'home',
        'live',
        'movies',
        'series',
        'playlists',
        'settings',
        'favorites',
      ];
      if (param && allowed.includes(param as AppView)) {
        return param as AppView;
      }
    } catch {
      // ignore
    }
    return 'home';
  });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const language: AppLanguage = settings.language || 'ckb';
  const t = getDict(language);

  const isDetectedTv = useMemo(() => detectSmartTvBrowser(), []);
  const isTvMode =
    settings.tvMode === 'on'
      ? true
      : settings.tvMode === 'off'
        ? false
        : isDetectedTv;

  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = t.htmlLang;
  }, [t.dir, t.htmlLang]);

  useEffect(() => {
    if (isTvMode) {
      document.documentElement.classList.add('tv-mode');
    } else {
      document.documentElement.classList.remove('tv-mode');
    }
  }, [isTvMode]);

  const qualityStripPresets: { id: QualityPreset; label: string }[] = useMemo(
    () => [
      { id: 'auto', label: t.live.qualityAuto },
      { id: 'full', label: t.live.qualityFull },
      { id: '4k', label: t.live.quality4k },
      { id: 'hd', label: t.live.qualityHd },
      { id: 'sd', label: t.live.qualitySd },
    ],
    [t.live.qualityAuto, t.live.qualityFull, t.live.quality4k, t.live.qualityHd, t.live.qualitySd]
  );

  const [customPlaylists, setCustomPlaylists] = useState<PlaylistSource[]>(() =>
    readJsonWithFallback<PlaylistSource[]>(STORAGE_KEYS.playlists, 'shasha_iptv_playlists_v1', [])
  );
  const [importedChannels, setImportedChannels] = useState<Channel[]>(() =>
    normalizeImportedChannels(
      readJsonWithFallback<Channel[]>(STORAGE_KEYS.importedChannels, 'shasha_iptv_channels_v1', [])
    )
  );
  const [importedMovies, setImportedMovies] = useState<MovieItem[]>(() =>
    normalizeImportedMovies(readJson<MovieItem[]>(STORAGE_KEYS.importedMovies, []))
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readJsonWithFallback<string[]>(STORAGE_KEYS.favorites, 'shasha_iptv_favorites_v1', [])
  );
  const [savedFavoriteChannels, setSavedFavoriteChannels] = useState<Channel[]>(() =>
    readJsonWithFallback<Channel[]>(
      STORAGE_KEYS.favoriteChannels,
      'shasha_iptv_favorite_channels_v1',
      []
    )
  );
  const [vodFavoriteIds, setVodFavoriteIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.vodFavorites, [])
  );
  const [channelOverrides, setChannelOverrides] = useState<Record<string, ChannelOverride>>(() =>
    readJson<Record<string, ChannelOverride>>(STORAGE_KEYS.channelOverrides, {})
  );
  const [channelOrder, setChannelOrder] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.channelOrder, [])
  );
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [isTvChannelListOpen, setIsTvChannelListOpen] = useState(false);
  const [isPinSessionUnlocked, setIsPinSessionUnlocked] = useState(false);
  const [pinPrompt, setPinPrompt] = useState<{
    open: boolean;
    purpose: PinPurpose;
    channelName?: string;
    onSuccess: () => void;
  }>({
    open: false,
    purpose: 'watch',
    onSuccess: () => undefined,
  });

  const [activeChannelId, setActiveChannelId] = useState<string | null>(() => {
    const saved =
      safeGetStorage(STORAGE_KEYS.activeChannelId) ||
      safeGetStorage('shasha_iptv_active_channel_v1');
    return saved || DEFAULT_CHANNELS[0]?.id || null;
  });

  const [activeVodMedia, setActiveVodMedia] = useState<ActiveVodMedia | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<MovieItem | null>(null);
  const [selectedSeries, setSelectedSeries] = useState<SeriesItem | null>(null);

  const [useProxy, setUseProxy] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.useProxy, false)
  );
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>(() =>
    readJson<QualityPreset>(STORAGE_KEYS.qualityPreset, settings.defaultQuality)
  );
  const [selectedManualLevel, setSelectedManualLevel] = useState<number>(-1);
  const [availableLevels, setAvailableLevels] = useState<StreamQualityLevel[]>([]);
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>({
    resolution: '—',
    bitrateKbps: null,
    tierLabel: '—',
    isLive: true,
    hasFullQuality: false,
    maxLevelLabel: '—',
    startupMs: null,
  });
  const [screenMode, setScreenMode] = useState<ScreenMode>('normal');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('هەموو');
  const [selectedLanguage, setSelectedLanguage] = useState('هەموو');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('all');
  const [channelNumberBuffer, setChannelNumberBuffer] = useState('');

  const digitTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const customPlaylistsRef = useRef(customPlaylists);
  const importedChannelsRef = useRef(importedChannels);

  useEffect(() => {
    customPlaylistsRef.current = customPlaylists;
  }, [customPlaylists]);

  useEffect(() => {
    importedChannelsRef.current = importedChannels;
  }, [importedChannels]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const hasMountedRef = useRef(false);

  // Persist state in localStorage (skip redundant initial mount serialization)
  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(customPlaylists));
    } catch {
      // ignore storage quota errors
    }
  }, [customPlaylists]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.importedChannels, JSON.stringify(importedChannels));
    } catch {
      // ignore storage quota errors
    }
  }, [importedChannels]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.importedMovies, JSON.stringify(importedMovies));
    } catch {
      // ignore storage quota errors
    }
  }, [importedMovies]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // ignore
    }
  }, [favoriteIds]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.favoriteChannels, JSON.stringify(savedFavoriteChannels));
    } catch {
      // ignore
    }
  }, [savedFavoriteChannels]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.vodFavorites, JSON.stringify(vodFavoriteIds));
    } catch {
      // ignore
    }
  }, [vodFavoriteIds]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (activeChannelId) {
      localStorage.setItem(STORAGE_KEYS.activeChannelId, activeChannelId);
    }
  }, [activeChannelId]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    localStorage.setItem(STORAGE_KEYS.useProxy, JSON.stringify(useProxy));
  }, [useProxy]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    localStorage.setItem(STORAGE_KEYS.qualityPreset, JSON.stringify(qualityPreset));
  }, [qualityPreset]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.channelOverrides, JSON.stringify(channelOverrides));
    } catch {
      // ignore
    }
  }, [channelOverrides]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.channelOrder, JSON.stringify(channelOrder));
    } catch {
      // ignore
    }
  }, [channelOrder]);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  const rawAllChannels = useMemo(
    () => [...DEFAULT_CHANNELS, ...importedChannels],
    [importedChannels]
  );

  const hasOverrides = useMemo(
    () => Object.keys(channelOverrides).length > 0,
    [channelOverrides]
  );

  // Apply custom edits (name, category, number, locked, hidden) & custom order
  const managedChannels = useMemo(() => {
    if (!hasOverrides && channelOrder.length === 0) return rawAllChannels;

    const withOverrides = hasOverrides
      ? rawAllChannels.map((ch) => {
          const ov = channelOverrides[ch.id];
          if (!ov) return ch;
          const isEdited = Boolean(ov.name || ov.group || ov.number !== undefined);
          return {
            ...ch,
            name: ov.name ?? ch.name,
            group: ov.group ?? ch.group,
            number: ov.number ?? ch.number,
            locked: Boolean(ov.locked),
            hidden: Boolean(ov.hidden),
            isEdited,
          };
        })
      : rawAllChannels;

    if (channelOrder.length === 0) return withOverrides;

    const orderMap = new Map<string, number>();
    channelOrder.forEach((id, index) => orderMap.set(id, index));

    return [...withOverrides].sort((a, b) => {
      const ia = orderMap.get(a.id);
      const ib = orderMap.get(b.id);
      if (ia !== undefined && ib !== undefined) return ia - ib;
      if (ia !== undefined) return -1;
      if (ib !== undefined) return 1;
      return 0;
    });
  }, [rawAllChannels, hasOverrides, channelOverrides, channelOrder]);

  const allChannels = useMemo(
    () => (hasOverrides ? managedChannels.filter((ch) => !ch.hidden) : managedChannels),
    [managedChannels, hasOverrides]
  );

  const allMovies = useMemo(
    () => [...importedMovies, ...DEFAULT_MOVIES],
    [importedMovies]
  );

  const playlists = useMemo(() => {
    let builtinCount = 0;
    const sourceCounts = new Map<string, number>();
    for (let i = 0; i < allChannels.length; i++) {
      const ch = allChannels[i];
      if (ch.playlistId === 'builtin') builtinCount++;
      if (ch.sourceId) {
        sourceCounts.set(ch.sourceId, (sourceCounts.get(ch.sourceId) ?? 0) + 1);
      }
    }
    return [
      {
        ...BUILTIN_PLAYLIST,
        name: t.playlists.builtinPlaylistName,
        channelCount: builtinCount,
        movieCount: allMovies.length,
      },
      ...customPlaylists.map((pl) => ({
        ...pl,
        channelCount: sourceCounts.get(pl.id) ?? 0,
      })),
    ];
  }, [allChannels, allMovies.length, customPlaylists, t.playlists.builtinPlaylistName]);

  const favoritesSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const vodFavoritesSet = useMemo(() => new Set(vodFavoriteIds), [vodFavoriteIds]);

  const playlistFilteredChannels = useMemo(() => {
    if (selectedPlaylistId === 'all') return allChannels;
    return allChannels.filter(
      (ch) => ch.playlistId === selectedPlaylistId || ch.sourceId === selectedPlaylistId
    );
  }, [allChannels, selectedPlaylistId]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    let favCount = 0;
    playlistFilteredChannels.forEach((ch) => {
      const grp = ch.group || 'گشتی';
      counts.set(grp, (counts.get(grp) ?? 0) + 1);
      if (favoritesSet.has(ch.id)) favCount++;
    });
    const list = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        const ai = CATEGORY_ORDER.indexOf(a.name);
        const bi = CATEGORY_ORDER.indexOf(b.name);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return b.count - a.count;
      });
    return [
      { name: 'هەموو', count: playlistFilteredChannels.length },
      ...(favCount > 0 ? [{ name: 'دڵخوازەکان', count: favCount }] : []),
      ...list,
    ];
  }, [playlistFilteredChannels, favoritesSet]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    playlistFilteredChannels.forEach((ch) => {
      if (ch.language) set.add(ch.language);
    });
    return ['هەموو', ...Array.from(set)];
  }, [playlistFilteredChannels]);

  const activeChannel = useMemo(
    () => allChannels.find((ch) => ch.id === activeChannelId) ?? allChannels[0] ?? null,
    [allChannels, activeChannelId]
  );

  const favoriteChannels = useMemo(() => {
    if (favoriteIds.length === 0) return [];
    const byId = new Map<string, Channel>();
    allChannels.forEach((ch) => byId.set(ch.id, ch));
    savedFavoriteChannels.forEach((ch) => {
      if (!byId.has(ch.id)) byId.set(ch.id, ch);
    });
    return favoriteIds
      .map((id) => byId.get(id))
      .filter((ch): ch is Channel => Boolean(ch));
  }, [allChannels, favoriteIds, savedFavoriteChannels]);

  const favoriteMovies = useMemo(
    () => allMovies.filter((m) => vodFavoritesSet.has(m.id)),
    [allMovies, vodFavoritesSet]
  );

  const favoriteSeries = useMemo(
    () => DEFAULT_SERIES.filter((s) => vodFavoritesSet.has(s.id)),
    [vodFavoritesSet]
  );

  const totalFavoriteCount = favoriteChannels.length + favoriteMovies.length + favoriteSeries.length;

  const quickStripChannels = useMemo(() => {
    const kurdish: Channel[] = [];
    for (let i = 0; i < allChannels.length && kurdish.length < 12; i++) {
      if (allChannels[i].language === 'کوردی') {
        kurdish.push(allChannels[i]);
      }
    }
    return kurdish.length > 0 ? kurdish : allChannels.slice(0, 12);
  }, [allChannels]);

  const parentalPin = settings.parentalPin && /^\d{4}$/.test(settings.parentalPin)
    ? settings.parentalPin
    : '0000';

  const requestPinUnlock = useCallback(
    (purpose: PinPurpose, onSuccess: () => void, channelName?: string) => {
      setPinPrompt({
        open: true,
        purpose,
        channelName,
        onSuccess: () => {
          setIsPinSessionUnlocked(true);
          setPinPrompt((prev) => ({ ...prev, open: false }));
          onSuccess();
        },
      });
    },
    []
  );

  const handleSelectChannel = useCallback(
    (channel: Channel) => {
      const openChannel = () => {
        setActiveVodMedia(null);
        setActiveChannelId(channel.id);
        setSelectedManualLevel(-1);
        setView('live');
        if (screenMode === 'mini') {
          setScreenMode('normal');
        }
      };

      if (channel.locked && !isPinSessionUnlocked) {
        requestPinUnlock('watch', openChannel, channel.name);
        return;
      }
      openChannel();
    },
    [screenMode, isPinSessionUnlocked, requestPinUnlock]
  );

  const handleMoveChannel = useCallback(
    (channelId: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
      const ids = managedChannels.map((c) => c.id);
      const idx = ids.indexOf(channelId);
      if (idx === -1) return;
      const next = [...ids];
      if (direction === 'up' && idx > 0) {
        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      } else if (direction === 'down' && idx < next.length - 1) {
        [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      } else if (direction === 'top' && idx > 0) {
        const [item] = next.splice(idx, 1);
        next.unshift(item);
      } else if (direction === 'bottom' && idx < next.length - 1) {
        const [item] = next.splice(idx, 1);
        next.push(item);
      } else {
        return;
      }
      setChannelOrder(next);
    },
    [managedChannels]
  );

  const handleReorderChannels = useCallback(
    (draggedId: string, targetId: string) => {
      const ids = managedChannels.map((c) => c.id);
      const from = ids.indexOf(draggedId);
      const to = ids.indexOf(targetId);
      if (from === -1 || to === -1 || from === to) return;
      const next = [...ids];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      setChannelOrder(next);
    },
    [managedChannels]
  );

  const handleEditChannel = useCallback(
    (channelId: string, patch: { name: string; group: string; number: number }) => {
      setChannelOverrides((prev) => ({
        ...prev,
        [channelId]: {
          ...prev[channelId],
          name: patch.name,
          group: patch.group,
          number: patch.number,
        },
      }));
      showToast(t.channelManager.toastSaved);
    },
    [showToast, t.channelManager.toastSaved]
  );

  const handleToggleLock = useCallback(
    (channel: Channel) => {
      if (channel.locked) {
        const doUnlock = () => {
          setChannelOverrides((prev) => ({
            ...prev,
            [channel.id]: { ...prev[channel.id], locked: false },
          }));
          showToast(t.channelManager.toastUnlocked);
        };
        if (isPinSessionUnlocked) {
          doUnlock();
        } else {
          requestPinUnlock('unlock', doUnlock, channel.name);
        }
      } else {
        setChannelOverrides((prev) => ({
          ...prev,
          [channel.id]: { ...prev[channel.id], locked: true },
        }));
        showToast(t.channelManager.toastLocked);
      }
    },
    [
      isPinSessionUnlocked,
      requestPinUnlock,
      showToast,
      t.channelManager.toastLocked,
      t.channelManager.toastUnlocked,
    ]
  );

  const handleToggleHide = useCallback(
    (channel: Channel) => {
      const nextHidden = !channel.hidden;
      setChannelOverrides((prev) => ({
        ...prev,
        [channel.id]: { ...prev[channel.id], hidden: nextHidden },
      }));
      showToast(nextHidden ? t.channelManager.toastHidden : t.channelManager.toastUnhidden);
    },
    [showToast, t.channelManager.toastHidden, t.channelManager.toastUnhidden]
  );

  const handleResetSingleChannel = useCallback(
    (channelId: string) => {
      setChannelOverrides((prev) => {
        const copy = { ...prev };
        delete copy[channelId];
        return copy;
      });
      showToast(t.channelManager.toastResetChannel);
    },
    [showToast, t.channelManager.toastResetChannel]
  );

  const handleRenumberAll = useCallback(() => {
    setChannelOverrides((prev) => {
      const next = { ...prev };
      managedChannels.forEach((ch, idx) => {
        next[ch.id] = { ...next[ch.id], number: idx + 1 };
      });
      return next;
    });
    showToast(t.channelManager.toastRenumbered);
  }, [managedChannels, showToast, t.channelManager.toastRenumbered]);

  const handleResetAllChannelChanges = useCallback(() => {
    setChannelOverrides({});
    setChannelOrder([]);
    showToast(t.channelManager.toastResetAll);
  }, [showToast, t.channelManager.toastResetAll]);

  const handleUpdatePin = useCallback(
    (newPin: string) => {
      setSettings((prev) => ({ ...prev, parentalPin: newPin }));
      setIsPinSessionUnlocked(true);
      showToast(t.channelManager.toastPinUpdated);
    },
    [showToast, t.channelManager.toastPinUpdated]
  );

  const handlePrefetchChannel = useCallback((channel: Channel) => {
    prefetchStreamManifest(channel.url);
  }, []);

  const handleToggleFavorite = useCallback(
    (channel: Channel) => {
      setFavoriteIds((prev) => {
        if (prev.includes(channel.id)) {
          showToast(`${channel.name} ${t.toasts.removedFav}`);
          setSavedFavoriteChannels((old) => old.filter((c) => c.id !== channel.id));
          return prev.filter((id) => id !== channel.id);
        }
        showToast(`${channel.name} ${t.toasts.addedFav}`);
        setSavedFavoriteChannels((old) =>
          old.some((c) => c.id === channel.id) ? old : [channel, ...old]
        );
        return [channel.id, ...prev];
      });
    },
    [showToast, t.toasts.addedFav, t.toasts.removedFav]
  );

  const handleToggleVodFavorite = useCallback(
    (id: string, label: string) => {
      setVodFavoriteIds((prev) => {
        if (prev.includes(id)) {
          showToast(`${label} ${t.toasts.removedFav}`);
          return prev.filter((x) => x !== id);
        }
        showToast(`${label} ${t.toasts.addedFav}`);
        return [id, ...prev];
      });
    },
    [showToast, t.toasts.addedFav, t.toasts.removedFav]
  );

  const handleClearFavorites = useCallback(() => {
    setFavoriteIds([]);
    setSavedFavoriteChannels([]);
    setVodFavoriteIds([]);
    showToast(t.toasts.clearedFavs);
  }, [showToast, t.toasts.clearedFavs]);

  const handleStepChannel = useCallback(
    (delta: number) => {
      if (allChannels.length === 0) return;
      const idx = allChannels.findIndex((c) => c.id === activeChannel?.id);
      const nextIdx = (idx + delta + allChannels.length) % allChannels.length;
      const target = allChannels[nextIdx];
      if (target) {
        setActiveVodMedia(null);
        setActiveChannelId(target.id);
        setSelectedManualLevel(-1);
      }
    },
    [activeChannel?.id, allChannels]
  );

  const handlePlayMovie = useCallback((movie: MovieItem) => {
    setSelectedMovie(null);
    setActiveVodMedia({
      id: movie.id,
      kind: 'movie',
      title: movie.title,
      subtitle: `${movie.subtitle ?? movie.genre} · ${movie.year} · ${movie.duration}`,
      streamUrl: movie.streamUrl,
      quality: movie.quality,
    });
    setSelectedManualLevel(-1);
    setScreenMode('normal');
  }, []);

  const handlePlayEpisode = useCallback(
    (series: SeriesItem, seasonNumber: number, episode: SeriesEpisode) => {
      setSelectedSeries(null);
      const season = series.seasons.find((s) => s.number === seasonNumber);
      let nextEpisode: ActiveVodMedia['nextEpisode'];
      if (season) {
        const epIdx = season.episodes.findIndex((e) => e.id === episode.id);
        if (epIdx !== -1 && epIdx + 1 < season.episodes.length) {
          nextEpisode = {
            seriesId: series.id,
            seasonNumber,
            episode: season.episodes[epIdx + 1],
            seriesTitle: series.title,
          };
        } else {
          const nextSeason = series.seasons.find((s) => s.number === seasonNumber + 1);
          if (nextSeason && nextSeason.episodes.length > 0) {
            nextEpisode = {
              seriesId: series.id,
              seasonNumber: nextSeason.number,
              episode: nextSeason.episodes[0],
              seriesTitle: series.title,
            };
          }
        }
      }

      setActiveVodMedia({
        id: episode.id,
        kind: 'episode',
        title: `${series.title} — ${episode.title}`,
        subtitle: `وەرز ${seasonNumber} · ئەڵقە ${episode.number} · ${episode.duration}`,
        streamUrl: episode.streamUrl,
        quality: series.quality,
        seriesId: series.id,
        nextEpisode,
      });
      setSelectedManualLevel(-1);
      setScreenMode('normal');
    },
    []
  );

  const handlePlayNextEpisode = useCallback(() => {
    const next = activeVodMedia?.nextEpisode;
    if (!next) return;
    const series = DEFAULT_SERIES.find((s) => s.id === next.seriesId);
    if (!series) return;
    handlePlayEpisode(series, next.seasonNumber, next.episode);
  }, [activeVodMedia?.nextEpisode, handlePlayEpisode]);

  const handleImportM3uContent = useCallback(
    (name: string, content: string, type: 'url' | 'file', url?: string) => {
      const existingSource = url
        ? customPlaylistsRef.current.find((p) => p.url === url)
        : undefined;
      const sourceId =
        existingSource?.id || `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const { channels: parsedChannels, movies: parsedMovies } = parseM3uPlaylistFull(
        content,
        sourceId,
        DEFAULT_CHANNELS.length + 1
      );

      if (parsedChannels.length === 0 && parsedMovies.length === 0) {
        throw new Error('هیچ کەناڵ یان فیلمێکی دروست لەم لیستەدا نەدۆزرایەوە.');
      }

      const remainingImported = existingSource
        ? importedChannelsRef.current.filter(
            (ch) => ch.sourceId !== existingSource.id && ch.playlistId !== existingSource.id
          )
        : importedChannelsRef.current;

      const existingUrlSet = new Set([
        ...DEFAULT_CHANNEL_URL_SET,
        ...remainingImported.map((ch) => ch.url.trim()),
      ]);

      const mergedNewChannels: Channel[] = [];
      let nextNum = DEFAULT_CHANNELS.length + remainingImported.length + 1;
      for (const ch of parsedChannels) {
        const cleanUrl = ch.url.trim();
        if (!cleanUrl || existingUrlSet.has(cleanUrl)) continue;
        existingUrlSet.add(cleanUrl);
        mergedNewChannels.push({
          ...ch,
          url: cleanUrl,
          number: nextNum++,
          playlistId: 'builtin',
          sourceId,
          isCustom: true,
        });
      }

      const mergedMovies: MovieItem[] = parsedMovies.map((m) => ({
        ...m,
        playlistId: 'builtin',
        sourceId,
      }));

      const nextImported = normalizeImportedChannels([...remainingImported, ...mergedNewChannels]);
      importedChannelsRef.current = nextImported;
      setImportedChannels(nextImported);

      const source: PlaylistSource = {
        id: sourceId,
        name,
        url,
        type,
        channelCount: mergedNewChannels.length,
        movieCount: mergedMovies.length,
        addedAt: formatAddedDate(),
      };

      const nextPlaylists = [
        source,
        ...customPlaylistsRef.current.filter(
          (p) => p.id !== sourceId && (!url || p.url !== url)
        ),
      ];
      customPlaylistsRef.current = nextPlaylists;
      setCustomPlaylists(nextPlaylists);

      if (mergedMovies.length > 0 || existingSource) {
        setImportedMovies((prev) => {
          const cleaned = existingSource
            ? prev.filter(
                (m) => m.sourceId !== existingSource.id && m.playlistId !== existingSource.id
              )
            : prev;
          return [...mergedMovies, ...cleaned];
        });
      }

      if (mergedNewChannels.length > 0) {
        setActiveChannelId(mergedNewChannels[0].id);
        setSelectedPlaylistId('builtin');
      }

      showToast(
        `${name} → ${t.playlists.builtinPlaylistName} (+${mergedNewChannels.length} ${t.live.channelsWord}${
          mergedMovies.length > 0 ? ` · ${mergedMovies.length} ${t.vod.moviesCountWord}` : ''
        })`
      );
    },
    [showToast, t.live.channelsWord, t.playlists.builtinPlaylistName, t.vod.moviesCountWord]
  );

  const handleImportUrl = useCallback(
    async (name: string, url: string) => {
      const trimmedUrl = url.trim();
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(trimmedUrl);
      } catch {
        throw new Error(t.toasts.invalidUrlContent);
      }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error(t.toasts.invalidUrlContent);
      }

      const isValidM3u = (text: string) => {
        const sample = text.trim();
        if (!sample) return false;
        const head = sample.slice(0, 120).toLowerCase();
        if (head.startsWith('<!doctype') || head.startsWith('<html')) return false;
        return sample.includes('#EXTM3U') || sample.includes('#EXTINF') || sample.includes('http');
      };

      let content = '';
      let lastError = t.toasts.fetchFailed;

      const fetchWithTimeout = async (target: string, ms: number) => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), ms);
        try {
          return await fetch(target, { signal: controller.signal });
        } finally {
          window.clearTimeout(timer);
        }
      };

      // 1) Try server/serverless proxy first (handles non-CORS playlists)
      try {
        const res = await fetchWithTimeout(
          `/api/fetch-playlist?url=${encodeURIComponent(parsedUrl.toString())}`,
          15000
        );
        const contentType = (res.headers.get('content-type') || '').toLowerCase();

        if (res.ok && !contentType.includes('text/html')) {
          if (contentType.includes('application/json')) {
            const data = (await res.json().catch(() => ({}))) as {
              content?: string;
              error?: string;
            };
            if (data.content && isValidM3u(data.content)) {
              content = data.content;
            } else if (data.error) {
              lastError = data.error;
            }
          } else {
            const text = await res.text();
            if (isValidM3u(text)) {
              content = text;
            }
          }
        } else if (!res.ok && contentType.includes('application/json')) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          if (errData.error) lastError = errData.error;
        }
      } catch {
        // Ignore proxy failure and try direct fetch fallback below
      }

      // 2) Fallback: pure CORS-simple GET (no custom headers -> avoids OPTIONS preflight on iOS Safari / iptv-org)
      if (!content) {
        try {
          const directRes = await fetchWithTimeout(parsedUrl.toString(), 15000);
          if (directRes.ok) {
            const directText = await directRes.text();
            if (isValidM3u(directText)) {
              content = directText;
            } else {
              lastError = t.toasts.invalidUrlContent;
            }
          }
        } catch {
          // Keep lastError
        }
      }

      if (!content) {
        throw new Error(lastError);
      }

      handleImportM3uContent(name, content, 'url', parsedUrl.toString());
    },
    [handleImportM3uContent, t.toasts.fetchFailed, t.toasts.invalidUrlContent]
  );

  const handleLoadPack = useCallback(
    async (pack: PublicPack) => {
      await handleImportUrl(pack.title, pack.url);
    },
    [handleImportUrl]
  );

  const handleAddSingleChannel = useCallback(
    (input: { name: string; url: string; group: string; logo?: string }) => {
      const sourceId = 'custom-single';
      const newChannel: Channel = {
        id: `custom-${Date.now()}`,
        number: DEFAULT_CHANNELS.length + importedChannelsRef.current.length + 1,
        name: input.name,
        url: input.url.trim(),
        group: input.group,
        logo: input.logo,
        language: input.group === 'کوردی' ? 'کوردی' : undefined,
        isCustom: true,
        playlistId: 'builtin',
        sourceId,
      };
      const nextImported = normalizeImportedChannels([...importedChannelsRef.current, newChannel]);
      importedChannelsRef.current = nextImported;
      setImportedChannels(nextImported);

      setCustomPlaylists((prev) => {
        const exists = prev.find((p) => p.id === sourceId);
        if (exists) {
          return prev.map((p) =>
            p.id === sourceId ? { ...p, channelCount: p.channelCount + 1 } : p
          );
        }
        return [
          {
            id: sourceId,
            name: 'کەناڵە تایبەتەکانی من',
            type: 'custom',
            channelCount: 1,
            addedAt: formatAddedDate(),
          },
          ...prev,
        ];
      });
      setActiveVodMedia(null);
      setActiveChannelId(newChannel.id);
      setSelectedPlaylistId('builtin');
      setView('live');
      showToast(`${newChannel.name} → ${t.playlists.builtinPlaylistName}`);
    },
    [showToast, t.playlists.builtinPlaylistName]
  );

  const handleRemovePlaylist = useCallback(
    (id: string) => {
      setCustomPlaylists((prev) => prev.filter((p) => p.id !== id));
      setImportedChannels((prev) => {
        const next = normalizeImportedChannels(
          prev.filter((ch) => ch.playlistId !== id && ch.sourceId !== id)
        );
        importedChannelsRef.current = next;
        return next;
      });
      setImportedMovies((prev) =>
        prev.filter((m) => m.playlistId !== id && m.sourceId !== id)
      );
      if (selectedPlaylistId === id) setSelectedPlaylistId('all');
      showToast(t.toasts.playlistRemoved);
    },
    [selectedPlaylistId, showToast, t.toasts.playlistRemoved]
  );

  const handleResetPlaylists = useCallback(() => {
    setCustomPlaylists([]);
    setImportedChannels([]);
    setImportedMovies([]);
    setSelectedPlaylistId('all');
    showToast(t.toasts.playlistsReset);
  }, [showToast, t.toasts.playlistsReset]);

  const handleDeleteCustomChannel = useCallback(
    (channelId: string) => {
      setImportedChannels((prev) => prev.filter((ch) => ch.id !== channelId));
      setFavoriteIds((prev) => prev.filter((id) => id !== channelId));
      setSavedFavoriteChannels((prev) => prev.filter((ch) => ch.id !== channelId));
      showToast(t.toasts.channelDeleted);
    },
    [showToast, t.toasts.channelDeleted]
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (patch.defaultQuality) {
          setQualityPreset(patch.defaultQuality);
        }
        return next;
      });
      if (patch.language) {
        showToast(getDict(patch.language).toasts.languageChanged);
      }
    },
    [showToast]
  );

  const handleLanguageChange = useCallback(
    (nextLang: AppLanguage) => {
      handleUpdateSettings({ language: nextLang });
    },
    [handleUpdateSettings]
  );

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setQualityPreset(DEFAULT_SETTINGS.defaultQuality);
    showToast(getDict(DEFAULT_SETTINGS.language).toasts.settingsReset);
  }, [showToast]);

  const handleRefresh = useCallback(() => {
    if (activeChannel) {
      prefetchStreamManifest(activeChannel.url);
    }
    showToast(t.toasts.refreshed);
  }, [activeChannel, showToast, t.toasts.refreshed]);

  const handleNavigate = useCallback(
    (target: AppView) => {
      if (target !== 'live' && activeVodMedia) {
        setActiveVodMedia(null);
      }
      setView(target);
    },
    [activeVodMedia]
  );

  // Register Service Worker background sync lazily after startup paint
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void registerBackgroundSyncCapabilities();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [customPlaylists.length]);

  useEffect(() => {
    const extractHttpUrl = (raw: string): string | null => {
      const cleaned = raw.trim().replace(/^web\+(qaladze|iptv):\/\//i, '');
      const match = cleaned.match(/https?:\/\/[^\s"'<>]+/i);
      if (!match) return null;
      try {
        const parsed = new URL(match[0]);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return parsed.toString();
        }
      } catch {
        // invalid URL
      }
      return null;
    };

    try {
      const params = new URLSearchParams(window.location.search);
      const importParam = params.get('import');
      const sharedUrl = params.get('url');
      const sharedText = params.get('text');
      const sharedTitle = params.get('title')?.trim() || 'Shared IPTV List';

      const candidateUrl =
        (importParam && extractHttpUrl(importParam)) ||
        (sharedUrl && extractHttpUrl(sharedUrl)) ||
        (sharedText && extractHttpUrl(sharedText));

      if (candidateUrl) {
        window.history.replaceState({}, '', window.location.pathname);
        void handleImportUrl(sharedTitle, candidateUrl)
          .then(() => setView('live'))
          .catch((err) => {
            showToast(err instanceof Error ? err.message : t.toasts.fetchFailed);
          });
      } else if (sharedText && (sharedText.includes('#EXTM3U') || sharedText.includes('#EXTINF'))) {
        window.history.replaceState({}, '', window.location.pathname);
        try {
          handleImportM3uContent(sharedTitle, sharedText, 'file');
          setView('live');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t.toasts.invalidUrlContent);
        }
      }
    } catch {
      // ignore invalid query params
    }

    interface LaunchParams {
      files?: Array<{ getFile: () => Promise<File> }>;
    }
    interface LaunchQueue {
      setConsumer: (consumer: (params: LaunchParams) => void | Promise<void>) => void;
    }
    const winWithLaunch = window as Window & { launchQueue?: LaunchQueue };
    if (winWithLaunch.launchQueue?.setConsumer) {
      winWithLaunch.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams.files || launchParams.files.length === 0) return;
        for (const handle of launchParams.files) {
          try {
            const file = await handle.getFile();
            const text = await file.text();
            const cleanName = file.name.replace(/\.(m3u8?|txt)$/i, '') || 'M3U Playlist';
            handleImportM3uContent(cleanName, text, 'file');
            setView('live');
          } catch (err) {
            showToast(err instanceof Error ? err.message : t.toasts.invalidUrlContent);
          }
        }
      });
    }
  }, [
    handleImportM3uContent,
    handleImportUrl,
    showToast,
    t.toasts.fetchFailed,
    t.toasts.invalidUrlContent,
  ]);

  // Global keyboard / TV remote shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const rawKey = typeof e.key === 'string' ? e.key : '';
      const lowerKey = rawKey.toLowerCase();
      const keyCode = e.keyCode || 0;

      if ((e.ctrlKey || e.metaKey) && lowerKey === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        return;
      }

      if (isTyping) return;

      if (rawKey === '/') {
        e.preventDefault();
        setIsSearchOpen(true);
        return;
      }

      if (
        rawKey === 'Escape' ||
        rawKey === 'GoBack' ||
        rawKey === 'BrowserBack' ||
        keyCode === 27 ||
        keyCode === 461 ||
        keyCode === 10009
      ) {
        if (pinPrompt.open) {
          setPinPrompt((prev) => ({ ...prev, open: false }));
        } else if (isTvChannelListOpen) {
          setIsTvChannelListOpen(false);
        } else if (isManagerOpen) {
          setIsManagerOpen(false);
        } else if (isSearchOpen) {
          setIsSearchOpen(false);
        } else if (isAddModalOpen) {
          setIsAddModalOpen(false);
        } else if (selectedMovie) {
          setSelectedMovie(null);
        } else if (selectedSeries) {
          setSelectedSeries(null);
        } else if (activeVodMedia) {
          setActiveVodMedia(null);
        } else if (screenMode === 'fullscreen') {
          setScreenMode('normal');
        } else if (view !== 'home') {
          setView('home');
        }
        return;
      }

      const digitFromKey = /^[0-9]$/.test(rawKey)
        ? rawKey
        : keyCode >= 48 && keyCode <= 57
          ? String(keyCode - 48)
          : keyCode >= 96 && keyCode <= 105
            ? String(keyCode - 96)
            : '';

      // Direct 0-9 channel jump on Live TV view
      if (view === 'live' && !activeVodMedia && !isManagerOpen && !pinPrompt.open && digitFromKey) {
        setChannelNumberBuffer((prev) => {
          const next = (prev + digitFromKey).slice(0, 3);
          if (digitTimerRef.current) window.clearTimeout(digitTimerRef.current);
          digitTimerRef.current = window.setTimeout(() => {
            const num = parseInt(next, 10);
            const found = allChannels.find((ch) => ch.number === num);
            if (found) {
              handleSelectChannel(found);
              showToast(`${t.live.channelWord} ${found.number}: ${found.name}`);
            } else {
              showToast(`${t.live.channelWord} #${num} ${t.toasts.channelNotFound}`);
            }
            setChannelNumberBuffer('');
          }, 700);
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeVodMedia,
    allChannels,
    handleSelectChannel,
    isAddModalOpen,
    isManagerOpen,
    isSearchOpen,
    isTvChannelListOpen,
    pinPrompt.open,
    screenMode,
    selectedMovie,
    selectedSeries,
    showToast,
    t.live.channelWord,
    t.toasts.channelNotFound,
    view,
  ]);

  const handleToggleTvMode = useCallback(() => {
    setSettings((prev) => {
      const currentActive =
        prev.tvMode === 'on' ? true : prev.tvMode === 'off' ? false : isDetectedTv;
      const nextMode = currentActive ? 'off' : 'on';
      return { ...prev, tvMode: nextMode };
    });
  }, [isDetectedTv]);

  const handleTvBack = useCallback(() => {
    if (pinPrompt.open) {
      setPinPrompt((prev) => ({ ...prev, open: false }));
    } else if (isTvChannelListOpen) {
      setIsTvChannelListOpen(false);
    } else if (isManagerOpen) {
      setIsManagerOpen(false);
    } else if (isSearchOpen) {
      setIsSearchOpen(false);
    } else if (isAddModalOpen) {
      setIsAddModalOpen(false);
    } else if (selectedMovie) {
      setSelectedMovie(null);
    } else if (selectedSeries) {
      setSelectedSeries(null);
    } else if (activeVodMedia) {
      setActiveVodMedia(null);
    } else if (screenMode === 'fullscreen') {
      setScreenMode('normal');
    } else if (view !== 'home') {
      setView('home');
    }
  }, [
    activeVodMedia,
    isAddModalOpen,
    isManagerOpen,
    isSearchOpen,
    isTvChannelListOpen,
    pinPrompt.open,
    screenMode,
    selectedMovie,
    selectedSeries,
    view,
  ]);

  const isVodStageOpen = Boolean(activeVodMedia);
  const tvViewKey = `${view}:${isVodStageOpen ? 'vod' : ''}:${isTvChannelListOpen ? 'ch' : ''}:${isSearchOpen ? 's' : ''}:${isAddModalOpen ? 'a' : ''}:${isManagerOpen ? 'm' : ''}:${pinPrompt.open ? 'p' : ''}:${selectedMovie ? 'mv' : ''}:${selectedSeries ? 'sr' : ''}`;

  useTvSpatialNavigation({
    isTvMode,
    viewKey: tvViewKey,
    isFullscreen: screenMode === 'fullscreen' && !isTvChannelListOpen,
    onStepChannel: view === 'live' && !isVodStageOpen && !isTvChannelListOpen ? handleStepChannel : undefined,
  });

  const showFloatingMiniPlayer =
    (screenMode === 'mini' && (view !== 'live' || Boolean(activeVodMedia))) ||
    (screenMode === 'fullscreen' && view !== 'live' && !activeVodMedia);

  return (
    <div dir={t.dir} className="min-h-screen flex flex-col relative text-white selection:bg-blue-500/40">
      <TvBackground dimmed={view !== 'home' || isVodStageOpen} />

      <SmartTvHeader
        view={view}
        onNavigate={handleNavigate}
        onOpenSearch={() => setIsSearchOpen(true)}
        onRefresh={handleRefresh}
        favoriteCount={totalFavoriteCount}
        clock24h={settings.clock24h}
        language={language}
        onLanguageChange={handleLanguageChange}
        isTvMode={isTvMode}
        onToggleTvMode={handleToggleTvMode}
      />

      <main
        className={`relative flex-1 w-full mx-auto px-3 sm:px-6 lg:px-8 ${
          screenMode === 'fullscreen' ? 'z-[60]' : 'z-10'
        } ${
          view === 'home'
            ? 'max-w-[1520px] py-3 sm:py-6 flex flex-col justify-center'
            : 'max-w-[1560px] py-3 sm:py-6'
        }`}
      >
        {/* HOME SMART TV LAUNCHER */}
        {view === 'home' && !isVodStageOpen && (
          <HomeHub
            channels={allChannels}
            movies={allMovies}
            series={DEFAULT_SERIES}
            favoriteIds={favoritesSet}
            language={language}
            isTvMode={isTvMode}
            onNavigate={handleNavigate}
            onSelectChannel={handleSelectChannel}
            onSelectMovie={(movie) => {
              setSelectedMovie(movie);
              setView('movies');
            }}
            onSelectSeries={(ser) => {
              setSelectedSeries(ser);
              setView('series');
            }}
          />
        )}

        {/* LIVE TV: Channel list on the RIGHT (RTL first), Player on the LEFT */}
        {view === 'live' && !isVodStageOpen && (
          <div className="space-y-3.5 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-600/30 shrink-0">
                  <Tv className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0">
                  <h1 className="text-base sm:text-xl font-bold text-white truncate">{t.live.title}</h1>
                  <p className="text-[11px] sm:text-xs text-blue-200/70 truncate">
                    {t.live.subtitle} · <span className="font-mono-nums">{allChannels.length}</span> {t.live.channelsWord}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsManagerOpen(true)}
                  className="flex-1 sm:flex-initial h-9 px-3 sm:px-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-semibold text-sky-100 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  {t.channelManager.buttonLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex-1 sm:flex-initial h-9 px-3 sm:px-3.5 rounded-xl tv-glass hover:bg-white/12 text-xs font-semibold text-blue-100 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  {t.live.addChannelOrM3u}
                </button>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-stretch gap-5">
              {/* RIGHT side in RTL (order-1 on md+) */}
              <div
                className={`w-full ${
                  screenMode === 'theater'
                    ? 'hidden'
                    : isTvMode
                      ? 'md:w-[400px] lg:w-[450px] xl:w-[490px] shrink-0 order-2 md:order-1'
                      : 'md:w-[330px] lg:w-[370px] shrink-0 order-2 md:order-1'
                }`}
              >
                <ChannelSidebar
                  channels={playlistFilteredChannels}
                  activeChannelId={activeChannel?.id ?? null}
                  favorites={favoritesSet}
                  favoriteCount={favoriteChannels.length}
                  playlists={playlists}
                  selectedPlaylistId={selectedPlaylistId}
                  onSelectPlaylist={(id) => {
                    setSelectedPlaylistId(id);
                    setSelectedCategory('هەموو');
                    setSelectedLanguage('هەموو');
                  }}
                  onRemovePlaylist={handleRemovePlaylist}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  categories={categories}
                  selectedLanguage={selectedLanguage}
                  onSelectLanguage={setSelectedLanguage}
                  languages={languages}
                  language={language}
                  isTvMode={isTvMode}
                  onSelectChannel={handleSelectChannel}
                  onToggleFavorite={handleToggleFavorite}
                  onPrefetchChannel={handlePrefetchChannel}
                  onOpenManager={() => setIsManagerOpen(true)}
                />
              </div>

              {/* LEFT side in RTL (order-2 on md+) */}
              <div className="flex-1 min-w-0 order-1 md:order-2 space-y-4">
                {activeChannel?.locked && !isPinSessionUnlocked ? (
                  <div className="aspect-video w-full rounded-2xl tv-glass-strong border border-amber-300/30 flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <span className="w-16 h-16 rounded-3xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shadow-lg">
                      <Lock className="w-8 h-8" />
                    </span>
                    <div className="space-y-1">
                      <h2 className="text-lg sm:text-xl font-bold text-white">
                        {activeChannel.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-amber-100/80">
                        {t.pin.subtitleWatch}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        requestPinUnlock('watch', () => undefined, activeChannel.name)
                      }
                      className="h-10 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#07194b] text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
                    >
                      <Lock className="w-4 h-4" />
                      {t.pin.unlock}
                    </button>
                  </div>
                ) : (
                  <VideoPlayer
                    channel={activeChannel}
                    vodMedia={null}
                    useProxy={useProxy}
                    autoProxyFallback={settings.autoProxyFallback}
                    fastZapMode={settings.fastZapMode}
                    onToggleProxy={() => setUseProxy((p) => !p)}
                    onPrevChannel={() => handleStepChannel(-1)}
                    onNextChannel={() => handleStepChannel(1)}
                    screenMode={screenMode}
                    onScreenModeChange={setScreenMode}
                    qualityPreset={qualityPreset}
                    onQualityPresetChange={(preset) => {
                      setQualityPreset(preset);
                      setSelectedManualLevel(-1);
                    }}
                    onTelemetryChange={setTelemetry}
                    onLevelsChange={setAvailableLevels}
                    selectedManualLevel={selectedManualLevel}
                    onSelectManualLevel={setSelectedManualLevel}
                    channelNumberBuffer={channelNumberBuffer}
                    isTvMode={isTvMode}
                    onOpenChannelList={() => setIsTvChannelListOpen(true)}
                  />
                )}

                {/* Dedicated Satellite-Receiver Quick Zapper Bar (huge clickable targets for TV virtual mouse) */}
                {isTvMode && activeChannel && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleStepChannel(-1)}
                      className="h-14 px-3 rounded-2xl bg-[#071f59] hover:bg-sky-500 border-2 border-sky-300/50 text-white hover:text-[#03091e] text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <ChevronDown className="w-6 h-6 shrink-0" />
                      <span className="font-mono-nums">CH-</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStepChannel(1)}
                      className="h-14 px-3 rounded-2xl bg-[#071f59] hover:bg-sky-500 border-2 border-sky-300/50 text-white hover:text-[#03091e] text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <ChevronUp className="w-6 h-6 shrink-0" />
                      <span className="font-mono-nums">CH+</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsTvChannelListOpen(true)}
                      className="col-span-2 sm:col-span-1 h-14 px-3 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-amber-200 text-[#03091e] text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <List className="w-6 h-6 shrink-0" />
                      <span>{t.settings.tvModeListBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setScreenMode(screenMode === 'fullscreen' ? 'normal' : 'fullscreen')
                      }
                      className="h-14 px-3 rounded-2xl bg-[#0b2a75] hover:bg-blue-500 border-2 border-blue-300/45 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <Maximize className="w-5 h-5 shrink-0" />
                      <span className="truncate">{t.live.fullscreen}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(activeChannel)}
                      className={`h-14 px-3 rounded-2xl border-2 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                        favoritesSet.has(activeChannel.id)
                          ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                          : 'bg-[#071f59] hover:bg-[#0e2e7c] border-sky-300/40 text-white'
                      }`}
                    >
                      <Star
                        className={`w-5 h-5 shrink-0 ${
                          favoritesSet.has(activeChannel.id) ? 'fill-amber-300 text-amber-300' : ''
                        }`}
                      />
                      <span className="truncate">{t.live.favorite}</span>
                    </button>
                  </div>
                )}

                {/* Stream control & Full Quality bar */}
                {activeChannel && (
                  <div className="tv-glass rounded-2xl p-3 sm:p-4 space-y-3 border border-white/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ChannelAvatar name={activeChannel.name} logo={activeChannel.logo} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono-nums text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded-md shrink-0">
                              CH {String(activeChannel.number).padStart(3, '0')}
                            </span>
                            <h2 className="text-sm sm:text-lg font-bold text-white truncate">
                              {activeChannel.name}
                            </h2>
                          </div>
                          <p className="text-[11px] sm:text-xs text-blue-200/70 truncate mt-0.5">
                            {translateCategory(activeChannel.group, language)}
                            {activeChannel.language ? ` · ${translateChannelLang(activeChannel.language, language)}` : ''}
                            {activeChannel.country ? ` · ${activeChannel.country}` : ''}
                            {telemetry.resolution !== '—' ? ` · ${telemetry.resolution}` : ''}
                            {telemetry.startupMs !== null ? ` · ⚡ ${telemetry.startupMs}ms` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(activeChannel)}
                          className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                            favoritesSet.has(activeChannel.id)
                              ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                              : 'bg-white/8 hover:bg-white/14 border-white/15 text-blue-100'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 shrink-0 ${
                              favoritesSet.has(activeChannel.id) ? 'fill-amber-300 text-amber-300' : ''
                            }`}
                          />
                          {t.live.favorite}
                        </button>

                        <button
                          type="button"
                          onClick={() => setUseProxy((p) => !p)}
                          className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                            useProxy
                              ? 'bg-emerald-500/20 border-emerald-300/50 text-emerald-200'
                              : 'bg-white/8 hover:bg-white/14 border-white/15 text-blue-100'
                          }`}
                        >
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                          {t.live.proxy} {useProxy ? t.live.proxyOn : t.live.proxyOff}
                        </button>

                        <button
                          type="button"
                          onClick={() => setScreenMode(screenMode === 'mini' ? 'normal' : 'mini')}
                          className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                            screenMode === 'mini'
                              ? 'bg-blue-500/30 border-blue-300/60 text-white'
                              : 'bg-white/8 hover:bg-white/14 border-white/15 text-blue-100'
                          }`}
                        >
                          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                          {t.live.miniPlayer}
                        </button>

                        <button
                          type="button"
                          onClick={() => setScreenMode(screenMode === 'fullscreen' ? 'normal' : 'fullscreen')}
                          className="h-9 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Maximize className="w-3.5 h-3.5 shrink-0" />
                          {t.live.fullscreen}
                        </button>
                      </div>
                    </div>

                    {/* Quality selector strip including Full Quality */}
                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
                        <span className="text-xs font-semibold text-blue-200/80 me-1 shrink-0">{t.live.quality}</span>
                        {qualityStripPresets.map((preset) => {
                          const isActive = selectedManualLevel === -1 && qualityPreset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setQualityPreset(preset.id);
                                setSelectedManualLevel(-1);
                              }}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                isActive
                                  ? preset.id === 'full'
                                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25'
                                    : 'bg-blue-600 text-white'
                                  : 'bg-white/8 hover:bg-white/15 text-blue-100'
                              }`}
                            >
                              {preset.id === 'full' && <Sparkles className="w-3 h-3" />}
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-blue-200/75">
                        {telemetry.hasFullQuality ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-300/30 text-amber-200 font-semibold">
                            <Sparkles className="w-3 h-3" />
                            {t.live.fullAvailable} {telemetry.maxLevelLabel}
                          </span>
                        ) : availableLevels.length > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/8 text-blue-200">
                            {t.live.maxAvailable} {telemetry.maxLevelLabel}
                          </span>
                        ) : null}
                        {settings.fastZapMode && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <Zap className="w-3 h-3" />
                            {t.live.fastBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick switch channel strip */}
                {settings.showQuickStrip && quickStripChannels.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-blue-200/80 px-1">{t.live.quickStripTitle}</h3>
                    <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                      {quickStripChannels.map((ch) => {
                        const active = ch.id === activeChannel?.id;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => handleSelectChannel(ch)}
                            onMouseEnter={() => handlePrefetchChannel(ch)}
                            className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? 'bg-blue-600/40 border-blue-300/70 text-white'
                                : 'tv-glass border-white/10 hover:border-blue-300/40 text-blue-100'
                            }`}
                          >
                            <ChannelAvatar name={ch.name} logo={ch.logo} size="sm" />
                            <div className="text-start">
                              <p className="text-xs font-bold truncate max-w-[100px]">{ch.name}</p>
                              <p className="text-[10px] text-blue-200/60 font-mono-nums">
                                CH {ch.number}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MOVIES */}
        {view === 'movies' && !isVodStageOpen && (
          <MoviesView
            movies={allMovies}
            favoriteIds={vodFavoritesSet}
            language={language}
            onToggleFavoriteId={handleToggleVodFavorite}
            onPlayMovie={handlePlayMovie}
            selectedMovie={selectedMovie}
            onSelectMovie={setSelectedMovie}
          />
        )}

        {/* SERIES */}
        {view === 'series' && !isVodStageOpen && (
          <SeriesView
            seriesList={DEFAULT_SERIES}
            favoriteIds={vodFavoritesSet}
            language={language}
            onToggleFavoriteId={handleToggleVodFavorite}
            onPlayEpisode={handlePlayEpisode}
            selectedSeries={selectedSeries}
            onSelectSeries={setSelectedSeries}
          />
        )}

        {/* PLAYLISTS */}
        {view === 'playlists' && !isVodStageOpen && (
          <PlaylistsView
            playlists={playlists}
            channels={allChannels}
            movieCount={allMovies.length}
            language={language}
            onLoadPack={handleLoadPack}
            onRemovePlaylist={handleRemovePlaylist}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}

        {/* SETTINGS */}
        {view === 'settings' && !isVodStageOpen && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={handleResetSettings}
            onClearFavorites={handleClearFavorites}
            onResetPlaylists={handleResetPlaylists}
            favoriteCount={totalFavoriteCount}
            customPlaylistCount={customPlaylists.length}
            isTvModeActive={isTvMode}
          />
        )}

        {/* FAVORITES (Live channels + Movies + Series) */}
        {view === 'favorites' && !isVodStageOpen && (
          <div className="space-y-10">
            <ChannelGuideGrid
              title={t.favorites.title}
              subtitle={t.favorites.subtitle}
              channels={favoriteChannels}
              activeChannelId={activeChannel?.id ?? null}
              favorites={favoritesSet}
              isFavoritesView
              language={language}
              onWatchChannel={handleSelectChannel}
              onToggleFavorite={handleToggleFavorite}
              onDeleteCustomChannel={handleDeleteCustomChannel}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onBrowseChannels={() => setView('live')}
              onClearFavorites={favoriteChannels.length > 0 ? handleClearFavorites : undefined}
            />

            {(favoriteMovies.length > 0 || favoriteSeries.length > 0) && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold text-white border-b border-white/10 pb-3">
                  {t.favorites.vodTitle}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {favoriteMovies.map((movie) => (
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
                      isFavorite
                      onClick={() => {
                        setSelectedMovie(movie);
                        setView('movies');
                      }}
                    />
                  ))}
                  {favoriteSeries.map((ser) => (
                    <VodPosterCard
                      key={ser.id}
                      title={ser.title}
                      subtitle={ser.subtitle}
                      year={ser.year}
                      genre={ser.genre}
                      rating={ser.rating}
                      quality={ser.quality}
                      badgeText={`${ser.seasons.length} ${t.home.seasonsSuffix}`}
                      posterGradient={ser.posterGradient}
                      posterAccent={ser.posterAccent}
                      posterMotif={ser.posterMotif}
                      posterImage={ser.posterImage}
                      isFavorite
                      onClick={() => {
                        setSelectedSeries(ser);
                        setView('series');
                      }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* DEDICATED VOD CINEMA PLAYER STAGE */}
        {isVodStageOpen && activeVodMedia && (
          <div className="max-w-5xl mx-auto space-y-4">
            <VideoPlayer
              channel={null}
              vodMedia={activeVodMedia}
              onCloseVod={() => setActiveVodMedia(null)}
              onPlayNextEpisode={activeVodMedia.nextEpisode ? handlePlayNextEpisode : undefined}
              useProxy={useProxy}
              autoProxyFallback={settings.autoProxyFallback}
              fastZapMode={settings.fastZapMode}
              onToggleProxy={() => setUseProxy((p) => !p)}
              onPrevChannel={() => {}}
              onNextChannel={() => {}}
              screenMode={screenMode}
              onScreenModeChange={setScreenMode}
              qualityPreset={qualityPreset}
              onQualityPresetChange={(preset) => {
                setQualityPreset(preset);
                setSelectedManualLevel(-1);
              }}
              onTelemetryChange={setTelemetry}
              onLevelsChange={setAvailableLevels}
              selectedManualLevel={selectedManualLevel}
              onSelectManualLevel={setSelectedManualLevel}
            />

            <div className="tv-glass rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/10">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-white truncate">{activeVodMedia.title}</h2>
                <p className="text-xs text-blue-200/70 mt-0.5 truncate">{activeVodMedia.subtitle}</p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
                {qualityStripPresets.slice(0, 4).map((preset) => {
                  const active = qualityPreset === preset.id && selectedManualLevel === -1;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setQualityPreset(preset.id);
                        setSelectedManualLevel(-1);
                      }}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active ? 'bg-blue-600 text-white' : 'bg-white/8 hover:bg-white/15 text-blue-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setActiveVodMedia(null)}
                  className="h-8 sm:h-9 px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-xs font-bold text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.vod.closePlayer}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating mini player when browsing other tabs */}
      {showFloatingMiniPlayer && activeChannel && (!activeChannel.locked || isPinSessionUnlocked) && (
        <VideoPlayer
          channel={activeChannel}
          vodMedia={null}
          useProxy={useProxy}
          autoProxyFallback={settings.autoProxyFallback}
          fastZapMode={settings.fastZapMode}
          onToggleProxy={() => setUseProxy((p) => !p)}
          onPrevChannel={() => handleStepChannel(-1)}
          onNextChannel={() => handleStepChannel(1)}
          screenMode={screenMode}
          onScreenModeChange={setScreenMode}
          qualityPreset={qualityPreset}
          onQualityPresetChange={(preset) => {
            setQualityPreset(preset);
            setSelectedManualLevel(-1);
          }}
          selectedManualLevel={selectedManualLevel}
          onSelectManualLevel={setSelectedManualLevel}
        />
      )}

      {/* Minimal footer (extra bottom clearance on mobile for MobileBottomNav + Safari toolbar) */}
      <footer className="relative z-10 mt-auto border-t border-white/10 pt-4 pb-24 lg:pb-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1560px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-start text-xs text-blue-200/60">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <span className="font-bold text-white">Qaladze_IPTV</span>
            <span>·</span>
            <span>{t.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              className="hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              {t.playlists.refresh}
            </button>
            <span className="hidden sm:inline">{t.footer.shortcutHint}</span>
          </div>
        </div>
      </footer>

      {screenMode !== 'fullscreen' && !isTvMode && (
        <MobileBottomNav
          view={view}
          language={language}
          onNavigate={handleNavigate}
        />
      )}

      {screenMode !== 'fullscreen' && isTvMode && (
        <div
          data-tv-remote-bar="true"
          dir="ltr"
          className="fixed bottom-0 inset-x-0 z-40 bg-[#020a24]/97 border-t-2 border-sky-400/40 px-2 sm:px-4 py-2 flex items-center justify-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar shadow-2xl"
        >
          {view === 'live' && !isVodStageOpen && (
            <>
              <button
                type="button"
                data-tv-skip="true"
                onClick={() => handleStepChannel(-1)}
                className="h-12 px-3 sm:px-4 rounded-xl bg-[#0a2361] hover:bg-sky-500 border border-sky-300/50 text-white hover:text-[#020921] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5 text-amber-300" />
                <span className="font-mono-nums">CH-</span>
              </button>

              <button
                type="button"
                data-tv-skip="true"
                onClick={() => handleStepChannel(1)}
                className="h-12 px-3 sm:px-4 rounded-xl bg-[#0a2361] hover:bg-sky-500 border border-sky-300/50 text-white hover:text-[#020921] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5 text-amber-300" />
                <span className="font-mono-nums">CH+</span>
              </button>

              <button
                type="button"
                data-tv-skip="true"
                onClick={() => setIsTvChannelListOpen((v) => !v)}
                className="h-12 px-3 sm:px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border border-amber-200 text-[#020921] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <List className="w-5 h-5" />
                <span>{t.settings.tvModeListBtn}</span>
              </button>
            </>
          )}

          <button
            type="button"
            data-tv-skip="true"
            onClick={() => triggerTvNav('left')}
            aria-label="Left"
            className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/20 border border-sky-300/40 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            type="button"
            data-tv-skip="true"
            onClick={() => triggerTvNav('up')}
            aria-label="Up"
            className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/20 border border-sky-300/40 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronUp className="w-6 h-6" />
          </button>

          <button
            type="button"
            data-tv-skip="true"
            onClick={() => triggerTvNav('ok')}
            className="h-12 px-4 sm:px-5 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-200 text-[#020921] text-sm sm:text-base font-extrabold shrink-0 cursor-pointer"
          >
            OK
          </button>

          <button
            type="button"
            data-tv-skip="true"
            onClick={() => triggerTvNav('down')}
            aria-label="Down"
            className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/20 border border-sky-300/40 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <button
            type="button"
            data-tv-skip="true"
            onClick={() => triggerTvNav('right')}
            aria-label="Right"
            className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/20 border border-sky-300/40 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {view !== 'live' && (
            <button
              type="button"
              data-tv-skip="true"
              onClick={() => handleNavigate('home')}
              className="h-12 px-3 sm:px-4 rounded-xl bg-[#0a2361] hover:bg-sky-500 border border-sky-300/45 text-white hover:text-[#020921] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">{t.settings.tvHome}</span>
            </button>
          )}

          <button
            type="button"
            data-tv-skip="true"
            onClick={handleTvBack}
            className="h-12 px-3 sm:px-4 rounded-xl bg-rose-600/85 hover:bg-rose-500 border border-rose-300/50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            <span className="hidden sm:inline">{t.settings.tvHintBack}</span>
          </button>
        </div>
      )}

      {/* Full-Viewport Satellite-Receiver Channel List Overlay */}
      <TvChannelOverlay
        isOpen={isTvChannelListOpen}
        onClose={() => setIsTvChannelListOpen(false)}
        channels={playlistFilteredChannels}
        activeChannelId={activeChannel?.id ?? null}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        favorites={favoritesSet}
        favoriteCount={favoriteChannels.length}
        language={language}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={handleToggleFavorite}
      />

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        channels={allChannels}
        movies={allMovies}
        series={DEFAULT_SERIES}
        language={language}
        onSelectChannel={(ch) => {
          setIsSearchOpen(false);
          handleSelectChannel(ch);
        }}
        onSelectMovie={(movie) => {
          setIsSearchOpen(false);
          setSelectedMovie(movie);
          setView('movies');
        }}
        onSelectSeries={(ser) => {
          setIsSearchOpen(false);
          setSelectedSeries(ser);
          setView('series');
        }}
      />

      {/* Playlist Import / Add Channel Modal */}
      <PlaylistModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        language={language}
        onImportUrl={handleImportUrl}
        onImportFileContent={(name, content) => handleImportM3uContent(name, content, 'file')}
        onAddSingleChannel={handleAddSingleChannel}
      />

      {/* Advanced Channel Manager Modal */}
      <ChannelManagerModal
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
        channels={managedChannels}
        favorites={favoritesSet}
        overrides={channelOverrides}
        language={language}
        parentalPin={parentalPin}
        isPinSessionUnlocked={isPinSessionUnlocked}
        onRequestPinUnlock={(purpose, onSuccess) => requestPinUnlock(purpose, onSuccess)}
        onLockSession={() => {
          setIsPinSessionUnlocked(false);
          showToast(t.channelManager.toastSessionLocked);
        }}
        onUpdatePin={handleUpdatePin}
        onMoveChannel={handleMoveChannel}
        onReorderChannels={handleReorderChannels}
        onEditChannel={handleEditChannel}
        onToggleLock={handleToggleLock}
        onToggleHide={handleToggleHide}
        onToggleFavorite={handleToggleFavorite}
        onDeleteCustomChannel={handleDeleteCustomChannel}
        onResetSingleChannel={handleResetSingleChannel}
        onRenumberAll={handleRenumberAll}
        onResetAllChanges={handleResetAllChannelChanges}
      />

      {/* Parental Lock PIN Prompt Modal */}
      <PinPromptModal
        isOpen={pinPrompt.open}
        purpose={pinPrompt.purpose}
        expectedPin={parentalPin}
        channelName={pinPrompt.channelName}
        language={language}
        onSuccess={pinPrompt.onSuccess}
        onClose={() => setPinPrompt((prev) => ({ ...prev, open: false }))}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[90] w-max max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-2xl tv-glass-strong border border-blue-300/35 shadow-2xl shadow-black/50 flex items-center gap-2 text-xs sm:text-sm font-semibold text-white"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      <OfflineIndicator language={language} />
    </div>
  );
}
