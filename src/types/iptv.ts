export interface Channel {
  id: string;
  number: number;
  name: string;
  url: string;
  group: string;
  logo?: string;
  language?: string;
  country?: string;
  tvgId?: string;
  isCustom?: boolean;
  playlistId: string;
  sourceId?: string;
  isFullQualityHint?: boolean;
  locked?: boolean;
  hidden?: boolean;
  isEdited?: boolean;
}

export interface ChannelOverride {
  name?: string;
  group?: string;
  number?: number;
  locked?: boolean;
  hidden?: boolean;
}

export interface PlaylistSource {
  id: string;
  name: string;
  url?: string;
  type: 'builtin' | 'url' | 'file' | 'custom';
  channelCount: number;
  movieCount?: number;
  seriesCount?: number;
  addedAt: string;
}

export interface PublicPack {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  url: string;
  regionLabel: string;
}

export type QualityPreset = 'auto' | 'full' | '4k' | 'hd' | 'sd';

export interface StreamQualityLevel {
  index: number;
  height: number;
  width: number;
  bitrate: number;
  tier: '4K' | '2K' | 'FHD' | 'HD' | 'SD';
  label: string;
  bitrateLabel: string;
}

export interface PlayerTelemetry {
  resolution: string;
  bitrateKbps: number | null;
  tierLabel: string;
  isLive: boolean;
  hasFullQuality: boolean;
  maxLevelLabel: string;
  startupMs: number | null;
}

export type ScreenMode = 'normal' | 'theater' | 'mini' | 'fullscreen';

export type AppView =
  | 'home'
  | 'live'
  | 'movies'
  | 'series'
  | 'playlists'
  | 'settings'
  | 'favorites';

export type PosterMotif =
  | 'rift'
  | 'blade'
  | 'noir'
  | 'cyber'
  | 'ocean'
  | 'ember'
  | 'cosmos'
  | 'forest'
  | 'gold'
  | 'prism';

export interface MovieItem {
  id: string;
  title: string;
  subtitle?: string;
  year: string;
  duration: string;
  rating: string;
  genre: string;
  language: string;
  country: string;
  quality: '4K' | 'FHD' | 'HD' | 'SD';
  synopsis: string;
  director: string;
  cast: string[];
  streamUrl: string;
  posterGradient: string;
  posterAccent: string;
  posterMotif: PosterMotif;
  posterImage?: string;
  playlistId?: string;
  sourceId?: string;
  isCustom?: boolean;
  recentlyAdded?: boolean;
}

export interface SeriesEpisode {
  id: string;
  number: number;
  title: string;
  duration: string;
  synopsis: string;
  streamUrl: string;
}

export interface SeriesSeason {
  number: number;
  title: string;
  episodes: SeriesEpisode[];
}

export interface SeriesItem {
  id: string;
  title: string;
  subtitle?: string;
  year: string;
  rating: string;
  genre: string;
  language: string;
  country: string;
  quality: '4K' | 'FHD' | 'HD' | 'SD';
  synopsis: string;
  creator: string;
  cast: string[];
  posterGradient: string;
  posterAccent: string;
  posterMotif: PosterMotif;
  posterImage?: string;
  seasons: SeriesSeason[];
  recentlyAdded?: boolean;
}

export interface ActiveVodMedia {
  id: string;
  kind: 'movie' | 'episode';
  title: string;
  subtitle: string;
  streamUrl: string;
  quality: string;
  seriesId?: string;
  nextEpisode?: {
    seriesId: string;
    seasonNumber: number;
    episode: SeriesEpisode;
    seriesTitle: string;
  };
}

export type AppLanguage = 'ckb' | 'ar' | 'en';

export type TvModeSetting = 'auto' | 'on' | 'off';

export interface AppSettings {
  language: AppLanguage;
  defaultQuality: QualityPreset;
  autoProxyFallback: boolean;
  fastZapMode: boolean;
  clock24h: boolean;
  showQuickStrip: boolean;
  autoPlayNextEpisode: boolean;
  parentalPin?: string;
  tvMode?: TvModeSetting;
}
