import React from 'react';
import { Droplets, Minus, Plus } from 'lucide-react';

interface WaterWaveCardProps {
  waterMl: number;
  onAddWater: (deltaMl: number) => void;
  readOnly?: boolean;
}

/**
 * Interactive Hydration Strip with animated dual-layer SVG ocean waves
 * rising smoothly as daily water intake progresses toward 2.25 L.
 */
export const WaterWaveCard: React.FC<WaterWaveCardProps> = ({
  waterMl,
  onAddWater,
  readOnly = false,
}) => {
  const pct = readOnly ? 0 : Math.min(100, Math.round((waterMl / 2250) * 100));
  // Visual wave fill stays subtle (between 14% and 92%) so controls always stay crystal-clear
  const waveHeightPct = readOnly ? 18 : waterMl <= 0 ? 12 : Math.min(92, Math.max(22, pct * 0.88));

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#DCF1F9] via-[#E8F6FB] to-[#E4F6F0] p-4 dark:from-[#0E2E3E] dark:via-[#102938] dark:to-[#112A30]">
      {/* Animated Rising Liquid Ocean Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
        style={{ height: `${waveHeightPct}%` }}
      >
        {/* Back gentle wave */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="animate-wave-reverse absolute -top-3.5 left-0 h-5 w-[200%] text-[#2495BC]/18 dark:text-[#45C8EE]/20"
        >
          <path
            d="M0,48 C150,96 300,0 450,48 C600,96 750,0 900,48 C1050,96 1150,24 1200,48 L1200,120 L0,120 Z"
            fill="currentColor"
          />
        </svg>
        {/* Front primary wave */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="animate-wave-slow absolute -top-2.5 left-0 h-4 w-[200%] text-[#2495BC]/24 dark:text-[#45C8EE]/28"
        >
          <path
            d="M0,40 C200,90 400,0 600,40 C800,80 1000,0 1200,40 L1200,120 L0,120 Z"
            fill="currentColor"
          />
        </svg>
        <div className="h-full w-full bg-gradient-to-b from-[#2495BC]/20 to-[#1F83A8]/30 dark:from-[#45C8EE]/24 dark:to-[#2B9EC7]/34" />
      </div>

      {/* Foreground Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2F95B8] to-[#4DB8D8] text-white shadow-[0_6px_16px_rgba(47,149,184,0.32)]">
            <Droplets className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-bold text-[#18221F] dark:text-white">Apă</span>
              {waterMl >= 2250 ? (
                <span className="animate-check-pop rounded-full bg-[#38A169]/20 px-2 py-0.5 text-[10px] font-bold text-[#1F7549] dark:text-[#61CF93]">
                  2.25 L ✓
                </span>
              ) : waterMl >= 500 ? (
                <span className="rounded-full bg-[#2F95B8]/18 px-2 py-0.5 text-[10px] font-bold text-[#1E6F8D] dark:text-[#5CC3E3]">
                  Dimineață ✓
                </span>
              ) : null}
            </div>
            <div className="text-xs font-medium text-[#56635E] tabular-nums dark:text-[#9AA7A1]">
              {readOnly ? (
                <span>Țintă zilnică: 2.25 L (3 sticle × 750 ml)</span>
              ) : (
                <>
                  <strong className="text-[#18221F] dark:text-white">
                    {(waterMl / 1000).toFixed(2)}
                  </strong>{' '}
                  / 2.25 L · {pct}%
                </>
              )}
            </div>
          </div>
        </div>

        {readOnly ? (
          <span className="shrink-0 rounded-full bg-[#2F95B8]/14 px-3 py-1 text-[11px] font-bold text-[#1D6E8A] dark:bg-[#5CC3E3]/18 dark:text-[#7FD3EE]">
            2.25 L
          </span>
        ) : (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {waterMl >= 750 && (
              <button
                type="button"
                onClick={() => onAddWater(-750)}
                aria-label="Scade 750 ml (1 sticlă)"
                title="Scade 750 ml (1 sticlă)"
                className="inline-flex h-8 items-center gap-0.5 rounded-full bg-[#FAF8F2]/88 px-2 text-[11px] font-bold text-[#56635E] shadow-2xs backdrop-blur-xs transition hover:bg-[#FAF8F2] active:scale-90 tabular-nums dark:bg-[#173442]/92 dark:text-[#D5E6E1] dark:ring-1 dark:ring-[#59CCF0]/20 dark:hover:bg-[#1E4456]"
              >
                −750
              </button>
            )}
            {waterMl > 0 && (
              <button
                type="button"
                onClick={() => onAddWater(-250)}
                aria-label="Scade 250 ml"
                title="Scade 250 ml"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF8F2]/88 text-[#56635E] shadow-2xs backdrop-blur-xs transition hover:bg-[#FAF8F2] active:scale-90 dark:bg-[#173442]/92 dark:text-[#D5E6E1] dark:ring-1 dark:ring-[#59CCF0]/20 dark:hover:bg-[#1E4456]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onAddWater(250)}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#FAF8F2]/90 px-2.5 py-1.5 text-xs font-bold text-[#18221F] shadow-2xs backdrop-blur-xs transition hover:bg-[#FAF8F2] active:scale-90 dark:bg-[#173442]/92 dark:text-white dark:ring-1 dark:ring-[#59CCF0]/20 dark:hover:bg-[#1E4456]"
            >
              <Plus className="h-3 w-3" /> 250
            </button>
            <button
              type="button"
              onClick={() => onAddWater(500)}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#FAF8F2]/90 px-2.5 py-1.5 text-xs font-bold text-[#18221F] shadow-2xs backdrop-blur-xs transition hover:bg-[#FAF8F2] active:scale-90 dark:bg-[#173442]/92 dark:text-white dark:ring-1 dark:ring-[#59CCF0]/20 dark:hover:bg-[#1E4456]"
            >
              <Plus className="h-3 w-3" /> 500
            </button>
            <button
              type="button"
              onClick={() => onAddWater(750)}
              title="Adaugă 1 sticlă (750 ml · 3 sticle = 2.25 L)"
              className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#2F95B8] to-[#237B9C] px-3 py-1.5 text-xs font-bold text-white shadow-[0_6px_14px_rgba(47,149,184,0.34)] transition hover:brightness-105 active:scale-90"
            >
              <Plus className="h-3 w-3" /> 750
            </button>
          </div>
        )}
      </div>

      {/* Crisp Shimmering Progress Bar */}
      <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12">
        <div
          className={`h-full rounded-full bg-gradient-to-r from-[#2F95B8] via-[#4BB6D6] to-[#38A169] transition-all duration-700 ease-out ${
            pct > 0 && pct < 100 ? 'animate-shimmer' : ''
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
