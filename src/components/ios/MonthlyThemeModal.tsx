import React from 'react';
import { Check, CloudSun, Sparkles, Wind, X } from 'lucide-react';
import {
  MONTHLY_WEATHER_THEMES,
  type MonthlyWeatherTheme,
} from '../../lib/monthlyThemes';

interface MonthlyThemeModalProps {
  open: boolean;
  onClose: () => void;
  activeTheme: MonthlyWeatherTheme;
  calendarMonth: number;
  isAuto: boolean;
  effectsEnabled: boolean;
  onSelectMonth: (month: number | null) => void;
  onToggleEffects: (enabled: boolean) => void;
}

export const MonthlyThemeModal: React.FC<MonthlyThemeModalProps> = ({
  open,
  onClose,
  activeTheme,
  calendarMonth,
  isAuto,
  effectsEnabled,
  onSelectMonth,
  onToggleEffects,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="ios-card animate-ios-pop flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[30px] border border-white/15 sm:rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seasonal Live Header Preview */}
        <div
          className="relative overflow-hidden px-5 py-4 text-white"
          style={{
            background: `linear-gradient(135deg, ${activeTheme.previewGradient[0]} 0%, ${activeTheme.previewGradient[1]} 58%, ${activeTheme.previewGradient[2]} 135%)`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90 backdrop-blur-sm">
                <CloudSun className="h-3 w-3" />
                {isAuto ? `Auto · ${activeTheme.seasonRo}` : `Previzualizare · ${activeTheme.seasonRo}`}
              </div>
              <h2 className="mt-1.5 font-display text-lg font-extrabold leading-tight">
                {activeTheme.emoji} {activeTheme.nameRo} — {activeTheme.weatherTitle}
              </h2>
              <p className="mt-0.5 text-xs text-white/80">{activeTheme.weatherSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Închide temele lunare"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/25 text-white/90 transition hover:bg-black/40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Controls Bar: Auto Calendar Sync + Ambient Weather Effects */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-4 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => onSelectMonth(null)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
              isAuto
                ? 'bg-[#2E856E] text-white shadow-xs'
                : 'bg-black/[0.06] text-[#3B4540] hover:bg-black/10 dark:bg-white/10 dark:text-[#D5E6E1]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Auto (luna din calendar)
            {isAuto && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleEffects(!effectsEnabled)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
              effectsEnabled
                ? 'bg-black/[0.07] text-[#18221F] dark:bg-white/12 dark:text-white'
                : 'bg-black/[0.04] text-[#7D8984] dark:bg-white/[0.05] dark:text-[#7D9892]'
            }`}
          >
            <Wind className="h-3.5 w-3.5" />
            Efecte meteo: {effectsEnabled ? 'Pornite' : 'Oprite'}
          </button>
        </div>

        {/* 12 Monthly Weather Cards Grid */}
        <div className="ios-scroll flex-1 overflow-y-auto p-4">
          <p className="mb-3 text-[11.5px] leading-relaxed text-[#5E706A] dark:text-[#9CB8B1]">
            Pe <strong>Auto</strong>, toată aplicația își schimbă automat culorile și vremea pe
            măsură ce trec lunile (sau când previzualizezi o dată viitoare). Poți testa oricare
            dintre cele 12 luni mai jos:
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {MONTHLY_WEATHER_THEMES.map((m) => {
              const selected = activeTheme.month === m.month;
              const isCalendarMonth = m.month === calendarMonth;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => onSelectMonth(m.month)}
                  className={`group relative overflow-hidden rounded-2xl border p-2.5 text-left transition active:scale-[0.97] ${
                    selected
                      ? 'border-[var(--month-accent)] ring-2 ring-[var(--month-accent)]/35'
                      : 'border-black/[0.08] bg-black/[0.02] hover:border-black/20 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/25'
                  }`}
                >
                  {/* Seasonal Sky Preview Swatch */}
                  <div
                    className="mb-2 flex h-11 items-end justify-between rounded-xl px-2.5 py-1.5 text-white shadow-inner"
                    style={{
                      background: `linear-gradient(135deg, ${m.previewGradient[0]} 0%, ${m.previewGradient[1]} 58%, ${m.previewGradient[2]} 135%)`,
                    }}
                  >
                    <span className="text-base leading-none">{m.emoji}</span>
                    {selected ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#10222C] shadow-xs">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    ) : isCalendarMonth ? (
                      <span className="rounded-full bg-black/35 px-1.5 py-0.5 text-[9px] font-bold text-white/90">
                        Azi
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-[#18221F] dark:text-white">
                      {m.nameRo}
                    </span>
                    <span className="text-[9.5px] font-semibold text-[#7D8984] dark:text-[#90ACA5]">
                      {m.seasonRo}
                    </span>
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[10.5px] text-[#5E706A] dark:text-[#9CB8B1]">
                    {m.weatherTitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
