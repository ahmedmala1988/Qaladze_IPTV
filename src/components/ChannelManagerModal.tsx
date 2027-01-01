import { useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  KeyRound,
  Lock,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Unlock,
  X,
  Hash,
} from 'lucide-react';
import type { AppLanguage, Channel, ChannelOverride } from '../types/iptv';
import { getDict, translateCategory } from '../i18n/translations';
import { ChannelAvatar } from './ChannelAvatar';

type ManagerTab = 'all' | 'locked' | 'hidden' | 'favorites' | 'edited';

const CATEGORY_SUGGESTIONS = [
  'هەواڵ',
  'وەرزش',
  'منداڵان',
  'فیلم و سینەما',
  'کوردی',
  'موزیک',
  'بەڵگەنامەیی',
  'گشتی',
];

interface ChannelManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  channels: Channel[];
  favorites: Set<string>;
  overrides: Record<string, ChannelOverride>;
  language: AppLanguage;
  parentalPin: string;
  isPinSessionUnlocked: boolean;
  onRequestPinUnlock: (purpose: 'unlock' | 'change', onSuccess: () => void) => void;
  onLockSession: () => void;
  onUpdatePin: (newPin: string) => void;
  onMoveChannel: (channelId: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
  onReorderChannels: (draggedId: string, targetId: string) => void;
  onEditChannel: (
    channelId: string,
    patch: { name: string; group: string; number: number }
  ) => void;
  onToggleLock: (channel: Channel) => void;
  onToggleHide: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel) => void;
  onDeleteCustomChannel: (channelId: string) => void;
  onResetSingleChannel: (channelId: string) => void;
  onRenumberAll: () => void;
  onResetAllChanges: () => void;
}

export function ChannelManagerModal({
  isOpen,
  onClose,
  channels,
  favorites,
  overrides,
  language,
  parentalPin,
  isPinSessionUnlocked,
  onRequestPinUnlock,
  onLockSession,
  onUpdatePin,
  onMoveChannel,
  onReorderChannels,
  onEditChannel,
  onToggleLock,
  onToggleHide,
  onToggleFavorite,
  onDeleteCustomChannel,
  onResetSingleChannel,
  onRenumberAll,
  onResetAllChanges,
}: ChannelManagerModalProps) {
  const t = getDict(language);
  const cm = t.channelManager;

  const [activeTab, setActiveTab] = useState<ManagerTab>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftGroup, setDraftGroup] = useState('');
  const [draftNumber, setDraftNumber] = useState('');

  const [showPinPanel, setShowPinPanel] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinError, setPinError] = useState('');

  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const listRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const deferredSearch = useDeferredValue(search);

  const categoryList = useMemo(() => {
    const set = new Set<string>(CATEGORY_SUGGESTIONS);
    channels.forEach((ch) => {
      if (ch.group) set.add(ch.group);
    });
    return Array.from(set);
  }, [channels]);

  const counts = useMemo(() => {
    let locked = 0;
    let hidden = 0;
    let fav = 0;
    let edited = 0;
    for (const ch of channels) {
      if (ch.locked) locked++;
      if (ch.hidden) hidden++;
      if (favorites.has(ch.id)) fav++;
      if (overrides[ch.id] && (overrides[ch.id].name || overrides[ch.id].group || overrides[ch.id].number !== undefined)) {
        edited++;
      }
    }
    return { all: channels.length, locked, hidden, fav, edited };
  }, [channels, favorites, overrides]);

  const filteredChannels = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return channels.filter((ch) => {
      if (activeTab === 'locked' && !ch.locked) return false;
      if (activeTab === 'hidden' && !ch.hidden) return false;
      if (activeTab === 'favorites' && !favorites.has(ch.id)) return false;
      if (
        activeTab === 'edited' &&
        !(
          overrides[ch.id] &&
          (overrides[ch.id].name ||
            overrides[ch.id].group ||
            overrides[ch.id].number !== undefined)
        )
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && ch.group !== categoryFilter) return false;
      if (q) {
        const hit =
          ch.name.toLowerCase().includes(q) ||
          ch.group.toLowerCase().includes(q) ||
          String(ch.number).includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [channels, activeTab, favorites, overrides, categoryFilter, deferredSearch]);

  useEffect(() => {
    setVisibleLimit(60);
  }, [activeTab, categoryFilter, deferredSearch, isOpen]);

  const hasMoreChannels = filteredChannels.length > visibleLimit;

  useEffect(() => {
    if (!isOpen || !hasMoreChannels) return;
    const root = listRef.current;
    const sentinel = loadMoreRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') {
      const onScroll = () => {
        if (root.scrollTop + root.clientHeight >= root.scrollHeight - 200) {
          setVisibleLimit((prev) => Math.min(prev + 60, filteredChannels.length));
        }
      };
      root.addEventListener('scroll', onScroll, { passive: true });
      return () => root.removeEventListener('scroll', onScroll);
    }
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit((prev) => Math.min(prev + 60, filteredChannels.length));
        }
      },
      { root, rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, hasMoreChannels, filteredChannels.length, visibleLimit]);

  if (!isOpen) return null;

  const canReorder = activeTab === 'all' && categoryFilter === 'all' && !search.trim();

  const startEdit = (ch: Channel) => {
    setEditingId(ch.id);
    setDraftName(ch.name);
    setDraftGroup(ch.group);
    setDraftNumber(String(ch.number));
  };

  const saveEdit = (ch: Channel) => {
    const trimmedName = draftName.trim();
    const parsedNum = parseInt(draftNumber, 10);
    onEditChannel(ch.id, {
      name: trimmedName || ch.name,
      group: draftGroup.trim() || ch.group,
      number: Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : ch.number,
    });
    setEditingId(null);
  };

  const handlePinSave = () => {
    if (!/^\d{4}$/.test(newPin)) {
      setPinError(cm.toastPinInvalid);
      return;
    }
    const doSave = () => {
      onUpdatePin(newPin);
      setNewPin('');
      setPinError('');
    };
    if (isPinSessionUnlocked || parentalPin === '0000') {
      doSave();
    } else {
      onRequestPinUnlock('change', doSave);
    }
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', id);
    } catch {
      // ignore
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== id) setDragOverId(id);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      onReorderChannels(sourceId, targetId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const tabs: { id: ManagerTab; label: string; count: number }[] = [
    { id: 'all', label: cm.tabAll, count: counts.all },
    { id: 'favorites', label: cm.tabFavorites, count: counts.fav },
    { id: 'locked', label: cm.tabLocked, count: counts.locked },
    { id: 'hidden', label: cm.tabHidden, count: counts.hidden },
    { id: 'edited', label: cm.tabEdited, count: counts.edited },
  ];

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
      onClick={onClose}
    >
      <div
        dir={t.dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] rounded-3xl tv-glass-strong border border-blue-300/25 shadow-2xl shadow-black/60 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">{cm.title}</h2>
              <p className="text-[11px] sm:text-xs text-blue-200/70 truncate">{cm.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPinPanel((v) => !v)}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                showPinPanel || isPinSessionUnlocked
                  ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                  : 'bg-white/8 hover:bg-white/15 border-white/15 text-blue-100'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{cm.pinSettingsBtn}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={cm.cancel}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional PIN Settings Panel */}
        {showPinPanel && (
          <div className="px-4 sm:px-5 py-3.5 bg-amber-500/10 border-b border-amber-300/20 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                <Lock className="w-3.5 h-3.5" />
                <span>{cm.pinSettingsTitle}</span>
              </div>
              <p className="text-[11px] text-amber-100/70">
                {isPinSessionUnlocked ? cm.pinSessionUnlocked : cm.pinDefaultNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPinSessionUnlocked ? (
                <button
                  type="button"
                  onClick={onLockSession}
                  className="h-8 px-3 rounded-xl bg-amber-400/25 hover:bg-amber-400/35 border border-amber-300/40 text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  {cm.pinLockNow}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestPinUnlock('unlock', () => undefined)}
                  className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3 h-3" />
                  {cm.pinUnlockSession}
                </button>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => {
                    setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinError('');
                  }}
                  placeholder={cm.pinNewPlaceholder}
                  className="w-32 h-8 rounded-xl bg-[#040d28]/90 border border-white/20 px-2.5 text-xs text-white placeholder:text-blue-200/45 font-mono-nums focus:outline-none focus:border-amber-300"
                />
                <button
                  type="button"
                  onClick={handlePinSave}
                  className="h-8 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#07194b] text-xs font-bold cursor-pointer"
                >
                  {cm.pinSaveBtn}
                </button>
              </div>
              {pinError && <p className="w-full text-[11px] text-rose-300 font-semibold">{pinError}</p>}
            </div>
          </div>
        )}

        {/* Tabs & Search / Batch Toolbar */}
        <div className="p-3.5 sm:px-5 border-b border-white/10 space-y-3 bg-[#051236]/50">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-l from-sky-400 to-blue-500 text-[#03091e] font-bold'
                        : 'bg-white/[0.06] text-blue-100 hover:bg-white/12 border border-white/10'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono-nums text-[10px] ${
                        active ? 'text-[#03091e]/80' : 'text-blue-200/55'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRenumberAll}
                className="h-8 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Hash className="w-3.5 h-3.5" />
                {cm.renumberBtn}
              </button>

              {!confirmResetAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(true)}
                  className="h-8 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 text-[11px] font-semibold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{cm.resetAllBtn}</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllChanges();
                      setConfirmResetAll(false);
                    }}
                    className="h-8 px-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {cm.confirmResetYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(false)}
                    className="h-8 px-2.5 rounded-xl bg-white/10 text-slate-200 text-[11px] font-semibold cursor-pointer"
                  >
                    {cm.cancel}
                  </button>
                </div>
              )}
            </div>
          </div>

          {confirmResetAll && (
            <p className="text-[11px] text-rose-200 bg-rose-500/10 border border-rose-400/20 rounded-xl px-3 py-2">
              {cm.confirmReset}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-sky-300/70 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={cm.searchPlaceholder}
                className="w-full h-9 rounded-xl bg-[#040d28]/95 border border-white/15 ps-9 pe-8 text-xs text-white placeholder:text-blue-200/45 focus:outline-none focus:border-sky-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 sm:w-48 rounded-xl bg-[#040d28]/95 border border-white/15 px-3 text-xs text-white focus:outline-none focus:border-sky-400"
            >
              <option value="all">{cm.allCategories}</option>
              {categoryList.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(cat, language)}
                </option>
              ))}
            </select>
          </div>

          {canReorder && (
            <p className="text-[11px] text-blue-200/55 flex items-center gap-1.5">
              <GripVertical className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>{cm.dragHint}</span>
            </p>
          )}
        </div>

        {/* Channel Rows */}
        <div ref={listRef} className="flex-1 overflow-y-auto divide-y divide-white/[0.06] px-2 sm:px-3 py-1">
          {filteredChannels.length === 0 ? (
            <div className="py-16 text-center space-y-1.5">
              <p className="text-sm font-bold text-white">{cm.emptyTitle}</p>
              <p className="text-xs text-blue-200/60">{cm.emptySubtitle}</p>
            </div>
          ) : (
            filteredChannels.slice(0, visibleLimit).map((ch, idx) => {
              const isEditing = editingId === ch.id;
              const isFav = favorites.has(ch.id);
              const override = overrides[ch.id];
              const isEdited = Boolean(
                override &&
                  (override.name || override.group || override.number !== undefined)
              );
              const isDragTarget = dragOverId === ch.id && draggedId !== ch.id;

              return (
                <div
                  key={ch.id}
                  draggable={canReorder && !isEditing}
                  onDragStart={(e) => canReorder && !isEditing && handleDragStart(e, ch.id)}
                  onDragOver={(e) => canReorder && handleDragOver(e, ch.id)}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={(e) => canReorder && handleDrop(e, ch.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`rounded-2xl my-1 px-2.5 sm:px-3 py-2.5 transition-all ${
                    isDragTarget
                      ? 'bg-sky-500/25 ring-2 ring-sky-300/70'
                      : draggedId === ch.id
                      ? 'opacity-45 bg-white/5'
                      : ch.hidden
                      ? 'bg-white/[0.02] opacity-65'
                      : 'hover:bg-white/[0.05]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-blue-200/65 mb-1">
                            {cm.nameLabel}
                          </label>
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit(ch);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full h-9 rounded-xl bg-[#040d28] border border-sky-400/60 px-3 text-xs text-white focus:outline-none"
                            autoFocus
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] text-blue-200/65 mb-1">
                            {cm.categoryLabel}
                          </label>
                          <select
                            value={draftGroup}
                            onChange={(e) => setDraftGroup(e.target.value)}
                            className="w-full h-9 rounded-xl bg-[#040d28] border border-white/20 px-2.5 text-xs text-white focus:outline-none focus:border-sky-400"
                          >
                            {categoryList.map((cat) => (
                              <option key={cat} value={cat}>
                                {translateCategory(cat, language)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] text-blue-200/65 mb-1">
                            {cm.numberLabel}
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftNumber}
                            onChange={(e) => setDraftNumber(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit(ch);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full h-9 rounded-xl bg-[#040d28] border border-white/20 px-3 text-xs font-mono-nums text-white focus:outline-none focus:border-sky-400"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
                        >
                          {cm.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(ch)}
                          className="h-8 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#03140e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {cm.save}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                      {/* Drag handle + channel info */}
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span
                          className={`text-sky-200/40 shrink-0 ${
                            canReorder ? 'cursor-grab active:cursor-grabbing hover:text-sky-200' : 'opacity-25'
                          }`}
                          title={cm.dragHint}
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>

                        <span className="font-mono-nums text-[11px] font-semibold text-sky-300 w-8 text-center shrink-0">
                          {String(ch.number).padStart(3, '0')}
                        </span>

                        <ChannelAvatar name={ch.name} logo={ch.logo} size="sm" />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[13px] font-semibold text-white truncate">
                              {ch.name}
                            </p>
                            {ch.locked && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[9px] font-bold inline-flex items-center gap-0.5">
                                <Lock className="w-2.5 h-2.5" />
                                {cm.lockedBadge}
                              </span>
                            )}
                            {ch.hidden && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-500/30 text-slate-200 text-[9px] font-bold inline-flex items-center gap-0.5">
                                <EyeOff className="w-2.5 h-2.5" />
                                {cm.hiddenBadge}
                              </span>
                            )}
                            {isEdited && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 text-[9px] font-bold">
                                {cm.editedBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-blue-200/60 truncate">
                            {translateCategory(ch.group, language)}
                          </p>
                        </div>
                      </div>

                      {/* Move + Actions */}
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() => onMoveChannel(ch.id, 'top')}
                          disabled={idx === 0 && canReorder}
                          title={cm.moveTop}
                          aria-label={cm.moveTop}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-blue-100 flex items-center justify-center cursor-pointer disabled:cursor-default"
                        >
                          <ChevronsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveChannel(ch.id, 'up')}
                          disabled={idx === 0 && canReorder}
                          title={cm.moveUp}
                          aria-label={cm.moveUp}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-blue-100 flex items-center justify-center cursor-pointer disabled:cursor-default"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveChannel(ch.id, 'down')}
                          disabled={idx === filteredChannels.length - 1 && canReorder}
                          title={cm.moveDown}
                          aria-label={cm.moveDown}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-blue-100 flex items-center justify-center cursor-pointer disabled:cursor-default"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveChannel(ch.id, 'bottom')}
                          disabled={idx === filteredChannels.length - 1 && canReorder}
                          title={cm.moveBottom}
                          aria-label={cm.moveBottom}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-blue-100 flex items-center justify-center cursor-pointer disabled:cursor-default"
                        >
                          <ChevronsDown className="w-3.5 h-3.5" />
                        </button>

                        <span className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" />

                        <button
                          type="button"
                          onClick={() => startEdit(ch)}
                          title={cm.edit}
                          aria-label={cm.edit}
                          className="w-8 h-8 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 text-sky-200 flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleLock(ch)}
                          title={ch.locked ? cm.unlock : cm.lock}
                          aria-label={ch.locked ? cm.unlock : cm.lock}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                            ch.locked
                              ? 'bg-amber-400/25 text-amber-200 hover:bg-amber-400/35'
                              : 'bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white'
                          }`}
                        >
                          {ch.locked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleHide(ch)}
                          title={ch.hidden ? cm.unhide : cm.hide}
                          aria-label={ch.hidden ? cm.unhide : cm.hide}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                            ch.hidden
                              ? 'bg-slate-500/35 text-white hover:bg-slate-500/50'
                              : 'bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white'
                          }`}
                        >
                          {ch.hidden ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleFavorite(ch)}
                          title={cm.favorite}
                          aria-label={cm.favorite}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                            isFav
                              ? 'bg-amber-400/20 text-amber-300'
                              : 'bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                        </button>

                        {isEdited && (
                          <button
                            type="button"
                            onClick={() => onResetSingleChannel(ch.id)}
                            title={cm.resetChannel}
                            aria-label={cm.resetChannel}
                            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-blue-200 flex items-center justify-center cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {ch.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomChannel(ch.id)}
                            title={cm.deleteChannel}
                            aria-label={cm.deleteChannel}
                            className="w-8 h-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
          {hasMoreChannels && (
            <div ref={loadMoreRef} className="py-3 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => Math.min(prev + 60, filteredChannels.length))}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-sky-200 cursor-pointer font-mono-nums"
              >
                +{Math.min(60, filteredChannels.length - visibleLimit)} ({visibleLimit}/{filteredChannels.length})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
