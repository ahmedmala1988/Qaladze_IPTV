import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Play, Search, Star, Trash2 } from 'lucide-react';
import type { AppLanguage, Channel } from '../types/iptv';
import { getDict, translateCategory, translateChannelLang } from '../i18n/translations';
import { exportChannelsToM3u } from '../utils/m3uParser';
import { ChannelAvatar } from './ChannelAvatar';

interface ChannelGuideGridProps {
  title: string;
  subtitle: string;
  channels: Channel[];
  activeChannelId: string | null;
  favorites: Set<string>;
  isFavoritesView?: boolean;
  language?: AppLanguage;
  onWatchChannel: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel) => void;
  onDeleteCustomChannel: (channelId: string) => void;
  onOpenAddModal: () => void;
  onBrowseChannels?: () => void;
  onClearFavorites?: () => void;
}

export function ChannelGuideGrid({
  title,
  subtitle,
  channels,
  activeChannelId,
  favorites,
  isFavoritesView = false,
  language = 'ckb',
  onWatchChannel,
  onToggleFavorite,
  onDeleteCustomChannel,
  onOpenAddModal,
  onBrowseChannels,
  onClearFavorites,
}: ChannelGuideGridProps) {
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('هەموو');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(48);
  const t = getDict(language);

  useEffect(() => {
    setVisibleLimit(48);
  }, [query, selectedGroup]);

  const groups = useMemo(() => {
    const unique = new Set<string>();
    channels.forEach((ch) => unique.add(ch.group));
    return ['هەموو', ...Array.from(unique)];
  }, [channels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return channels.filter((ch) => {
      if (selectedGroup !== 'هەموو' && ch.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.group.toLowerCase().includes(q) ||
        (ch.country && ch.country.toLowerCase().includes(q))
      );
    });
  }, [channels, query, selectedGroup]);

  const handleCopyUrl = (channel: Channel) => {
    navigator.clipboard?.writeText(channel.url).catch(() => {});
    setCopiedId(channel.id);
    setTimeout(() => setCopiedId((curr) => (curr === channel.id ? null : curr)), 1800);
  };

  const handleExportM3u = () => {
    const m3u = exportChannelsToM3u(filtered);
    const blob = new Blob([m3u], { type: 'application/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isFavoritesView ? 'favorites.m3u' : 'channels.m3u';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      {/* Header & filter bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          <p className="text-sm text-blue-200/70 mt-1">
            {subtitle} · <span className="font-mono-nums text-white">{filtered.length}</span> {t.live.channelsWord}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 min-w-[160px] sm:flex-initial">
            <Search className="w-4 h-4 text-blue-200/60 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.favorites.searchPlaceholder}
              className="w-full sm:w-56 h-10 rounded-xl bg-white/8 border border-white/15 ps-9 pe-3 text-sm text-white placeholder:text-blue-200/45 focus:outline-none focus:border-blue-400"
            />
          </div>

          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            aria-label={t.playlistModal.categoryLabel}
            className="h-10 rounded-xl bg-[#071844] border border-white/15 px-3 text-xs font-medium text-blue-100 focus:outline-none focus:border-blue-400"
          >
            {groups.map((grp) => (
              <option key={grp} value={grp}>
                {translateCategory(grp, language)}
              </option>
            ))}
          </select>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportM3u}
              className="h-10 px-3.5 sm:px-4 rounded-xl tv-glass hover:bg-white/12 text-xs font-medium text-blue-100 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.playlists.exportM3u}
            </button>
          )}

          {isFavoritesView && channels.length > 0 && onClearFavorites && (
            <button
              type="button"
              onClick={onClearFavorites}
              className="h-10 px-3.5 sm:px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-100 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.favorites.clearAll}
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="tv-glass rounded-2xl border border-white/10 p-12 text-center space-y-3">
          <p className="text-base font-bold text-white">
            {isFavoritesView ? t.favorites.emptyTitle : t.live.noResults}
          </p>
          <p className="text-sm text-blue-200/70 max-w-md mx-auto">
            {isFavoritesView ? t.favorites.emptySubtitle : t.live.clearFilters}
          </p>
          {isFavoritesView && onBrowseChannels ? (
            <button
              type="button"
              onClick={onBrowseChannels}
              className="mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {t.favorites.browseLive}
            </button>
          ) : (
            !isFavoritesView && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="mt-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t.playlists.addM3u}
              </button>
            )
          )}
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {filtered.slice(0, visibleLimit).map((channel) => {
            const isActive = channel.id === activeChannelId;
            const isFav = favorites.has(channel.id);

            return (
              <div
                key={channel.id}
                className={`rounded-2xl p-4 tv-glass border transition-all flex flex-col justify-between gap-4 ${
                  isActive
                    ? 'border-blue-300/70 bg-blue-500/20 shadow-lg shadow-blue-600/20'
                    : 'border-white/10 hover:border-blue-300/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <ChannelAvatar name={channel.name} logo={channel.logo} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-nums text-xs text-blue-200/60">
                        {String(channel.number).padStart(3, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(channel)}
                        aria-label={isFav ? t.live.removeFav : t.live.addFav}
                        className="text-blue-200/60 hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                        />
                      </button>
                    </div>
                    <h3 className="text-sm font-bold text-white truncate mt-0.5">
                      {channel.name}
                    </h3>
                    <p className="text-xs text-blue-200/65 truncate mt-1">
                      {translateCategory(channel.group, language)}
                      {channel.language ? ` · ${translateChannelLang(channel.language, language)}` : ''}
                      {channel.country ? ` · ${channel.country}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onWatchChannel(channel)}
                    className="flex-1 h-9 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {t.favorites.watch}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(channel)}
                    title={t.favorites.copyUrl}
                    aria-label={t.favorites.copyUrl}
                    className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-blue-100 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {copiedId === channel.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {channel.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomChannel(channel.id)}
                      title={t.favorites.deleteChannel}
                      aria-label={t.favorites.deleteChannel}
                      className="w-9 h-9 rounded-xl bg-white/8 hover:bg-rose-500/25 border border-white/10 text-blue-200 hover:text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {filtered.length > visibleLimit && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 48)}
              className="h-10 px-6 rounded-xl tv-glass hover:bg-white/10 text-xs font-semibold text-blue-100 cursor-pointer font-mono-nums"
            >
              +{Math.min(48, filtered.length - visibleLimit)} ({visibleLimit}/{filtered.length})
            </button>
          </div>
        )}
        </>
      )}
    </section>
  );
}
