import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import type { AppLanguage } from '../types/iptv';
import { getDict } from '../i18n/translations';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: AppLanguage;
  compact?: boolean;
}

export function PWAInstallButton({ language, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = getDict(language);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title={t.pwa.installApp}
        aria-label={t.pwa.installApp}
        className={
          compact
            ? 'h-9 sm:h-10 px-2 sm:px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/45 text-sky-100 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0'
            : 'h-10 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className={compact ? 'hidden md:inline' : ''}>{t.pwa.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title={t.pwa.installIos}
          aria-label={t.pwa.installIos}
          className={
            compact
              ? 'h-9 sm:h-10 px-2 sm:px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sky-100 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0'
              : 'h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sky-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0'
          }
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span className={compact ? 'hidden md:inline' : ''}>{t.pwa.installIos}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              dir={t.dir}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl tv-glass-strong border border-blue-300/25 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white">{t.pwa.iosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.pwa.close}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs text-blue-100/85 leading-relaxed">
                <p>{t.pwa.iosStep1}</p>
                <p>{t.pwa.iosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                {t.pwa.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator({ language }: { language: AppLanguage }) {
  const isOnline = useOnlineStatus();
  const t = getDict(language);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 end-3 sm:end-4 z-[95] flex items-center gap-2 rounded-xl bg-amber-500/95 text-[#07194b] px-3.5 py-2 text-xs font-bold shadow-xl border border-amber-300/50"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t.pwa.offlineNotice}</span>
    </div>
  );
}
