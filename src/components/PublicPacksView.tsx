import { useState } from 'react';
import { CheckCircle2, DownloadCloud, Loader2, Tv } from 'lucide-react';
import { PUBLIC_IPTV_PACKS } from '../data/defaultChannels';
import type { PlaylistSource, PublicPack } from '../types/iptv';

interface PublicPacksViewProps {
  playlists: PlaylistSource[];
  onLoadPack: (pack: PublicPack) => Promise<void>;
  onOpenCustomModal: () => void;
}

export function PublicPacksView({
  playlists,
  onLoadPack,
  onOpenCustomModal,
}: PublicPacksViewProps) {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleInstallPack = async (pack: PublicPack) => {
    setErrorMsg(null);
    setLoadingPackId(pack.id);
    try {
      await onLoadPack(pack);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'نەتوانرا کۆمەڵە کەناڵەکە باربکرێت.'
      );
    } finally {
      setLoadingPackId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white">کۆمەڵە کەناڵە گشتییەکان</h1>
          <p className="text-sm text-slate-400 mt-1">
            کۆمەڵە کەناڵە کراوە و یاساییەکانی جیهان و کوردستان بە یەک کرتە باربکە
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCustomModal}
          className="h-10 px-4 rounded-lg bg-[#11151C] hover:bg-[#161B24] border border-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          لینکی M3U ی تایبەت زیاد بکە
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200">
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
              className="rounded-xl p-5 bg-[#11151C] border border-slate-800/80 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{pack.category}</span>
                  <span>{pack.regionLabel}</span>
                </div>
                <h2 className="text-base font-semibold text-white">{pack.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{pack.subtitle}</p>
              </div>

              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3">
                {existing ? (
                  <div className="flex items-center justify-between w-full text-xs">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      بارکراوە (<span className="font-mono-nums">{existing.channelCount}</span>)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInstallPack(pack)}
                      disabled={isLoading}
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      نوێکردنەوە
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleInstallPack(pack)}
                    disabled={isLoading}
                    className="w-full h-10 rounded-lg bg-[#1A202C] hover:bg-rose-600 text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        بارکردن...
                      </>
                    ) : (
                      <>
                        <DownloadCloud className="w-4 h-4" />
                        بارکردنی کەناڵەکان
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#11151C] border border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#090B0F] border border-slate-800 flex items-center justify-center shrink-0">
            <Tv className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">تێبینی دەربارەی پەخشی کەناڵەکان</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              هەندێک کەناڵی نێودەوڵەتی ڕەنگە بە هۆی بلۆکی CORS ڕاستەوخۆ لە وێبگەڕدا نەکرێنەوە؛ دەتوانیت دوگمەی{' '}
              <span className="text-slate-200 font-medium">پرۆکسی</span> لە ژێر شاشەی پەخشەکەدا چالاک بکەیت.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
