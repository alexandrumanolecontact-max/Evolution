import React, { useMemo, useState } from 'react';
import {
  Check,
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
  const { state, todayISO, streakStatus, toggleRestPass } = useCronica();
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

  return (
    <section className="ios-card relative overflow-hidden rounded-[26px] border-[#E09132]/24 bg-gradient-to-br from-[#FBF4E7]/94 via-[#F7F3EC]/92 to-[#EDF7F3]/92 p-4 dark:border-[#F7B259]/25 dark:from-[#2C2019]/92 dark:via-[#172531]/90 dark:to-[#122A29]/90">
      {/* Warm Ambient Ember / Shield Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl ${
          isRestPassHere || rescueOpportunity
            ? 'bg-[#52D1AA]/22 dark:bg-[#52D1AA]/24'
            : 'bg-[#E06D53]/18 dark:bg-[#F58C73]/20'
        }`}
      />

      {/* TOP ROW: DAY STREAK COUNTER + REST PASS INVENTORY */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition-transform ${
              isRestPassHere
                ? 'bg-gradient-to-br from-[#269E82] via-[#38A169] to-[#F0AE4A] shadow-[0_6px_18px_rgba(46,157,128,0.38)]'
                : currentStreak > 0
                  ? 'bg-gradient-to-br from-[#E06D53] via-[#EE8D46] to-[#F7C154] shadow-[0_6px_18px_rgba(224,109,83,0.38)]'
                  : 'bg-gradient-to-br from-[#6B7E78] to-[#4A5E59] opacity-85'
            }`}
          >
            {isRestPassHere ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <Flame className="h-5 w-5" />
            )}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-[17px] font-extrabold leading-none text-[#172522] tabular-nums dark:text-white">
                {currentStreak} {currentStreak === 1 ? 'zi' : 'zile'} Streak
              </span>
              {todayValidated && !isFuture && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#38A169]/18 px-2 py-0.5 text-[10px] font-bold text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" /> Azi ✓
                </span>
              )}
              {isRestPassHere && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#2E856E]/18 px-2 py-0.5 text-[10px] font-bold text-[#1D6B57] dark:bg-[#52D1AA]/22 dark:text-[#86ECD0]">
                  Rest Pass 🛡️
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#60726C] tabular-nums dark:text-[#9CB8B1]">
              <span>Record: {bestStreak}z</span>
              <span>·</span>
              <span className="truncate">
                {justEarnedPassToday
                  ? '+1 Rest Pass câștigat azi!'
                  : availableRestPasses >= maxRestPasses
                    ? 'Inventar Rest Pass plin (5/5)'
                    : `Încă ${daysUntilNextPass} ${daysUntilNextPass === 1 ? 'zi' : 'zile'} → +1 Rest Pass`}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Rest Pass Shields Inventory + Info Button */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="flex flex-col items-end rounded-2xl border border-[#2E856E]/22 bg-[#EAF6F1]/88 px-2.5 py-1.5 dark:border-[#52D1AA]/25 dark:bg-[#112B2B]/88"
            title={`Ai ${availableRestPasses} din ${maxRestPasses} Rest Pass-uri disponibile`}
          >
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#1E6C57] tabular-nums dark:text-[#86ECD0]">
              <Shield className="h-3.5 w-3.5 fill-current opacity-85" />
              <span>
                {availableRestPasses}/{maxRestPasses}
              </span>
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#5B7770] dark:text-[#7FAEA3]">
              Rest Pass
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            aria-label="Cum funcționează Day Streak și Rest Pass"
            title="Cum funcționează"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.045] text-[#6A7D78] transition hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-[#9CB8B1] dark:hover:bg-white/[0.14]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 7-DAY VISUAL PROGRESS TRACK TOWARD NEXT REST PASS */}
      <div className="relative mt-3.5">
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
      </div>

      {/* CONTEXTUAL "THE STREAK CAN SURVIVE" RESCUE BANNER (WHEN YESTERDAY WAS MISSED!) */}
      {showRescueBanner && rescueOpportunity && (
        <div className="animate-ios-pop relative mt-3 space-y-2 rounded-2xl border border-[#52D1AA]/38 bg-gradient-to-r from-[#E5F7F0] via-[#EEF8F5] to-[#FBF3E2] p-3 dark:border-[#52D1AA]/35 dark:from-[#123730]/95 dark:via-[#15313A]/92 dark:to-[#2E2519]/92">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#269E82] to-[#F0AE4A] text-white shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-[#172522] dark:text-white">
                Streak-ul tău de {rescueOpportunity.streakToSave} zile poate supraviețui!
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#4E645D] dark:text-[#A9C7BF]">
                Ai ratat {formatCompactDateRo(rescueOpportunity.date, todayISO)}, dar ai{' '}
                <strong>{availableRestPasses} Rest Pass</strong> disponibil. Folosește-l acum și
                seria continuă neîntreruptă.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleRestPass(rescueOpportunity.date)}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#269E82] via-[#34B489] to-[#E09132] py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(46,157,128,0.38)] transition hover:brightness-105 active:scale-[0.98]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Salvează Streak-ul (folosește 1 Rest Pass)
          </button>
        </div>
      )}

      {/* ACTIVE REST PASS STATE ON SELECTED DAY */}
      {!isFuture && isRestPassHere && (
        <div className="relative mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#52D1AA]/30 bg-[#E6F6F0]/90 px-3 py-2 text-xs dark:border-[#52D1AA]/28 dark:bg-[#11312E]/88">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#227248] dark:text-[#6CE8B8]" />
            <span className="truncate font-semibold text-[#1B5C41] dark:text-[#A6F3D4]">
              Rest Pass activ · streak protejat (dacă validezi ziua, se returnează)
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

      {/* USE REST PASS TODAY / SELECTED PAST DAY ACTION */}
      {showUseHereBtn && (
        <div className="relative mt-3 flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/75 px-3 py-2 dark:border-white/10 dark:bg-[#10212A]/75">
          <span className="text-[11px] font-medium text-[#566862] dark:text-[#9CB8B1]">
            Zi plină sau nevoie de odihnă? Streak-ul poate supraviețui cu 1 Rest Pass.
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

      {/* COLLAPSIBLE 3-STEP EXPLAINER */}
      <SmoothCollapse open={showRules}>
        <div className="mt-3 space-y-1.5 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/85 p-3 text-[11px] leading-relaxed text-[#566862] dark:border-white/10 dark:bg-[#0F1E27]/85 dark:text-[#A2BAB4]">
          <p>
            <strong className="text-[#172522] dark:text-white">1. Day Streak:</strong> Bifează cel
            puțin 6/11 obiceiuri în mod <em>Normal</em> (sau 3/11 în mod <em>Zi grea</em>) ca să
            crești seria cu +1 zi.
          </p>
          <p>
            <strong className="text-[#172522] dark:text-white">2. Rest Pass la fiecare 7 zile:</strong>{' '}
            Fiecare 7 zile consecutive (Ziua 7, 14, 21…) îți oferă <strong>+1 Rest Pass</strong>{' '}
            (poți păstra până la {maxRestPasses} simultan).
          </p>
          <p>
            <strong className="text-[#172522] dark:text-white">3. The Streak Can Survive:</strong>{' '}
            Folosește un Rest Pass azi sau retroactiv pentru ieri ca să nu-ți pierzi seria. Dacă
            până la urmă validezi ziua, Rest Pass-ul se întoarce automat în inventar!
          </p>
        </div>
      </SmoothCollapse>
    </section>
  );
};
