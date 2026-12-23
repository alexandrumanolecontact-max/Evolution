import React, { useState } from 'react';
import { Award, ChevronDown, ChevronUp, Sparkles, Star, TrendingUp, X } from 'lucide-react';
import {
  getXpStepForLevel,
  LEVEL_XP_FLOORS,
  TOTAL_XP_FOR_MAX_LEVEL,
  XP_REFERENCE_GUIDE,
  type PlayerLevelStatus,
} from '../engine/playerLevelEngine';

interface PlayerLevelModalProps {
  open: boolean;
  playerLevel: PlayerLevelStatus;
  onClose: () => void;
}

const MILESTONE_LEVELS = [2, 10, 25, 35, 50, 75, 90, 100] as const;

export const PlayerLevelModal: React.FC<PlayerLevelModalProps> = ({ open, playerLevel, onClose }) => {
  const [showXpTable, setShowXpTable] = useState(false);

  if (!open) return null;

  const yearPct = Math.min(100, Math.round((playerLevel.totalXp / Math.max(1, TOTAL_XP_FOR_MAX_LEVEL)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ios-canvas flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15"
        role="dialog"
        aria-label="Nivelul tău personal și XP"
      >
        {/* Sleek Apple Gradient Header */}
        <div className="shrink-0 bg-gradient-to-br from-[#007AFF] via-[#3A68F4] to-[#5856D6] px-5 pb-4 pt-3 text-white">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-white/30 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md">
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/80">LVL</span>
                <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
                  {playerLevel.level}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-white/80">
                  <Star className="h-3 w-3 fill-current" /> Nivel Personal (1 – 100)
                </div>
                <h2 className="font-display text-xl font-extrabold leading-tight">{playerLevel.rankTitle}</h2>
                <div className="mt-0.5 text-xs font-semibold text-white/90 tabular-nums">
                  {playerLevel.totalXp.toLocaleString('ro-RO')} XP total
                  {playerLevel.todayXp > 0 && (
                    <span className="ml-1.5 rounded-full bg-[#30D158] px-2 py-0.5 text-[10px] font-bold text-[#0A2912]">
                      +{playerLevel.todayXp} azi
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
              aria-label="Închide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Current Level Progress Bar */}
          <div className="mt-4 rounded-2xl bg-black/20 p-3 backdrop-blur-xs">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span>
                {playerLevel.isMaxLevel
                  ? 'Nivel Maxim Atins (100 / 100)'
                  : `Nivel ${playerLevel.level} → Nivel ${playerLevel.level + 1}`}
              </span>
              <span>
                {playerLevel.isMaxLevel
                  ? 'MAX'
                  : `${playerLevel.xpIntoCurrentLevel.toLocaleString('ro-RO')} / ${playerLevel.xpNeededForNextLevel.toLocaleString('ro-RO')} XP`}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                style={{ width: `${Math.max(4, playerLevel.progressPercent)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#64D2FF] to-[#30D158] transition-all duration-500"
              />
            </div>
            {!playerLevel.isMaxLevel && (
              <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-white/80 tabular-nums">
                <span>Mai ai {playerLevel.xpRemainingToNext.toLocaleString('ro-RO')} XP</span>
                <span>{playerLevel.progressPercent}%</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="ios-scroll safe-bottom flex-1 space-y-3.5 overflow-y-auto p-4">
          <div className="ios-card rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#1C1C1E] dark:text-white">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-[#007AFF]" /> Sursele XP-ului tău
              </span>
              <span className="text-[11px] font-semibold text-[#8E8E93] tabular-nums">
                Spre Lv 100: {yearPct}%
              </span>
            </div>
            <div className="space-y-2">
              {playerLevel.breakdown.map((item) => {
                const share = playerLevel.totalXp > 0 ? Math.round((item.xp / playerLevel.totalXp) * 100) : 0;
                return (
                  <div key={item.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#3A3A3C] dark:text-[#D1D1D6]">{item.label}</span>
                      <span className="font-bold text-[#1C1C1E] tabular-nums dark:text-white">
                        {item.xp.toLocaleString('ro-RO')} XP
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E5E5EA] dark:bg-white/10">
                      <div
                        style={{ width: `${Math.max(item.xp > 0 ? 4 : 0, share)}%`, backgroundColor: item.accent }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ios-card rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#1C1C1E] dark:text-white">
              <span className="flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#FF9500]" /> Curba de Progresie (1 → 100)
              </span>
              <span className="text-[10.5px] font-medium text-[#8E8E93]">~1 an @ 80–90%</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
              {MILESTONE_LEVELS.map((lv) => {
                const reached = playerLevel.level >= lv;
                const xpFloor = LEVEL_XP_FLOORS[lv];
                const stepCost = lv < 100 ? getXpStepForLevel(lv) : getXpStepForLevel(99);
                return (
                  <div
                    key={lv}
                    className={`rounded-xl px-1.5 py-2 ${
                      reached
                        ? 'bg-[#34C759] text-white'
                        : 'bg-[#F2F2F7] text-[#3A3A3C] dark:bg-[#2C2C2E] dark:text-[#D1D1D6]'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold">Lv {lv}</div>
                    <div className="text-[9.5px] opacity-85">
                      {xpFloor >= 1000 ? `${(xpFloor / 1000).toFixed(1)}k` : xpFloor} XP
                    </div>
                    <div className="text-[8.5px] opacity-70">{lv < 100 ? `+${stepCost}` : 'MAX'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ios-card rounded-2xl p-3.5">
            <button
              type="button"
              onClick={() => setShowXpTable((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-[#1C1C1E] dark:text-white"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#007AFF]" /> Cât XP primești per acțiune
              </span>
              {showXpTable ? (
                <ChevronUp className="h-4 w-4 text-[#8E8E93]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#8E8E93]" />
              )}
            </button>

            {showXpTable && (
              <div className="mt-3 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl bg-[#F8F8FA] dark:divide-white/10 dark:bg-[#2C2C2E]">
                {XP_REFERENCE_GUIDE.map((row, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 px-3 py-2 text-[11.5px]">
                    <span className="min-w-0 flex-1 font-medium text-[#1C1C1E] dark:text-white">
                      {row.task}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                        row.difficulty === 'Greu'
                          ? 'bg-[#FFECEF] text-[#D70040] dark:bg-[#FA114F]/20 dark:text-[#FF6482]'
                          : row.difficulty === 'Mediu'
                            ? 'bg-[#FFF4E5] text-[#C86D00] dark:bg-[#FF9F0A]/20 dark:text-[#FFB340]'
                            : 'bg-[#EBF5EE] text-[#248A3D] dark:bg-[#30D158]/20 dark:text-[#30D158]'
                      }`}
                    >
                      {row.difficulty}
                    </span>
                    <span className="shrink-0 font-bold text-[#007AFF] tabular-nums dark:text-[#64D2FF]">
                      {row.xpLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
