import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import type { AppLanguage } from '../types/iptv';
import { getDict } from '../i18n/translations';

export type PinPurpose = 'watch' | 'unlock' | 'change';

interface PinPromptModalProps {
  isOpen: boolean;
  purpose: PinPurpose;
  expectedPin: string;
  channelName?: string;
  language: AppLanguage;
  onSuccess: () => void;
  onClose: () => void;
}

export function PinPromptModal({
  isOpen,
  purpose,
  expectedPin,
  channelName,
  language,
  onSuccess,
  onClose,
}: PinPromptModalProps) {
  const t = getDict(language);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDigits('');
      setError(false);
    }
  }, [isOpen]);

  const submitPin = (candidate: string) => {
    if (candidate === expectedPin) {
      setError(false);
      setDigits('');
      onSuccess();
    } else {
      setError(true);
      setDigits('');
    }
  };

  const appendDigit = (d: string) => {
    if (digits.length >= 4) return;
    setError(false);
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      window.setTimeout(() => submitPin(next), 90);
    }
  };

  const removeLast = () => {
    setError(false);
    setDigits((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        removeLast();
      } else if (e.key === 'Enter' && digits.length === 4) {
        submitPin(digits);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const subtitle =
    purpose === 'watch'
      ? t.pin.subtitleWatch
      : purpose === 'change'
      ? t.pin.subtitleChange
      : t.pin.subtitleUnlock;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={t.dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl tv-glass-strong border border-blue-300/25 shadow-2xl shadow-black/60 p-5 sm:p-6 space-y-4 sm:space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#07194b] flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">{t.pin.title}</h2>
              {channelName && (
                <p className="text-xs font-semibold text-amber-300 truncate max-w-[190px]">
                  {channelName}
                </p>
              )}
              <p className="text-[11px] text-blue-200/75 mt-0.5">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.pin.cancel}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PIN Dot Indicators */}
        <div className="space-y-2">
          <div dir="ltr" className="flex items-center justify-center gap-3.5 py-2">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < digits.length;
              return (
                <div
                  key={idx}
                  className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all ${
                    error
                      ? 'border-rose-400 bg-rose-500/20'
                      : filled
                      ? 'border-sky-300 bg-sky-400/25 scale-105'
                      : 'border-white/20 bg-[#040d28]/80'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full transition-all ${
                      filled ? 'bg-white scale-100' : 'bg-white/15 scale-75'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          {error ? (
            <p className="text-center text-xs font-semibold text-rose-300">{t.pin.wrongPin}</p>
          ) : (
            <p className="text-center text-[11px] text-blue-200/55">{t.pin.defaultHint}</p>
          )}
        </div>

        {/* Smart TV Numeric Keypad */}
        <div dir="ltr" className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="h-12 rounded-2xl bg-white/8 hover:bg-sky-400/25 border border-white/10 text-lg font-mono-nums font-bold text-white transition-colors cursor-pointer active:scale-95"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError(false);
            }}
            className="h-12 rounded-2xl bg-white/5 hover:bg-white/12 border border-white/10 text-xs font-semibold text-blue-200 transition-colors cursor-pointer"
          >
            {t.pin.clear}
          </button>
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="h-12 rounded-2xl bg-white/8 hover:bg-sky-400/25 border border-white/10 text-lg font-mono-nums font-bold text-white transition-colors cursor-pointer active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={removeLast}
            aria-label={t.pin.clear}
            className="h-12 rounded-2xl bg-white/5 hover:bg-white/12 border border-white/10 text-blue-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
        >
          {t.pin.cancel}
        </button>
      </div>
    </div>
  );
}
