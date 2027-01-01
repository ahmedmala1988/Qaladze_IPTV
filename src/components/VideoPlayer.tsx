import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  FastForward,
  List,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Rewind,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  ActiveVodMedia,
  Channel,
  PlayerTelemetry,
  QualityPreset,
  ScreenMode,
  StreamQualityLevel,
} from '../types/iptv';

// Module-level cache remembering URLs that require the CORS proxy so re-opens are instant
const proxyRequiredCache = new Set<string>();
const prefetchedUrls = new Set<string>();

export function prefetchStreamManifest(url: string) {
  if (!url || prefetchedUrls.has(url)) return;
  if (prefetchedUrls.size >= 60) prefetchedUrls.clear();
  if (proxyRequiredCache.size >= 300) proxyRequiredCache.clear();
  prefetchedUrls.add(url);
  const target = proxyRequiredCache.has(url)
    ? `/api/proxy-stream?url=${encodeURIComponent(url)}`
    : url;
  fetch(target, { method: 'GET', mode: 'cors', cache: 'force-cache' })
    .then((res) => {
      if (!res.ok) proxyRequiredCache.add(url);
    })
    .catch(() => {
      proxyRequiredCache.add(url);
    });
}

interface VideoPlayerProps {
  channel: Channel | null;
  vodMedia?: ActiveVodMedia | null;
  onCloseVod?: () => void;
  onPlayNextEpisode?: () => void;
  useProxy: boolean;
  autoProxyFallback: boolean;
  fastZapMode: boolean;
  onToggleProxy: () => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  screenMode: ScreenMode;
  onScreenModeChange: (mode: ScreenMode) => void;
  qualityPreset: QualityPreset;
  onQualityPresetChange: (preset: QualityPreset) => void;
  onTelemetryChange?: (telemetry: PlayerTelemetry) => void;
  onLevelsChange?: (levels: StreamQualityLevel[]) => void;
  selectedManualLevel?: number;
  onSelectManualLevel?: (levelIndex: number) => void;
  channelNumberBuffer?: string;
  isTvMode?: boolean;
  onOpenChannelList?: () => void;
}

function classifyTier(height: number, bitrate: number): StreamQualityLevel['tier'] {
  if (height >= 2000) return '4K';
  if (height >= 1400) return '2K';
  if (height >= 1000) return 'FHD';
  if (height >= 680) return 'HD';
  if (height > 0) return 'SD';
  if (bitrate >= 6_000_000) return '4K';
  if (bitrate >= 2_500_000) return 'HD';
  return 'SD';
}

function formatBitrate(bitrate: number): string {
  if (!bitrate) return '';
  if (bitrate >= 1_000_000) {
    return `${(bitrate / 1_000_000).toFixed(1)} Mbps`;
  }
  return `${Math.round(bitrate / 1000)} kbps`;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function resolveLevelForPreset(
  preset: QualityPreset,
  parsedLevels: StreamQualityLevel[]
): { currentLevel: number; autoLevelCapping: number } {
  if (parsedLevels.length === 0 || preset === 'auto') {
    return { currentLevel: -1, autoLevelCapping: -1 };
  }

  const sortedByQuality = [...parsedLevels].sort(
    (a, b) => b.height - a.height || b.bitrate - a.bitrate
  );

  // Explicit FULL QUALITY or 4K locks to the highest available resolution & bitrate
  if (preset === 'full' || preset === '4k') {
    return { currentLevel: sortedByQuality[0].index, autoLevelCapping: -1 };
  }

  if (preset === 'hd') {
    const exactHd = sortedByQuality.find((l) => l.height >= 680 && l.height <= 800);
    if (exactHd) {
      return { currentLevel: exactHd.index, autoLevelCapping: exactHd.index };
    }
    const atMostHd = sortedByQuality.find((l) => l.height > 0 && l.height <= 720);
    if (atMostHd) {
      return { currentLevel: atMostHd.index, autoLevelCapping: atMostHd.index };
    }
    const mid = sortedByQuality[Math.floor(sortedByQuality.length / 2)];
    return { currentLevel: mid.index, autoLevelCapping: -1 };
  }

  // 'sd' saves bandwidth
  const sdCandidates = sortedByQuality.filter((l) => l.height > 0 && l.height <= 540);
  if (sdCandidates.length > 0) {
    const bestSd = sdCandidates[0];
    return { currentLevel: bestSd.index, autoLevelCapping: bestSd.index };
  }
  const lowest = sortedByQuality[sortedByQuality.length - 1];
  return { currentLevel: lowest.index, autoLevelCapping: lowest.index };
}

const PRESET_LABELS: Record<QualityPreset, string> = {
  auto: 'خۆکار',
  full: 'فول کوالیتی',
  '4k': '4K / بەرزترین',
  hd: 'HD · 720p',
  sd: 'SD · کەمخەرج',
};

export function VideoPlayer({
  channel,
  vodMedia = null,
  onCloseVod,
  onPlayNextEpisode,
  useProxy,
  autoProxyFallback,
  fastZapMode,
  onToggleProxy,
  onPrevChannel,
  onNextChannel,
  screenMode,
  onScreenModeChange,
  qualityPreset,
  onQualityPresetChange,
  onTelemetryChange,
  onLevelsChange,
  selectedManualLevel = -1,
  onSelectManualLevel,
  channelNumberBuffer = '',
  isTvMode = false,
  onOpenChannelList,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const qualityMenuRef = useRef<HTMLDivElement | null>(null);
  const startTimeRef = useRef<number>(0);
  const autoRetriedProxyRef = useRef<string | null>(null);
  const controlsTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [levels, setLevels] = useState<StreamQualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [forceProxyForCurrent, setForceProxyForCurrent] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showOsd, setShowOsd] = useState(false);
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>({
    resolution: '',
    bitrateKbps: null,
    tierLabel: '',
    isLive: true,
    hasFullQuality: false,
    maxLevelLabel: '',
    startupMs: null,
  });

  const revealControls = useCallback((autoHide = true) => {
    setControlsVisible(true);
    if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
    if (autoHide) {
      controlsTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3500);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
    };
  }, []);

  const activeSourceUrl = vodMedia ? vodMedia.streamUrl : channel?.url || '';
  const activeTitle = vodMedia ? vodMedia.title : channel?.name || '';
  const activeSubtitle = vodMedia
    ? vodMedia.subtitle
    : channel
      ? `${channel.group}${channel.language ? ` · ${channel.language}` : ''}`
      : '';
  const isVod = Boolean(vodMedia);

  const shouldUseProxy =
    Boolean(activeSourceUrl) &&
    (useProxy || forceProxyForCurrent || proxyRequiredCache.has(activeSourceUrl));

  const resolvedStreamUrl = activeSourceUrl
    ? shouldUseProxy
      ? `/api/proxy-stream?url=${encodeURIComponent(activeSourceUrl)}`
      : activeSourceUrl
    : '';

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const updateTelemetry = useCallback(
    (updater: (prev: PlayerTelemetry) => PlayerTelemetry) => {
      setTelemetry(updater);
    },
    []
  );

  useEffect(() => {
    onTelemetryChange?.(telemetry);
  }, [telemetry, onTelemetryChange]);

  useEffect(() => {
    onLevelsChange?.(levels);
  }, [levels, onLevelsChange]);

  // Brief channel/media OSD banner when switching
  useEffect(() => {
    if (!activeSourceUrl) return;
    setShowOsd(true);
    const t = setTimeout(() => setShowOsd(false), 2600);
    return () => clearTimeout(t);
  }, [activeSourceUrl]);

  // Reset per-source auto-proxy state on new source
  useEffect(() => {
    setForceProxyForCurrent(false);
    autoRetriedProxyRef.current = null;
    setCurrentTime(0);
    setDuration(0);
  }, [activeSourceUrl]);

  useEffect(() => {
    if (!showQualityMenu) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (qualityMenuRef.current && !qualityMenuRef.current.contains(e.target as Node)) {
        setShowQualityMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [showQualityMenu]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSourceUrl) return;

    startTimeRef.current =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    setErrorMessage(null);
    setIsBuffering(true);
    setLevels([]);
    setCurrentLevel(-1);
    updateTelemetry(() => ({
      resolution: '',
      bitrateKbps: null,
      tierLabel: '',
      isLive: !isVod,
      hasFullQuality: false,
      maxLevelLabel: '',
      startupMs: null,
    }));
    destroyHls();

    const streamUrl = resolvedStreamUrl;
    const isHlsSource =
      streamUrl.toLowerCase().includes('.m3u8') ||
      streamUrl.toLowerCase().includes('/api/proxy-stream') ||
      !activeSourceUrl.toLowerCase().match(/\.(mp4|webm|ogg|mov)(\?|$)/);

    if (isHlsSource && Hls.isSupported()) {
      // Ultra-fast channel zapping & startup configuration
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: fastZapMode && !isVod,
        testBandwidth: false,
        startFragPrefetch: true,
        abrEwmaDefaultEstimate:
          qualityPreset === 'full' || qualityPreset === '4k'
            ? 6_000_000
            : qualityPreset === 'sd'
              ? 800_000
              : 2_500_000,
        maxBufferLength: fastZapMode && !isVod ? 10 : 24,
        maxMaxBufferLength: fastZapMode && !isVod ? 20 : 48,
        backBufferLength: isVod ? 30 : 12,
        manifestLoadingTimeOut: 6000,
        manifestLoadingMaxRetry: 2,
        levelLoadingTimeOut: 6000,
        fragLoadingTimeOut: 8000,
        nudgeMaxRetry: 5,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const parsedLevels: StreamQualityLevel[] = data.levels.map((lvl, idx) => {
          const height = lvl.height || 0;
          const width = lvl.width || 0;
          const bitrate = lvl.bitrate || 0;
          const tier = classifyTier(height, bitrate);
          const bitrateLabel = formatBitrate(bitrate);
          const label = height ? `${tier} · ${height}p` : `${tier} · ${bitrateLabel || 'پەخش'}`;
          return {
            index: idx,
            height,
            width,
            bitrate,
            tier,
            label,
            bitrateLabel,
          };
        });

        const sorted = [...parsedLevels].sort(
          (a, b) => b.height - a.height || b.bitrate - a.bitrate
        );
        const top = sorted[0];
        const hasFull = Boolean(top && (top.height >= 1000 || top.bitrate >= 3_000_000));

        setLevels(parsedLevels);
        updateTelemetry((prev) => ({
          ...prev,
          hasFullQuality: hasFull,
          maxLevelLabel: top?.label || '',
        }));

        if (selectedManualLevel >= 0 && selectedManualLevel < parsedLevels.length) {
          hls.currentLevel = selectedManualLevel;
          setCurrentLevel(selectedManualLevel);
        } else {
          const { currentLevel: targetLevel, autoLevelCapping } = resolveLevelForPreset(
            qualityPreset,
            parsedLevels
          );
          hls.autoLevelCapping = autoLevelCapping;
          hls.currentLevel = targetLevel;
          setCurrentLevel(targetLevel);
        }

        video.volume = volume;
        video.muted = isMuted;
        video
          .play()
          .then(() => {
            setIsPlaying(true);
            setIsBuffering(false);
          })
          .catch(() => {
            setIsBuffering(false);
            setIsPlaying(false);
          });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const level = hls.levels[data.level];
        if (level) {
          const height = level.height || 0;
          const bitrate = level.bitrate || 0;
          const tier = classifyTier(height, bitrate);
          updateTelemetry((prev) => ({
            ...prev,
            resolution:
              level.width && level.height ? `${level.width}×${level.height}` : prev.resolution,
            bitrateKbps: bitrate ? Math.round(bitrate / 1000) : prev.bitrateKbps,
            tierLabel: height ? `${tier} · ${height}p` : tier,
          }));
        }
      });

      hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => {
        updateTelemetry((prev) => ({
          ...prev,
          isLive: !isVod && Boolean(data.details?.live),
        }));
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        // Automatic seamless fallback to CORS proxy on first direct network failure
        if (
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          !shouldUseProxy &&
          autoProxyFallback &&
          autoRetriedProxyRef.current !== activeSourceUrl
        ) {
          autoRetriedProxyRef.current = activeSourceUrl;
          proxyRequiredCache.add(activeSourceUrl);
          setForceProxyForCurrent(true);
          hls.destroy();
          return;
        }

        setIsBuffering(false);
        setIsPlaying(false);
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setErrorMessage(
            shouldUseProxy
              ? 'پەیوەندی بە پەخشەکەوە سەرکەوتوو نەبوو. ڕەنگە لە ئێستادا وەستابێت یان سنووردار کرابێت.'
              : 'نەتوانرا پەخشەکە بکرێتەوە (ڕەنگە بلۆکی CORS بێت). هەوڵبدە بە پرۆکسی بیکەیتەوە.'
          );
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          setErrorMessage('کێشەیەک لە خوێندنەوەی فۆرماتی ڤیدیۆکە هەیە.');
          hls.destroy();
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl') || !isHlsSource) {
      video.src = streamUrl;
      video.volume = volume;
      video.muted = isMuted;
      video
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
        })
        .catch(() => {
          setIsBuffering(false);
          setIsPlaying(false);
        });
    } else {
      setIsBuffering(false);
      setErrorMessage('وێبگەڕەکەت پشتگیری پەخشی HLS ناکات.');
    }

    return () => {
      destroyHls();
    };
  }, [activeSourceUrl, resolvedStreamUrl, reloadNonce, fastZapMode, isVod, destroyHls]);

  // Switch quality dynamically mid-stream
  useEffect(() => {
    const hls = hlsRef.current;
    if (!hls || levels.length === 0) return;

    if (selectedManualLevel >= 0 && selectedManualLevel < levels.length) {
      hls.autoLevelCapping = -1;
      hls.currentLevel = selectedManualLevel;
      setCurrentLevel(selectedManualLevel);
      return;
    }

    const { currentLevel: targetLevel, autoLevelCapping } = resolveLevelForPreset(
      qualityPreset,
      levels
    );
    hls.autoLevelCapping = autoLevelCapping;
    hls.currentLevel = targetLevel;
    setCurrentLevel(targetLevel);
  }, [qualityPreset, selectedManualLevel, levels]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncVideoDims = () => {
      if (video.videoWidth && video.videoHeight) {
        const tier = classifyTier(video.videoHeight, 0);
        const hasFull = video.videoHeight >= 1000;
        updateTelemetry((prev) => ({
          ...prev,
          resolution: `${video.videoWidth}×${video.videoHeight}`,
          tierLabel: prev.tierLabel || `${tier} · ${video.videoHeight}p`,
          hasFullQuality: prev.hasFullQuality || hasFull,
          maxLevelLabel: prev.maxLevelLabel || `${tier} · ${video.videoHeight}p`,
        }));
      }
    };

    const handlePlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      syncVideoDims();
      const nowMs =
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : Date.now();
      const elapsed = Math.round(nowMs - startTimeRef.current);
      if (elapsed > 0 && elapsed < 30000) {
        updateTelemetry((prev) => ({
          ...prev,
          startupMs: prev.startupMs ?? elapsed,
        }));
      }
    };
    const handleWaiting = () => setIsBuffering(true);
    const handlePause = () => setIsPlaying(false);
    const handleResize = () => syncVideoDims();
    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime || 0);
      if (Number.isFinite(video.duration)) setDuration(video.duration);
    };
    const handleEnded = () => {
      if (vodMedia?.nextEpisode && onPlayNextEpisode) {
        onPlayNextEpisode();
      }
    };
    const handleNativeError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setErrorMessage('نەتوانرا ئەم پەخشە بکرێتەوە.');
    };

    video.addEventListener('playing', handlePlaying);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('pause', handlePause);
    video.addEventListener('resize', handleResize);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleNativeError);

    return () => {
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('resize', handleResize);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleNativeError);
    };
  }, [updateTelemetry, vodMedia?.nextEpisode, onPlayNextEpisode]);

  useEffect(() => {
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    const video = videoRef.current as (HTMLVideoElement & {
      webkitDisplayingFullscreen?: boolean;
    }) | null;

    const unlockOrientation = () => {
      try {
        const scr = window.screen as Screen & {
          orientation?: { unlock?: () => void };
        };
        scr.orientation?.unlock?.();
      } catch {
        // ignore unsupported orientation unlock
      }
    };

    const handleFsChange = () => {
      const nativeActive = Boolean(
        document.fullscreenElement ||
          fsDoc.webkitFullscreenElement ||
          video?.webkitDisplayingFullscreen
      );
      setIsFullscreen(nativeActive);
      if (!nativeActive) {
        unlockOrientation();
        if (screenMode === 'fullscreen') {
          onScreenModeChange('normal');
        }
      }
    };

    const handleWebkitBegin = () => {
      setIsFullscreen(true);
    };
    const handleWebkitEnd = () => {
      setIsFullscreen(false);
      unlockOrientation();
      onScreenModeChange('normal');
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    video?.addEventListener('webkitbeginfullscreen', handleWebkitBegin);
    video?.addEventListener('webkitendfullscreen', handleWebkitEnd);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      video?.removeEventListener('webkitbeginfullscreen', handleWebkitBegin);
      video?.removeEventListener('webkitendfullscreen', handleWebkitEnd);
    };
  }, [screenMode, onScreenModeChange]);

  // Lock background page scroll while CSS full-viewport fullscreen is active on mobile/desktop
  useEffect(() => {
    const expanded = isFullscreen || screenMode === 'fullscreen';
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    revealControls(true);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overscrollBehavior = prevOverscroll;
    };
  }, [isFullscreen, screenMode, revealControls]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }, []);

  const skipBy = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  }, [isMuted]);

  const handleVolumeChange = (nextVol: number) => {
    const video = videoRef.current;
    setVolume(nextVol);
    if (video) {
      video.volume = nextVol;
      if (nextVol > 0 && isMuted) {
        video.muted = false;
        setIsMuted(false);
      } else if (nextVol === 0) {
        video.muted = true;
        setIsMuted(true);
      }
    }
  };

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      webkitRequestFullScreen?: () => Promise<void> | void;
    }) | null;
    const video = videoRef.current as (HTMLVideoElement & {
      webkitDisplayingFullscreen?: boolean;
      webkitEnterFullscreen?: () => void;
      webkitExitFullscreen?: () => void;
    }) | null;
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
      webkitCancelFullScreen?: () => Promise<void> | void;
    };

    if (!el) return;

    const nativeElement = document.fullscreenElement || fsDoc.webkitFullscreenElement;
    const currentlyFs = Boolean(
      nativeElement || video?.webkitDisplayingFullscreen || screenMode === 'fullscreen'
    );

    if (currentlyFs) {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (fsDoc.webkitFullscreenElement && fsDoc.webkitExitFullscreen) {
          await fsDoc.webkitExitFullscreen();
        } else if (video?.webkitDisplayingFullscreen && video.webkitExitFullscreen) {
          video.webkitExitFullscreen();
        }
      } catch {
        // ignore exit errors
      }
      try {
        const scr = window.screen as Screen & { orientation?: { unlock?: () => void } };
        scr.orientation?.unlock?.();
      } catch {
        // ignore
      }
      setIsFullscreen(false);
      onScreenModeChange('normal');
      return;
    }

    // 1. Standard / prefixed container fullscreen (Android Chrome, Samsung, Desktop, iPadOS)
    const requestElFs =
      el.requestFullscreen?.bind(el) ||
      el.webkitRequestFullscreen?.bind(el) ||
      el.webkitRequestFullScreen?.bind(el);

    if (requestElFs) {
      onScreenModeChange('fullscreen');
      try {
        await (el.requestFullscreen
          ? el.requestFullscreen({ navigationUI: 'hide' }).catch(() => requestElFs())
          : requestElFs());
        const isTouchDevice =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(pointer: coarse)').matches;
        if (isTouchDevice) {
          const scr = window.screen as Screen & {
            orientation?: { lock?: (orientation: string) => Promise<void> };
          };
          scr.orientation?.lock?.('landscape')?.catch(() => {});
        }
        return;
      } catch {
        // Fall through to iOS video fullscreen or CSS 100dvh fullscreen
      }
    }

    // 2. iPhone / iOS Safari native hardware video fullscreen
    if (video?.webkitEnterFullscreen) {
      try {
        video.webkitEnterFullscreen();
        return;
      } catch {
        // If video isn't ready yet, fall through cleanly to CSS 100dvh full-viewport mode
      }
    }

    // 3. Responsive CSS full-viewport fullscreen fallback (safe-area & 100dvh aware)
    onScreenModeChange('fullscreen');
    revealControls(true);
  }, [screenMode, onScreenModeChange, revealControls]);

  const handleToggleMini = useCallback(async () => {
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    else if (fsDoc.webkitFullscreenElement && fsDoc.webkitExitFullscreen) {
      await Promise.resolve(fsDoc.webkitExitFullscreen()).catch(() => {});
    }
    onScreenModeChange(screenMode === 'mini' ? 'normal' : 'mini');
  }, [screenMode, onScreenModeChange]);

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (document.pictureInPictureEnabled) await video.requestPictureInPicture();
    } catch {
      // ignore unsupported PiP
    }
  };

  const handleSelectPreset = (preset: QualityPreset) => {
    onSelectManualLevel?.(-1);
    onQualityPresetChange(preset);
    setShowQualityMenu(false);
  };

  const handleSelectQuality = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    onSelectManualLevel?.(levelIndex);
    setShowQualityMenu(false);
    if (hlsRef.current) {
      hlsRef.current.autoLevelCapping = -1;
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const rawKey = typeof e.key === 'string' ? e.key : '';
      const lowerKey = rawKey.toLowerCase();
      const code = e.code || '';
      const keyCode = e.keyCode || 0;

      if (
        code === 'Space' ||
        lowerKey === 'k' ||
        keyCode === 179 ||
        keyCode === 415 ||
        keyCode === 19
      ) {
        e.preventDefault();
        togglePlay();
      } else if (lowerKey === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (lowerKey === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (
        (rawKey === 'Escape' ||
          rawKey === 'GoBack' ||
          keyCode === 27 ||
          keyCode === 461 ||
          keyCode === 10009) &&
        screenMode === 'fullscreen' &&
        !document.fullscreenElement
      ) {
        e.preventDefault();
        onScreenModeChange('normal');
      } else if (!isVod && (keyCode === 427 || keyCode === 33 || (code === 'ArrowUp' && (!isTvMode || isFullscreen || screenMode === 'fullscreen')))) {
        e.preventDefault();
        onNextChannel();
      } else if (!isVod && (keyCode === 428 || keyCode === 34 || (code === 'ArrowDown' && (!isTvMode || isFullscreen || screenMode === 'fullscreen')))) {
        e.preventDefault();
        onPrevChannel();
      } else if (isVod && (code === 'ArrowRight' || keyCode === 39) && (!isTvMode || isFullscreen || screenMode === 'fullscreen')) {
        e.preventDefault();
        skipBy(10);
      } else if (isVod && (code === 'ArrowLeft' || keyCode === 37) && (!isTvMode || isFullscreen || screenMode === 'fullscreen')) {
        e.preventDefault();
        skipBy(-10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    togglePlay,
    toggleMute,
    toggleFullscreen,
    onNextChannel,
    onPrevChannel,
    screenMode,
    onScreenModeChange,
    isVod,
    skipBy,
    isTvMode,
    isFullscreen,
  ]);

  if (!activeSourceUrl) {
    return (
      <div className="tv-glass aspect-video w-full rounded-2xl flex flex-col items-center justify-center p-8 text-center">
        <p className="text-lg font-bold text-white">هیچ کەناڵێک هەڵنەبژێردراوە</p>
        <p className="text-sm text-sky-200/70 mt-2 max-w-md">
          لە لیستی کەناڵەکانەوە کەناڵێک هەڵبژێرە یان لیستی M3U زیاد بکە.
        </p>
      </div>
    );
  }

  const activeQualityText =
    selectedManualLevel >= 0 && levels.find((l) => l.index === selectedManualLevel)
      ? levels.find((l) => l.index === selectedManualLevel)!.label
      : currentLevel >= 0 && levels.find((l) => l.index === currentLevel)
        ? levels.find((l) => l.index === currentLevel)!.label
        : telemetry.tierLabel
          ? `${PRESET_LABELS[qualityPreset]} (${telemetry.tierLabel})`
          : PRESET_LABELS[qualityPreset];

  const isExpandedFs = isFullscreen || screenMode === 'fullscreen';
  const isMini = screenMode === 'mini';
  const shouldShowControls =
    !isPlaying || showQualityMenu || showOsd || controlsVisible || Boolean(errorMessage);

  const containerSizeClass = isExpandedFs
    ? 'fixed inset-0 z-[120] w-full h-[100dvh] rounded-none border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'
    : isMini
      ? 'fixed bottom-20 lg:bottom-4 left-3 right-3 sm:right-auto sm:left-4 z-40 sm:w-[375px] aspect-video rounded-2xl border border-sky-400/50 shadow-2xl'
      : 'relative w-full aspect-video rounded-2xl border border-white/15 shadow-2xl shadow-blue-950/60';

  const handleVideoTap = () => {
    const isTouch =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) {
      if (controlsVisible) {
        setControlsVisible(false);
        if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
      } else {
        revealControls(true);
      }
    } else {
      togglePlay();
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={() => revealControls(true)}
      onPointerMove={() => revealControls(true)}
      onTouchStart={() => revealControls(true)}
      className={`group overflow-hidden bg-black select-none ${containerSizeClass}`}
    >
      <video
        ref={videoRef}
        playsInline
        onClick={handleVideoTap}
        onDoubleClick={toggleFullscreen}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* TV Remote Direct Number Entry OSD */}
      {channelNumberBuffer && !isVod && (
        <div className="pointer-events-none absolute top-5 left-5 z-30 rounded-xl bg-[#040d28]/90 border border-sky-400/60 px-4 py-2 text-center shadow-2xl">
          <p className="text-[10px] text-sky-200/80">ژمارەی کەناڵ</p>
          <p className="font-mono-nums text-2xl font-bold text-white tracking-widest">
            {channelNumberBuffer}
          </p>
        </div>
      )}

      {/* Top OSD / Scrim Overlay */}
      <div
        className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-start justify-between px-3 sm:px-4 pt-3 transition-opacity duration-200 ${
          shouldShowControls ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 pointer-events-none">
          {!isVod && channel && (
            <span className="font-mono-nums text-xs font-bold text-white bg-sky-600/85 px-2 sm:px-2.5 py-1 rounded-lg shrink-0">
              {String(channel.number).padStart(3, '0')}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate drop-shadow">{activeTitle}</p>
            <p className="text-[11px] sm:text-xs text-sky-100/80 truncate">
              {activeSubtitle}
              {telemetry.tierLabel ? ` · ${telemetry.tierLabel}` : ''}
              {telemetry.bitrateKbps ? ` · ${telemetry.bitrateKbps} kbps` : ''}
              {telemetry.startupMs ? ` · ${telemetry.startupMs}ms` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pointer-events-auto">
          {telemetry.hasFullQuality && !errorMessage && (
            <span className="pointer-events-none hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-sky-100 bg-sky-600/80 px-2.5 py-1 rounded-lg">
              <Sparkles className="w-3 h-3" />
              فول کوالیتی
            </span>
          )}
          {!isVod && telemetry.isLive && !errorMessage && (
            <span className="pointer-events-none inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-white bg-rose-600/90 px-2 sm:px-2.5 py-1 rounded-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              ڕاستەوخۆ
            </span>
          )}
          {isExpandedFs && !isVod && isTvMode && onOpenChannelList && (
            <button
              type="button"
              onClick={onOpenChannelList}
              className="h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-amber-200 text-[#03091e] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <List className="w-5 h-5" />
              لیست
            </button>
          )}
          {isExpandedFs && (
            <button
              type="button"
              onClick={toggleFullscreen}
              title="دەرچوون لە فوول سکرین"
              aria-label="دەرچوون لە فوول سکرین"
              className={`${isTvMode ? 'h-11 px-4 text-sm' : 'h-8 px-2.5 text-xs'} rounded-xl bg-black/75 hover:bg-rose-600 border border-white/30 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer`}
            >
              <X className={isTvMode ? 'w-5 h-5' : 'w-4 h-4'} />
              <span className={isTvMode ? 'inline' : 'hidden sm:inline'}>داخستن</span>
            </button>
          )}
          {isVod && onCloseVod && !isExpandedFs && (
            <button
              type="button"
              onClick={onCloseVod}
              title="گەڕانەوە بۆ کەناڵی ڕاستەوخۆ"
              className="w-8 h-8 rounded-lg bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Fullscreen TV Mode Giant Side Zapper Buttons (works effortlessly with virtual mouse cursor) */}
      {isExpandedFs && !isVod && isTvMode && !errorMessage && (
        <div
          className={`pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 flex items-center justify-between transition-opacity duration-150 ${
            shouldShowControls ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <button
            type="button"
            onClick={onNextChannel}
            aria-label="کەناڵی دواتر"
            className="pointer-events-auto h-16 sm:h-20 px-4 sm:px-5 rounded-2xl bg-[#041236]/88 hover:bg-sky-500 border-2 border-sky-300/60 text-white hover:text-[#03091e] font-extrabold text-sm sm:text-base flex flex-col items-center justify-center gap-0.5 shadow-2xl cursor-pointer"
          >
            <ChevronUp className="w-7 h-7" />
            <span className="font-mono-nums">CH+</span>
          </button>

          <button
            type="button"
            onClick={onPrevChannel}
            aria-label="کەناڵی پێشوو"
            className="pointer-events-auto h-16 sm:h-20 px-4 sm:px-5 rounded-2xl bg-[#041236]/88 hover:bg-sky-500 border-2 border-sky-300/60 text-white hover:text-[#03091e] font-extrabold text-sm sm:text-base flex flex-col items-center justify-center gap-0.5 shadow-2xl cursor-pointer"
          >
            <ChevronDown className="w-7 h-7" />
            <span className="font-mono-nums">CH-</span>
          </button>
        </div>
      )}

      {/* Fast Buffering Indicator */}
      {isBuffering && !errorMessage && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <div className="flex flex-col items-center gap-2.5">
            <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
            <span className="text-xs font-medium text-white drop-shadow">
              کردنەوەی خێرای پەخش...
            </span>
          </div>
        </div>
      )}

      {/* Error Recovery Overlay */}
      {errorMessage && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#03091e]/94 p-6">
          <div className="max-w-md text-center space-y-4">
            <div className="w-11 h-11 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5 text-rose-300" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-white">کێشە لە پەخش</h3>
              <p className="text-sm text-sky-100/80 leading-relaxed">{errorMessage}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#03091e] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                هەوڵدانەوە
              </button>
              {!shouldUseProxy && (
                <button
                  type="button"
                  onClick={onToggleProxy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium border border-white/15 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  کردنەوە بە پرۆکسی
                </button>
              )}
              {!isVod && (
                <button
                  type="button"
                  onClick={onNextChannel}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-sky-100 text-xs font-medium border border-white/10 cursor-pointer"
                >
                  کەناڵی دواتر
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls */}
      {isMini ? (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 pb-2.5 pt-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'وەستان' : 'پەخشکردن'}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'کردنەوەی دەنگ' : 'بێدەنگکردن'}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <span className="text-xs font-medium text-white truncate mr-1">{activeTitle}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onScreenModeChange('normal')}
              className="h-8 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#03091e] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              گەورەکردنەوە
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="فوول سکرین"
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent px-2.5 sm:px-4 pb-2.5 sm:pb-3 pt-10 transition-opacity duration-150 ${
            shouldShowControls
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-events-none group-hover:pointer-events-auto focus-within:pointer-events-auto'
          }`}
        >
          {/* VOD Seek Bar */}
          {isVod && duration > 0 && (
            <div className="mb-2.5 sm:mb-3 flex items-center gap-2 sm:gap-2.5" dir="ltr">
              <span className="font-mono-nums text-[11px] text-sky-100 w-11 sm:w-12 text-right">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration}
                step={1}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (videoRef.current) videoRef.current.currentTime = val;
                  setCurrentTime(val);
                }}
                aria-label="پێش و پاشخستنی ڤیدیۆ"
                className="flex-1 accent-sky-400 cursor-pointer h-1.5"
              />
              <span className="font-mono-nums text-[11px] text-slate-300 w-11 sm:w-12">
                {formatTime(duration)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 sm:gap-3">
            {/* Primary playback & volume */}
            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'وەستان' : 'پەخشکردن'}
                className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              {isVod ? (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => skipBy(-10)}
                    title="١٠ چرکە پاشەوە"
                    className="h-9 px-2 sm:px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Rewind className="w-3.5 h-3.5" />
                    <span className="font-mono-nums hidden sm:inline">10s</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => skipBy(10)}
                    title="١٠ چرکە پێشەوە"
                    className="h-9 px-2 sm:px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span className="font-mono-nums hidden sm:inline">10s</span>
                    <FastForward className="w-3.5 h-3.5" />
                  </button>
                  {vodMedia?.nextEpisode && onPlayNextEpisode && (
                    <button
                      type="button"
                      onClick={onPlayNextEpisode}
                      className="h-9 px-2.5 sm:px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#03091e] text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      ئەڵقەی دواتر
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center border border-white/15 rounded-xl bg-black/45 overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={onPrevChannel}
                    title="کەناڵی پێشوو (ArrowDown)"
                    aria-label="کەناڵی پێشوو"
                    className="h-9 sm:h-10 px-2 sm:px-2.5 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <span className="hidden sm:inline text-[11px] font-mono-nums text-sky-200 px-1.5 border-x border-white/10">
                    CH
                  </span>
                  <button
                    type="button"
                    onClick={onNextChannel}
                    title="کەناڵی دواتر (ArrowUp)"
                    aria-label="کەناڵی دواتر"
                    className="h-9 sm:h-10 px-2 sm:px-2.5 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'کردنەوەی دەنگ' : 'بێدەنگکردن'}
                  className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="ئاستی دەنگ"
                  dir="ltr"
                  className="hidden sm:block w-20 accent-sky-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Quality, Proxy, PiP, Minimize, Theater, Fullscreen */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleProxy}
                title="پرۆکسی CORS"
                className={`hidden sm:inline-flex h-9 px-2.5 rounded-xl text-xs font-medium items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
                  shouldUseProxy
                    ? 'bg-sky-500/25 border-sky-400/60 text-sky-100'
                    : 'bg-black/45 border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden md:inline">پرۆکسی</span>
              </button>

              {/* Full Quality & Adaptive Menu */}
              <div ref={qualityMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowQualityMenu((v) => !v)}
                  aria-label="گۆڕینی کوالێتی پەخش"
                  className="h-9 px-2 sm:px-3 rounded-xl bg-black/60 hover:bg-white/15 border border-white/20 text-white text-[11px] sm:text-xs font-mono-nums inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer max-w-[92px] sm:max-w-none"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">{activeQualityText}</span>
                </button>

                {showQualityMenu && (
                  <div className="absolute bottom-12 end-0 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-[#07163e] border border-sky-400/30 py-2.5 shadow-2xl z-30">
                    <div className="px-3.5 pb-2 flex items-center justify-between text-[11px] font-medium text-sky-200 border-b border-white/10">
                      <span>کوالێتی پەخش</span>
                      {fastZapMode && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Zap className="w-3 h-3" />
                          خێرا
                        </span>
                      )}
                    </div>

                    <div className="py-1">
                      {(
                        [
                          ['full', 'فول کوالیتی (MAX — بەرزترین ئەگەر هەبوو)'],
                          ['auto', 'خۆکار (بەپێی خێرایی هێڵ)'],
                          ['4k', '4K / Ultra HD'],
                          ['hd', 'HD · 720p'],
                          ['sd', 'SD · 480p (کەمخەرج)'],
                        ] as const
                      ).map(([presetKey, label]) => {
                        const isPresetActive =
                          selectedManualLevel === -1 && qualityPreset === presetKey;
                        return (
                          <button
                            key={presetKey}
                            type="button"
                            onClick={() => handleSelectPreset(presetKey)}
                            className={`w-full text-right px-3.5 py-2 text-xs flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer ${
                              isPresetActive ? 'text-sky-300 font-bold' : 'text-slate-100'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {presetKey === 'full' && (
                                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                              )}
                              {label}
                            </span>
                            {isPresetActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="border-t border-white/10 pt-2 mt-1">
                      <div className="px-3.5 pb-1 text-[11px] text-sky-200/70">
                        ئاستە بەردەستەکانی ئەم کەناڵە
                      </div>
                      {levels.length > 0 ? (
                        <div className="max-h-44 overflow-y-auto">
                          {levels
                            .slice()
                            .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate)
                            .map((lvl, sortedIdx) => {
                              const isLvlActive =
                                selectedManualLevel === lvl.index ||
                                (selectedManualLevel === -1 && currentLevel === lvl.index);
                              return (
                                <button
                                  key={lvl.index}
                                  type="button"
                                  onClick={() => handleSelectQuality(lvl.index)}
                                  className={`w-full text-right px-3.5 py-1.5 text-xs font-mono-nums flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer ${
                                    isLvlActive ? 'text-sky-300 font-bold' : 'text-slate-200'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    {lvl.label}
                                    {sortedIdx === 0 && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">
                                        MAX
                                      </span>
                                    )}
                                  </span>
                                  <span className="flex items-center gap-2 text-[11px] text-slate-300">
                                    {lvl.bitrateLabel && <span>{lvl.bitrateLabel}</span>}
                                    {isLvlActive && <Check className="w-3.5 h-3.5 text-sky-300" />}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      ) : (
                        <p className="px-3.5 py-1.5 text-[11px] text-sky-200/60">
                          {telemetry.resolution
                            ? `تاکە کوالێتی بەردەست: ${telemetry.resolution}`
                            : 'چاوەڕێی زانیاری پەخش...'}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={togglePip}
                title="وێنە لە ناو وێنە (PiP)"
                aria-label="وێنە لە ناو وێنە"
                className="hidden sm:flex w-9 h-9 rounded-xl bg-black/45 hover:bg-white/15 border border-white/15 text-white items-center justify-center cursor-pointer"
              >
                <PictureInPicture2 className="w-4 h-4" />
              </button>

              {!isExpandedFs && (
                <button
                  type="button"
                  onClick={handleToggleMini}
                  title="بچوککردنەوەی سکرین"
                  aria-label="بچوککردنەوەی سکرین"
                  className="hidden sm:inline-flex h-9 px-2.5 rounded-xl bg-black/55 hover:bg-white/15 border border-white/15 text-white text-xs font-medium items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">بچوک</span>
                </button>
              )}

              {!isExpandedFs && !isVod && (
                <button
                  type="button"
                  onClick={() =>
                    onScreenModeChange(screenMode === 'theater' ? 'normal' : 'theater')
                  }
                  title="دیمەنی فراوان"
                  aria-label="دیمەنی فراوان"
                  className="hidden md:flex w-9 h-9 rounded-xl bg-black/45 hover:bg-white/15 border border-white/15 text-white items-center justify-center cursor-pointer"
                >
                  {screenMode === 'theater' ? (
                    <PanelRightOpen className="w-4 h-4" />
                  ) : (
                    <PanelRightClose className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isExpandedFs ? 'دەرچوون لە فوول سکرین' : 'فوول سکرین (F)'}
                aria-label={isExpandedFs ? 'دەرچوون لە فوول سکرین' : 'فوول سکرین'}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#03091e] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isExpandedFs ? (
                  <>
                    <Minimize className="w-3.5 h-3.5" />
                    <span>دەرچوون</span>
                  </>
                ) : (
                  <>
                    <Maximize className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">فوول سکرین</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
