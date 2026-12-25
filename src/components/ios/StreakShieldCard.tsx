import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronDown,
  Flame,
  HelpCircle,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  canSpendRestPassOnDate,
  STREAK_DAYS_PER_REST_PASS,
} from '../../engine/streakEngine';
import type { DailyLog } from '../../types/cronica';
import { formatCompactDateRo } from '../ActiveDateBar';
import { SmoothCollapse } from './SmoothCollapse';

interface StreakShieldCardProps {
  activeDate: string;
  activeLog: DailyLog;
  isFuture?: boolean;
}

export const StreakShieldCard: React.FC<StreakShieldCardProps> = ({
  activeDate,
  activeLog,
  isFuture = false,
}) => {
  const { state, todayISO, streakStatus, toggleRestPass, setActiveDate } = useCronica();
  const [expanded, setExpanded] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const isRestPassHere = Boolean(activeLog.restPassUsed && !activeLog.vacationMode);
  const canUseOnActiveDate = useMemo(
    () => (isFuture ? { allowed: false } : canSpendRestPassOnDate(state, activeDate, todayISO)),
    [state, activeDate, todayISO, isFuture]
  );

  const {
    currentStreak,
    bestStreak,
    todayValidated,
    availableRestPasses,
    maxRestPasses,
    cycleDaysDone,
    daysUntilNextPass,
    justEarnedPassToday,
    rescueOpportunity,
  } = streakStatus;

  const showRescueBanner = !isFuture && Boolean(rescueOpportunity) && activeDate === todayISO;
  const showUseHereBtn =
    !isFuture && !isRestPassHere && !showRescueBanner && canUseOnActiveDate.allowed;
  const isDetailOpen = expanded || showRescueBanner || isRestPassHere;

  return (
    <section className="ios-card relative overflow-hidden rounded-[24px] border-[#E09132]/24 bg-gradient-to-br from-[#FBF4E7]/94 via-[#F7F3EC]/92 to-[#EDF7F3]/92 px-4 py-3 dark:border-[#F7B259]/24 dark:from-[#2A1F19]/92 dark:via-[#162531]/90 dark:to-[#122A29]/90">
      {/* SLEEK 1-ROW HEADER (keeps Azi airy so daily tasks appear right away!) */}
      <div className="relative flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-transform ${
              isRestPassHere
                ? 'bg-gradient-to-br from-[#269E82] via-[#38A169] to-[#F0AE4A]'
                : currentStreak > 0
                  ? 'bg-gradient-to-br from-[#E06D53] via-[#EE8D46] to-[#F7C154]'
                  : 'bg-gradient-to-br from-[#6B7E78] to-[#4A5E59] opacity-85'
            }`}
          >
            {isRestPassHere ? <ShieldCheck className="h-4.5 w-4.5" /> : <Flame className="h-4.5 w-4.5" />}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-[15px] font-extrabold leading-none text-[#172522] tabular-nums dark:text-white">
                {currentStreak} {currentStreak === 1 ? 'zi' : 'zile'} Streak
              </span>
              {todayValidated && !isFuture && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#38A169]/18 px-2 py-0.5 text-[10px] font-bold text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" /> Azi
                </span>
              )}
              {isRestPassHere && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#2E856E]/18 px-2 py-0.5 text-[10px] font-bold text-[#1D6B57] dark:bg-[#52D1AA]/22 dark:text-[#86ECD0]">
                  Rest Pass 🛡️
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-tight text-[#60726C] tabular-nums dark:text-[#9CB8B1]">
              <span>Record: {bestStreak}z</span>
              <span>·</span>
              <span>
                {justEarnedPassToday
                  ? '+1 Rest Pass câștigat azi!'
                  : availableRestPasses >= maxRestPasses
                    ? 'Rest Pass plin (5/5)'
                    : `${daysUntilNextPass}z până la +1 Pass`}
              </span>
            </div>
          </div>
        </button>

        {/* Right: Rest Pass Shield Pill + Expand Chevron */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-[#2E856E]/22 bg-[#EAF6F1]/90 px-2.5 py-1 text-[11px] font-extrabold text-[#1E6C57] tabular-nums transition active:scale-95 dark:border-[#52D1AA]/25 dark:bg-[#112B2B]/90 dark:text-[#86ECD0]"
            title={`Ai ${availableRestPasses} din ${maxRestPasses} Rest Pass-uri disponibile`}
          >
            <Shield className="h-3.5 w-3.5 fill-current opacity-85" />
            <span>
              {availableRestPasses}/{maxRestPasses}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-75 transition-transform duration-300 ${
                isDetailOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* CONTEXTUAL "THE STREAK CAN SURVIVE" RESCUE BANNER (ALWAYS VISIBLE WHEN YESTERDAY WAS MISSED!) */}
      {showRescueBanner && rescueOpportunity && (
        <div className="animate-ios-pop relative mt-3 space-y-2.5 rounded-2xl border border-[#52D1AA]/38 bg-gradient-to-r from-[#E5F7F0] via-[#EEF8F5] to-[#FBF3E2] p-3 dark:border-[#52D1AA]/35 dark:from-[#123730]/95 dark:via-[#15313A]/92 dark:to-[#2E2519]/92">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#269E82] to-[#F0AE4A] text-white shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-[#172522] dark:text-white">
                Streak-ul tău de {rescueOpportunity.streakToSave} zile poate supraviețui!
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#4E645D] dark:text-[#A9C7BF]">
                {formatCompactDateRo(rescueOpportunity.date, todayISO)} nu e încă validată. Dacă ai
                uitat doar să bifezi aseară, completează ziua de ieri — sau folosește 1 Rest Pass.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setActiveDate(rescueOpportunity.date)}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#2E856E]/30 bg-white/85 py-2 text-xs font-bold text-[#1D6B57] transition hover:bg-white active:scale-[0.98] dark:border-[#52D1AA]/30 dark:bg-[#102B2C] dark:text-[#86ECD0]"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Completează ieri →
            </button>
            <button
              type="button"
              onClick={() => toggleRestPass(rescueOpportunity.date)}
              className="flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#269E82] via-[#34B489] to-[#E09132] py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(46,157,128,0.38)] transition hover:brightness-105 active:scale-[0.98]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Salvează cu 1 Rest Pass
            </button>
          </div>
        </div>
      )}

      {/* EXPANDABLE 7-DAY TRACK, REST PASS ACTION & CLEAR MODE EXPLAINER */}
      <SmoothCollapse open={isDetailOpen}>
        <div className="mt-3 space-y-3 border-t border-black/[0.06] pt-3 dark:border-white/10">
          {/* 7-Day Visual Track Toward Next Rest Pass */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: STREAK_DAYS_PER_REST_PASS }, (_, idx) => {
              const stepNum = idx + 1;
              const filled = stepNum <= cycleDaysDone;
              const isRewardStep = stepNum === STREAK_DAYS_PER_REST_PASS;
              return (
                <div key={stepNum} className="flex flex-col items-center gap-1">
                  <div
                    className={`flex h-2 w-full items-center justify-center overflow-hidden rounded-full transition-all duration-500 ${
                      filled
                        ? isRewardStep
                          ? 'bg-gradient-to-r from-[#F0AE4A] via-[#5EE09A] to-[#59CCF0] shadow-[0_0_10px_rgba(94,224,154,0.55)]'
                          : 'bg-gradient-to-r from-[#E06D53] to-[#F5B45B]'
                        : isRewardStep
                          ? 'border border-[#52D1AA]/40 bg-[#52D1AA]/12'
                          : 'bg-black/[0.07] dark:bg-white/10'
                    }`}
                  />
                  <span
                    className={`flex items-center gap-0.5 text-[9.5px] font-bold tabular-nums ${
                      filled
                        ? isRewardStep
                          ? 'text-[#227248] dark:text-[#86F0B3]'
                          : 'text-[#B8532A] dark:text-[#FFC373]'
                        : isRewardStep
                          ? 'text-[#2E856E] dark:text-[#66D9B6]'
                          : 'text-[#869690] dark:text-[#6C8882]'
                    }`}
                  >
                    {isRewardStep ? (
                      <>
                        <Shield className="h-2.5 w-2.5" />7
                      </>
                    ) : (
                      `Z${stepNum}`
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Active Rest Pass State */}
          {!isFuture && isRestPassHere && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#52D1AA]/30 bg-[#E6F6F0]/90 px-3 py-2 text-xs dark:border-[#52D1AA]/28 dark:bg-[#11312E]/88">
              <div className="flex min-w-0 items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#227248] dark:text-[#6CE8B8]" />
                <span className="font-semibold text-[#1B5C41] dark:text-[#A6F3D4]">
                  Rest Pass activ · streak protejat (dacă validezi ziua, se returnează automat)
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleRestPass(activeDate)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[11px] font-bold text-[#3B4540] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-[#D5E6E1]"
              >
                <RotateCcw className="h-3 w-3" /> Anulează
              </button>
            </div>
          )}

          {/* Spend Rest Pass Today / Past Day */}
          {showUseHereBtn && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/75 px-3 py-2 dark:border-white/10 dark:bg-[#10212A]/75">
              <span className="text-[11px] font-medium text-[#566862] dark:text-[#9CB8B1]">
                Zi plină acasă fără rutină? Folosește 1 Rest Pass ca să păstrezi seria.
              </span>
              <button
                type="button"
                onClick={() => toggleRestPass(activeDate)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#269E82] to-[#2B82A6] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:brightness-105 active:scale-95"
              >
                <Shield className="h-3 w-3" />
                Folosește Rest Pass
              </button>
            </div>
          )}

          {/* Rules Toggle */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowRules((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6A7D78] hover:text-[#18221F] dark:text-[#90ACA5] dark:hover:text-white"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {showRules ? 'Ascunde regulile' : 'Diferența dintre Zi grea, Rest Pass & Concediu'}
            </button>
          </div>

          <SmoothCollapse open={showRules}>
            <div className="space-y-1.5 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/85 p-3 text-[11px] leading-relaxed text-[#566862] dark:border-white/10 dark:bg-[#0F1E27]/85 dark:text-[#A2BAB4]">
              <p>
                <strong className="text-[#172522] dark:text-white">Validare zi (Streak):</strong>{' '}
                Minim 6 puncte în mod <em>Normal</em> (sau 3 în <em>Zi grea</em>). Pe lângă cele 11
                obiceiuri, <strong>Obiectivul Zilei (Make Time)</strong> și{' '}
                <strong>Somnul ≥7h</strong> adaugă +1 punct fiecare!
              </p>
              <p>
                <strong className="text-[#172522] dark:text-white">Rest Pass (la fiecare 7 zile):</strong>{' '}
                Pentru o zi plină sau obositoare <em>acasă</em> când nu reușești rutina. Dacă până
                seara totuși validezi ziua, Rest Pass-ul se întoarce automat.
              </p>
              <p>
                <strong className="text-[#172522] dark:text-white">Mod Concediu:</strong> Doar când
                ești plecat / în vacanță — îngheață streak-ul și exclude acele zile din mediile
                statistice.
              </p>
            </div>
          </SmoothCollapse>
        </div>
      </SmoothCollapse>
    </section>
  );
};
