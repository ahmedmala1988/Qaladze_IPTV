import { useState, type FormEvent } from 'react';
import { FileUp, Link2, Plus, Radio, X } from 'lucide-react';
import type { AppLanguage } from '../types/iptv';
import { getDict, translateCategory } from '../i18n/translations';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: AppLanguage;
  onImportUrl: (name: string, url: string) => Promise<void>;
  onImportFileContent: (name: string, content: string) => void;
  onAddSingleChannel: (input: {
    name: string;
    url: string;
    group: string;
    logo?: string;
  }) => void;
}

type ModalTab = 'url' | 'file' | 'single';

export function PlaylistModal({
  isOpen,
  onClose,
  language = 'ckb',
  onImportUrl,
  onImportFileContent,
  onAddSingleChannel,
}: PlaylistModalProps) {
  const t = getDict(language);
  const [tab, setTab] = useState<ModalTab>('url');
  const [playlistName, setPlaylistName] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [singleName, setSingleName] = useState('');
  const [singleUrl, setSingleUrl] = useState('');
  const [singleGroup, setSingleGroup] = useState('کوردی');
  const [singleLogo, setSingleLogo] = useState('');

  if (!isOpen) return null;

  const handleUrlSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedUrl = playlistUrl.trim();
    if (!trimmedUrl) {
      setError('تکایە ناونیشانی M3U بنووسە.');
      return;
    }

    setIsLoading(true);
    try {
      await onImportUrl(playlistName.trim() || 'لیستی M3U نوێ', trimmedUrl);
      setPlaylistName('');
      setPlaylistUrl('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'هەڵەیەک لە خوێندنەوەی لیستەکە ڕوویدا.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const content = await file.text();
      if (!content.includes('#EXTM3U') && !content.includes('http')) {
        setError('ئەم فایلە فۆرماتی دروستی M3U نییە.');
        return;
      }
      const cleanName = file.name.replace(/\.(m3u8?|txt)$/i, '') || 'فایلی M3U';
      onImportFileContent(cleanName, content);
      onClose();
    } catch {
      setError('نەتوانرا فایلەکە بخوێندرێتەوە.');
    }
  };

  const handleSingleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!singleName.trim() || !singleUrl.trim()) {
      setError('ناوی کەناڵ و ناونیشانی پەخش پێویستن.');
      return;
    }
    if (!/^https?:\/\//i.test(singleUrl.trim())) {
      setError('ناونیشانی پەخش دەبێت بە http:// یان https:// دەست پێ بکات.');
      return;
    }
    onAddSingleChannel({
      name: singleName.trim(),
      url: singleUrl.trim(),
      group: singleGroup.trim() || 'گشتی',
      logo: singleLogo.trim() || undefined,
    });
    setSingleName('');
    setSingleUrl('');
    setSingleLogo('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-md p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl tv-glass-strong border border-blue-300/20 shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <h2 id="playlist-modal-title" className="text-base font-bold text-white">
            {t.playlistModal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.vod.close}
            className="w-9 h-9 rounded-xl hover:bg-white/10 text-blue-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#040e2d]/80 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setTab('url');
                setError(null);
              }}
              className={`py-2 px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'url'
                  ? 'bg-blue-600/80 text-white'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.playlistModal.tabUrl}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('file');
                setError(null);
              }}
              className={`py-2 px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'file'
                  ? 'bg-blue-600/80 text-white'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <FileUp className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.playlistModal.tabFile}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('single');
                setError(null);
              }}
              className={`py-2 px-1.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'single'
                  ? 'bg-blue-600/80 text-white'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.playlistModal.tabSingle}</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {error && (
            <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-100">
              {error}
            </div>
          )}

          {tab === 'url' && (
            <form onSubmit={handleUrlSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-blue-100 mb-1.5">
                  {t.playlistModal.listNameLabel}
                </label>
                <input
                  type="text"
                  value={playlistName}
                  onChange={(e) => setPlaylistName(e.target.value)}
                  placeholder={t.playlistModal.listNamePlaceholder}
                  className="w-full h-10 rounded-xl bg-[#040e2d]/80 border border-white/15 px-3 text-sm text-white placeholder:text-blue-200/40 focus:outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100 mb-1.5">
                  {t.playlistModal.urlLabel}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={playlistUrl}
                  onChange={(e) => setPlaylistUrl(e.target.value)}
                  placeholder="https://example.com/playlist.m3u"
                  className="w-full h-10 rounded-xl bg-[#040e2d]/80 border border-white/15 px-3 text-sm font-mono-nums text-white placeholder:text-blue-200/40 focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {t.playlistModal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-50 text-white transition-colors cursor-pointer"
                >
                  {isLoading ? t.playlistModal.loadingBtn : t.playlistModal.importBtn}
                </button>
              </div>
            </form>
          )}

          {tab === 'file' && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-300/35 bg-[#040e2d]/70 p-8 text-center hover:border-blue-300/70 transition-colors cursor-pointer">
                <FileUp className="w-8 h-8 text-blue-300 mb-3" />
                <span className="text-sm font-semibold text-white">
                  {t.playlistModal.dropTitle}
                </span>
                <span className="text-xs text-blue-200/60 mt-1">
                  {t.playlistModal.dropSubtitle}
                </span>
                <input
                  type="file"
                  accept=".m3u,.m3u8,.txt"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {tab === 'single' && (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    {t.playlistModal.channelNameLabel}
                  </label>
                  <input
                    type="text"
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="AVA Sport"
                    className="w-full h-10 rounded-xl bg-[#040e2d]/80 border border-white/15 px-3 text-sm text-white placeholder:text-blue-200/40 focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    {t.playlistModal.categoryLabel}
                  </label>
                  <select
                    value={singleGroup}
                    onChange={(e) => setSingleGroup(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#040e2d] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-blue-400"
                  >
                    {['کوردی', 'هەواڵ', 'وەرزش', 'فیلم و سینەما', 'بەڵگەنامەیی', 'منداڵان', 'موزیک', 'گشتی'].map(
                      (grp) => (
                        <option key={grp} value={grp}>
                          {translateCategory(grp, language)}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100 mb-1.5">
                  {t.playlistModal.streamUrlLabel}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={singleUrl}
                  onChange={(e) => setSingleUrl(e.target.value)}
                  placeholder="https://example.com/live/stream.m3u8"
                  className="w-full h-10 rounded-xl bg-[#040e2d]/80 border border-white/15 px-3 text-sm font-mono-nums text-white placeholder:text-blue-200/40 focus:outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-100 mb-1.5">
                  {t.playlistModal.logoUrlLabel}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={singleLogo}
                  onChange={(e) => setSingleLogo(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="w-full h-10 rounded-xl bg-[#040e2d]/80 border border-white/15 px-3 text-sm font-mono-nums text-white placeholder:text-blue-200/40 focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {t.playlistModal.cancel}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.playlistModal.addBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
