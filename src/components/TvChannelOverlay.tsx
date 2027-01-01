import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Lock, Play, Star, Tv, X } from 'lucide-react';
import type { AppLanguage, Channel } from '../types/iptv';
import { getDict, translateCategory } from '../i18n/translations';
import { ChannelAvatar } from './ChannelAvatar';

const PAGE_SIZE = 12;

interface TvChannelOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  channels: Channel[];
  activeChannelId: string | null;
  categories: { name: string; count: number }[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  favorites: Set<string>;
  favoriteCount: number;
  language: AppLanguage;
  onSelectChannel: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel) => void;
}

function getQualityHint(name: string): string {
  const upper = name.toUpperCase();
  if (upper.indexOf('4K') !== -1 || upper.indexOf('UHD') !== -1) return '4K';
  if (upper.indexOf('FHD') !== -1 || upper.indexOf('1080') !== -1) return 'FHD';
  if (upper.indexOf('HD') !== -1 || upper.indexOf('720') !== -1) return 'HD';
  return '';
}

export function TvChannelOverlay({
  isOpen,
  onClose,
  channels,
  activeChannelId,
  categories,
  selectedCategory,
  onSelectCategory,
  favorites,
  favoriteCount,
  language,
  onSelectChannel,
  onToggleFavorite,
}: TvChannelOverlayProps) {
  const t = getDict(language);
  const [page, setPage] = useState(0);

  const filteredChannels = useMemo(() => {
    if (selectedCategory === 'هەموو') return channels;
    if (selectedCategory === 'دڵخوازەکان') {
      return channels.filter((ch) => favorites.has(ch.id));
    }
    return channels.filter((ch) => ch.group === selectedCategory);
  }, [channels, selectedCategory, favorites]);

  const totalPages = Math.max(1, Math.ceil(filteredChannels.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  // Auto-jump to the page containing the active channel whenever opened or category changes
  useEffect(() => {
    if (!isOpen) return;
    if (activeChannelId) {
      const idx = filteredChannels.findIndex((c) => c.id === activeChannelId);
      if (idx >= 0) {
        setPage(Math.floor(idx / PAGE_SIZE));
        return;
      }
    }
    setPage(0);
  }, [isOpen, selectedCategory, activeChannelId, filteredChannels]);

  // Support hardware PageUp/PageDown & CH+/CH- page flipping inside the overlay
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const rawKey = typeof e.key === 'string' ? e.key : '';
      const keyCode = e.keyCode || 0;

      if (keyCode === 427 || keyCode === 33 || rawKey === 'PageUp' || rawKey === 'ChannelUp') {
        e.preventDefault();
        e.stopPropagation();
        setPage((p) => (p > 0 ? p - 1 : totalPages - 1));
      } else if (
        keyCode === 428 ||
        keyCode === 34 ||
        rawKey === 'PageDown' ||
        rawKey === 'ChannelDown'
      ) {
        e.preventDefault();
        e.stopPropagation();
        setPage((p) => (p + 1 < totalPages ? p + 1 : 0));
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, totalPages]);

  if (!isOpen) return null;

  const startIdx = safePage * PAGE_SIZE;
  const pageItems = filteredChannels.slice(startIdx, startIdx + PAGE_SIZE);
  const rangeStart = filteredChannels.length === 0 ? 0 : startIdx + 1;
  const rangeEnd = Math.min(startIdx + PAGE_SIZE, filteredChannels.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settings.tvChannelList}
      className="fixed inset-0 z-[130] bg-[#02081d]/97 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#041236] border-b border-sky-400/35 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-[#020921] flex items-center justify-center shrink-0">
            <Tv className="w-6 h-6" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-white truncate">
              {t.settings.tvChannelList}
            </h2>
            <p className="text-xs sm:text-sm text-sky-200/80 font-mono-nums">
              {rangeStart}–{rangeEnd} / {filteredChannels.length} {t.live.channelCountShort}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-12 px-5 rounded-2xl bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/60 text-white text-sm sm:text-base font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" />
          {t.settings.tvClose}
        </button>
      </div>

      {/* Category Filter Buttons */}
      <div className="shrink-0 px-4 sm:px-6 py-3 bg-[#030d2b] border-b border-white/10 flex flex-wrap items-center gap-2 max-h-[120px] overflow-y-auto">
        {categories.slice(0, 14).map((cat) => {
          const isActive = selectedCategory === cat.name;
          const count = cat.name === 'دڵخوازەکان' ? favoriteCount : cat.count;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              className={`h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap inline-flex items-center gap-2 border-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-amber-400 border-amber-200 text-[#03091e]'
                  : 'bg-[#081b4b] border-sky-400/25 text-sky-100 hover:bg-[#0e2a6e]'
              }`}
            >
              <span>
                {cat.name === 'هەموو'
                  ? t.live.allCategories
                  : translateCategory(cat.name, language)}
              </span>
              <span
                className={`font-mono-nums text-xs px-1.5 py-0.5 rounded ${
                  isActive ? 'bg-[#03091e]/15 text-[#03091e]' : 'bg-white/10 text-sky-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Big Numbered Satellite Channel Grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {pageItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <p className="text-lg font-bold text-white">{t.live.noResults}</p>
            <button
              type="button"
              onClick={() => onSelectCategory('هەموو')}
              className="h-12 px-6 rounded-2xl bg-sky-500 text-[#020921] text-base font-bold cursor-pointer"
            >
              {t.live.allCategories}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-[1560px] mx-auto">
            {pageItems.map((ch, idx) => {
              const isCurrent = ch.id === activeChannelId;
              const isFav = favorites.has(ch.id);
              const qHint = getQualityHint(ch.name);
              const shouldAutoFocus =
                isCurrent || (!activeChannelId && idx === 0) || (idx === 0 && !pageItems.some((item) => item.id === activeChannelId));

              return (
                <div
                  key={ch.id}
                  className={`flex items-stretch rounded-2xl border-2 overflow-hidden transition-colors ${
                    isCurrent
                      ? 'bg-gradient-to-l from-sky-600/45 to-blue-800/75 border-amber-300 shadow-lg'
                      : 'bg-[#071845] border-sky-400/25 hover:bg-[#0d286c] hover:border-sky-300/60'
                  }`}
                >
                  <button
                    type="button"
                    data-tv-autofocus={shouldAutoFocus ? 'true' : undefined}
                    onClick={() => {
                      onSelectChannel(ch);
                      onClose();
                    }}
                    className="flex-1 min-w-0 p-3.5 sm:p-4 flex items-center gap-3.5 text-start cursor-pointer"
                  >
                    <span
                      className={`min-w-[54px] h-11 px-2 rounded-xl font-mono-nums text-base sm:text-lg font-extrabold flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-amber-400 text-[#03091e]'
                          : 'bg-[#030b24] text-sky-300 border border-sky-400/30'
                      }`}
                    >
                      {String(ch.number).padStart(3, '0')}
                    </span>

                    <ChannelAvatar name={ch.name} logo={ch.logo} size="md" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base sm:text-lg font-bold text-white truncate">
                          {ch.name}
                        </span>
                        {ch.locked && <Lock className="w-4 h-4 text-amber-300 shrink-0" />}
                        {isCurrent && <Play className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs sm:text-sm text-sky-200/80">
                        <span className="truncate">{translateCategory(ch.group, language)}</span>
                        {qHint && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 text-[11px] font-bold font-mono-nums shrink-0">
                            {qHint}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch)}
                    aria-label={isFav ? t.live.removeFav : t.live.addFav}
                    className={`w-14 shrink-0 border-s border-white/10 flex items-center justify-center cursor-pointer transition-colors ${
                      isFav
                        ? 'text-amber-300 bg-amber-400/15 hover:bg-amber-400/25'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Star className={`w-6 h-6 ${isFav ? 'fill-amber-300' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Huge Receiver Pagination Bar (no scrollbar dragging needed!) */}
      <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#041236] border-t-2 border-sky-400/35 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPage((p) => (p > 0 ? p - 1 : totalPages - 1))}
          disabled={totalPages <= 1}
          className="flex-1 sm:flex-initial sm:min-w-[210px] h-14 px-5 rounded-2xl bg-[#0b2669] hover:bg-[#133891] disabled:opacity-40 border-2 border-sky-300/45 text-white text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ChevronUp className="w-6 h-6 text-amber-300" />
          {t.settings.tvPrevPage}
        </button>

        <div className="text-center px-3 shrink-0">
          <div className="font-mono-nums text-base sm:text-xl font-extrabold text-amber-300">
            {t.settings.tvPageOf} {safePage + 1} / {totalPages}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPage((p) => (p + 1 < totalPages ? p + 1 : 0))}
          disabled={totalPages <= 1}
          className="flex-1 sm:flex-initial sm:min-w-[210px] h-14 px-5 rounded-2xl bg-[#0b2669] hover:bg-[#133891] disabled:opacity-40 border-2 border-sky-300/45 text-white text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {t.settings.tvNextPage}
          <ChevronDown className="w-6 h-6 text-amber-300" />
        </button>
      </div>
    </div>
  );
}
