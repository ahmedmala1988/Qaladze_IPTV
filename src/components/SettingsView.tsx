import {
  Clock,
  Globe,
  Keyboard,
  MonitorSmartphone,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Tv,
  Zap,
} from 'lucide-react';
import type { AppSettings, QualityPreset } from '../types/iptv';
import { getDict } from '../i18n/translations';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetSettings: () => void;
  onClearFavorites: () => void;
  onResetPlaylists: () => void;
  favoriteCount: number;
  customPlaylistCount: number;
  isTvModeActive?: boolean;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ icon, title, description, checked, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className="w-full tv-glass hover:bg-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 text-start transition-colors cursor-pointer"
    >
      <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/25 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <p className="text-xs text-blue-200/70 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>

      <span
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
          checked ? 'bg-blue-500 justify-start' : 'bg-white/15 justify-end'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-md" />
      </span>
    </button>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
  onClearFavorites,
  onResetPlaylists,
  favoriteCount,
  customPlaylistCount,
  isTvModeActive = false,
}: SettingsViewProps) {
  const t = getDict(settings.language);

  const qualityOptions: { id: QualityPreset; title: string; desc: string }[] = [
    { id: 'full', title: t.settings.qualityFullTitle, desc: t.settings.qualityFullDesc },
    { id: 'auto', title: t.settings.qualityAutoTitle, desc: t.settings.qualityAutoDesc },
    { id: '4k', title: t.settings.quality4kTitle, desc: t.settings.quality4kDesc },
    { id: 'hd', title: t.settings.qualityHdTitle, desc: t.settings.qualityHdDesc },
    { id: 'sd', title: t.settings.qualitySdTitle, desc: t.settings.qualitySdDesc },
  ];

  const shortcuts: { keys: string; desc: string }[] = [
    { keys: 'Ctrl+K / /', desc: t.settings.shortcutSearch },
    { keys: '0–9', desc: t.settings.shortcutJump },
    { keys: '↑ / ↓', desc: t.settings.shortcutSwitch },
    { keys: 'Space / K', desc: t.settings.shortcutPlayPause },
    { keys: 'F', desc: t.settings.shortcutFullscreen },
    { keys: 'M', desc: t.settings.shortcutMute },
    { keys: 'Esc', desc: t.settings.shortcutEsc },
  ];

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Settings className="w-5 h-5 text-white" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-white">{t.settings.title}</h1>
            <p className="text-xs sm:text-sm text-blue-200/70 mt-0.5">{t.settings.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="w-full sm:w-auto h-10 px-4 rounded-xl tv-glass hover:bg-white/10 text-xs font-medium text-blue-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          {t.settings.resetBtn}
        </button>
      </div>

      {/* App Language Selector with flag icons */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-white">
          <Globe className="w-4 h-4 text-sky-300" />
          <div>
            <h2 className="text-lg font-bold">{t.settings.languageSectionTitle}</h2>
            <p className="text-xs text-blue-200/65">{t.settings.languageSectionDesc}</p>
          </div>
        </div>
        <LanguageSwitcher
          language={settings.language}
          onChange={(lang) => onUpdateSettings({ language: lang })}
          variant="settings"
        />
      </div>

      {/* Default Quality */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-white">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <h2 className="text-lg font-bold">{t.settings.defaultQualityTitle}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {qualityOptions.map((opt) => {
            const active = settings.defaultQuality === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ defaultQuality: opt.id })}
                className={`rounded-2xl p-4 text-start transition-all border cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-blue-500/35 to-indigo-600/35 border-blue-300/70 shadow-lg shadow-blue-600/20'
                    : 'tv-glass border-white/10 hover:border-blue-400/35'
                }`}
              >
                <p className="text-sm font-bold text-white flex items-center justify-between gap-2">
                  <span>{opt.title}</span>
                  {opt.id === 'full' && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                </p>
                <p className="text-[11px] text-blue-200/70 mt-1.5 leading-relaxed">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Behavior toggles */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-white">{t.settings.behaviorTitle}</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <ToggleRow
            icon={<Tv className="w-5 h-5 text-sky-300" />}
            title={t.settings.tvModeTitle}
            description={t.settings.tvModeDesc}
            checked={isTvModeActive}
            onChange={(val) => onUpdateSettings({ tvMode: val ? 'on' : 'off' })}
          />
          <ToggleRow
            icon={<Zap className="w-5 h-5 text-amber-300" />}
            title={t.settings.fastZapTitle}
            description={t.settings.fastZapDesc}
            checked={settings.fastZapMode}
            onChange={(val) => onUpdateSettings({ fastZapMode: val })}
          />
          <ToggleRow
            icon={<Shield className="w-5 h-5 text-emerald-300" />}
            title={t.settings.autoProxyTitle}
            description={t.settings.autoProxyDesc}
            checked={settings.autoProxyFallback}
            onChange={(val) => onUpdateSettings({ autoProxyFallback: val })}
          />
          <ToggleRow
            icon={<Tv className="w-5 h-5 text-sky-300" />}
            title={t.settings.quickStripTitle}
            description={t.settings.quickStripDesc}
            checked={settings.showQuickStrip}
            onChange={(val) => onUpdateSettings({ showQuickStrip: val })}
          />
          <ToggleRow
            icon={<MonitorSmartphone className="w-5 h-5 text-violet-300" />}
            title={t.settings.autoNextTitle}
            description={t.settings.autoNextDesc}
            checked={settings.autoPlayNextEpisode}
            onChange={(val) => onUpdateSettings({ autoPlayNextEpisode: val })}
          />
          <ToggleRow
            icon={<Clock className="w-5 h-5 text-cyan-300" />}
            title={t.settings.clock24Title}
            description={t.settings.clock24Desc}
            checked={settings.clock24h}
            onChange={(val) => onUpdateSettings({ clock24h: val })}
          />
        </div>
      </div>

      {/* TV Remote & Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 tv-glass rounded-2xl p-5 space-y-4 border border-white/10">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-blue-300" />
            <h2 className="text-base font-bold text-white">{t.settings.shortcutsTitle}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {shortcuts.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3.5 py-2.5 border border-white/5"
              >
                <span className="text-xs text-blue-100/85">{item.desc}</span>
                <kbd
                  dir="ltr"
                  className="px-2 py-1 rounded-lg bg-[#051238] border border-blue-400/35 text-[11px] font-mono-nums text-blue-200 shrink-0"
                >
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        {/* Data Management */}
        <div className="tv-glass rounded-2xl p-5 space-y-4 border border-white/10 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-300" />
              <h2 className="text-base font-bold text-white">{t.settings.dataTitle}</h2>
            </div>
            <p className="text-xs text-blue-200/70 leading-relaxed">{t.settings.dataDesc}</p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onClearFavorites}
              disabled={favoriteCount === 0}
              className="w-full h-10 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-45 border border-rose-400/30 text-xs font-semibold text-rose-100 flex items-center justify-between px-4 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{t.settings.clearFavorites}</span>
              <span className="font-mono-nums">{favoriteCount}</span>
            </button>
            <button
              type="button"
              onClick={onResetPlaylists}
              disabled={customPlaylistCount === 0}
              className="w-full h-10 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-45 border border-white/15 text-xs font-semibold text-blue-100 flex items-center justify-between px-4 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{t.settings.resetPlaylists}</span>
              <span className="font-mono-nums">{customPlaylistCount}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-platform & PWA install */}
      <div className="tv-glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/25 flex items-center justify-center shrink-0">
            <MonitorSmartphone className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{t.settings.pwaTitle}</h3>
            <p className="text-xs text-blue-200/70 mt-1 leading-relaxed">{t.settings.pwaDesc}</p>
          </div>
        </div>
        <PWAInstallButton language={settings.language} />
      </div>
    </section>
  );
}
