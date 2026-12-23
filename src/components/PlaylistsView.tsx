import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  DownloadCloud,
  Film,
  ListVideo,
  Loader2,
  Plus,
  Trash2,
  Tv,
} from 'lucide-react';
import { PUBLIC_IPTV_PACKS } from '../data/defaultChannels';
import type { AppLanguage, Channel, PlaylistSource, PublicPack } from '../types/iptv';
import { getDict } from '../i18n/translations';
import { exportChannelsToM3u } from '../utils/m3uParser';

interface PlaylistsViewProps {
  playlists: PlaylistSource[];
  channels: Channel[];
  movieCount: number;
  language: AppLanguage;
  onLoadPack: (pack: PublicPack) => Promise<void>;
  onRemovePlaylist: (id: string) => void;
  onOpenAddModal: () => void;
}

export function PlaylistsView({
  playlists,
  channels,
  movieCount,
  language,
  onLoadPack,
  onRemovePlaylist,
  onOpenAddModal,
}: PlaylistsViewProps) {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const t = getDict(language);

  const handleInstallPack = async (pack: PublicPack) => {
    setErrorMsg(null);
    setLoadingPackId(pack.id);
    try {
      await onLoadPack(pack);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.playlists.loadError);
    } finally {
      setLoadingPackId(null);
    }
  };

  const unloadedPacks = PUBLIC_IPTV_PACKS.filter(
    (pack) => !playlists.some((p) => p.url === pack.url)
  );

  const handleLoadAllPacks = async () => {
    if (bulkProgress || unloadedPacks.length === 0) return;
    setErrorMsg(null);
    const total = unloadedPacks.length;
    for (let i = 0; i < unloadedPacks.length; i++) {
      const pack = unloadedPacks[i];
      setBulkProgress({ current: i + 1, total });
      setLoadingPackId(pack.id);
      try {
        await onLoadPack(pack);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.playlists.loadError);
      }
    }
    setLoadingPackId(null);
    setBulkProgress(null);
  };

  const handleExportAll = () => {
    const m3u = exportChannelsToM3u(channels);
    const blob = new Blob([m3u], { type: 'application/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'qaladze-iptv-channels.m3u';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPlaylist = (playlist: PlaylistSource) => {
    const listChannels = channels.filter(
      (ch) => ch.playlistId === playlist.id || ch.sourceId === playlist.id
    );
    if (listChannels.length === 0) return;
    const m3u = exportChannelsToM3u(listChannels);
    const blob = new Blob([m3u], { type: 'application/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${playlist.name.replace(/\s+/g, '-').toLowerCase()}.m3u`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/30">
            <ListVideo className="w-5 h-5 text-white" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-white">{t.playlists.title}</h1>
            <p className="text-xs sm:text-sm text-blue-200/70 mt-0.5">{t.playlists.subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={handleExportAll}
            className="h-10 px-3 sm:px-4 rounded-xl tv-glass hover:bg-white/10 text-xs font-medium text-blue-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.playlists.exportAll}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="h-10 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-600/25 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.playlists.addM3u}</span>
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="tv-glass rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-start gap-2 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-blue-500/20 border border-blue-400/25 flex items-center justify-center shrink-0">
            <ListVideo className="w-4 h-4 sm:w-5 sm:h-5 text-blue-300" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-blue-200/65 truncate">{t.playlists.activePlaylists}</p>
            <p className="text-lg sm:text-xl font-bold text-white font-mono-nums">{playlists.length}</p>
          </div>
        </div>
        <div className="tv-glass rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-start gap-2 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-rose-500/20 border border-rose-400/25 flex items-center justify-center shrink-0">
            <Tv className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-blue-200/65 truncate">{t.playlists.liveChannels}</p>
            <p className="text-lg sm:text-xl font-bold text-white font-mono-nums">{channels.length}</p>
          </div>
        </div>
        <div className="tv-glass rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-start gap-2 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-violet-500/20 border border-violet-400/25 flex items-center justify-center shrink-0">
            <Film className="w-4 h-4 sm:w-5 sm:h-5 text-violet-300" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-blue-200/65 truncate">{t.playlists.availableMovies}</p>
            <p className="text-lg sm:text-xl font-bold text-white font-mono-nums">{movieCount}</p>
          </div>
        </div>
      </div>

      {/* Installed playlists */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">{t.playlists.installedTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((playlist) => {
            const isBuiltin = playlist.type === 'builtin';
            return (
              <div
                key={playlist.id}
                className={`tv-glass rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors ${
                  isBuiltin
                    ? 'border-blue-400/40 bg-blue-500/10'
                    : 'border-white/10 hover:border-blue-400/35'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white/10 text-blue-200 shrink-0">
                        {isBuiltin
                          ? t.playlists.typeBuiltin
                          : playlist.type === 'url'
                          ? t.playlists.typeUrl
                          : playlist.type === 'file'
                          ? t.playlists.typeFile
                          : t.playlists.typeCustom}
                      </span>
                      {!isBuiltin && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 truncate">
                          {t.playlists.mergedInBuiltin}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-blue-200/50 font-mono-nums shrink-0">
                      {playlist.addedAt}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white truncate">{playlist.name}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-blue-200/75">
                    <span className="inline-flex items-center gap-1">
                      <Tv className="w-3.5 h-3.5 text-rose-300" />
                      <span className="font-mono-nums">{playlist.channelCount}</span> {t.live.channelsWord}
                    </span>
                    {(playlist.movieCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Film className="w-3.5 h-3.5 text-violet-300" />
                        <span className="font-mono-nums">{playlist.movieCount}</span> {t.vod.moviesCountWord}
                      </span>
                    )}
                  </div>
                  {playlist.url && (
                    <p
                      dir="ltr"
                      className="text-[11px] text-blue-200/45 font-mono-nums truncate"
                      title={playlist.url}
                    >
                      {playlist.url}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportPlaylist(playlist)}
                    className="h-9 px-3 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-medium text-blue-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.playlists.exportM3u}
                  </button>
                  {!isBuiltin && (
                    <button
                      type="button"
                      onClick={() => onRemovePlaylist(playlist.id)}
                      className="h-9 px-3 rounded-xl bg-rose-500/12 hover:bg-rose-500/25 border border-rose-400/25 text-xs font-medium text-rose-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.playlists.delete}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Public packs */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">{t.playlists.publicPacksTitle}</h2>
            <p className="text-xs text-blue-200/65 mt-0.5">{t.playlists.publicPacksSub}</p>
          </div>
          {unloadedPacks.length > 0 && (
            <button
              type="button"
              onClick={handleLoadAllPacks}
              disabled={Boolean(bulkProgress) || Boolean(loadingPackId)}
              className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {bulkProgress ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="font-mono-nums">
                    {bulkProgress.current}/{bulkProgress.total}
                  </span>
                </>
              ) : (
                <>
                  <DownloadCloud className="w-3.5 h-3.5" />
                  <span>{t.playlists.loadAllPacks}</span>
                </>
              )}
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {PUBLIC_IPTV_PACKS.map((pack) => {
            const existing = playlists.find((p) => p.url === pack.url);
            const isLoading = loadingPackId === pack.id;

            return (
              <div
                key={pack.id}
                className="tv-glass rounded-2xl p-5 flex flex-col justify-between gap-5 border border-white/10 hover:border-blue-400/35 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-blue-200/60">
                    <span>{pack.category}</span>
                    <span>{pack.regionLabel}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{pack.title}</h3>
                  <p className="text-xs text-blue-200/70 leading-relaxed">{pack.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  {existing ? (
                    <div className="flex items-center justify-between w-full text-xs">
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        {t.playlists.loaded} (<span className="font-mono-nums">{existing.channelCount}</span>)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleInstallPack(pack)}
                        disabled={isLoading || Boolean(bulkProgress)}
                        className="text-blue-200 hover:text-white transition-colors cursor-pointer"
                      >
                        {isLoading ? t.playlists.refreshing : t.playlists.refresh}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleInstallPack(pack)}
                      disabled={isLoading || Boolean(bulkProgress)}
                      className="w-full h-10 rounded-xl bg-blue-600/80 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t.playlists.loading}
                        </>
                      ) : (
                        <>
                          <DownloadCloud className="w-4 h-4" />
                          {t.playlists.loadList}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Note */}
      <div className="tv-glass rounded-2xl p-5 flex items-start gap-3.5 border border-white/10">
        <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/25 flex items-center justify-center shrink-0">
          <Tv className="w-5 h-5 text-blue-300" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">{t.playlists.noteTitle}</h3>
          <p className="text-xs text-blue-200/70 mt-1 leading-relaxed">{t.playlists.noteBody}</p>
        </div>
      </div>
    </section>
  );
}
