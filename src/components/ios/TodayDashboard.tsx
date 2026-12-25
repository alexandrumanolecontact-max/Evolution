import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CalendarHeart,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FlaskConical,
  MailOpen,
  Palmtree,
  Rocket,
  RotateCcw,
  Scale,
  Shield,
  Trash2,
} from 'lucide-react';
import { CheckInBloomIcon } from './CronicaIcons';
import { useCronica } from '../../context/CronicaContext';
import { PREP_CHECKLIST_ITEMS } from '../../data/biblia2027';
import { resolveNutritionDay2027 } from '../../data/nutritionPlan2027';
import { resolveTennisKneeState } from '../../data/tennisKneePlan';
import { resolveWorkoutProgramState } from '../../data/workoutPlan2027';
import { addDaysISO, daysBetweenISO } from '../../engine/cityEngine';
import {
  countPreLaunchTestEntries,
  FIRST_BATCH_PREP_DATE_2027,
} from '../../lib/officialStart';
import { computeDailyRings, computeWeekRingsStrip } from '../../engine/dailyRingsEngine';
import { computeOnThisDayMemories } from '../../engine/chroniclerEngine';
import { formatCompactDateRo } from '../ActiveDateBar';
import { DailyTelemetryCard } from '../citadel/DailyTelemetryCard';
import { DailyHeroCard } from './DailyHeroCard';
import { StreakShieldCard } from './StreakShieldCard';
import { AlpineExpeditionCard } from './AlpineExpeditionCard';
import { MakeTimeFocusCard } from './MakeTimeFocusCard';
import {
  getLatestWeightForMonth,
  getMonthWeighInContext,
  MonthlyWeighInCard,
} from './MonthlyWeighInCard';
import { SmoothCollapse } from './SmoothCollapse';
import { DailyPrepAndScheduleBlock } from './daily/DailyPrepAndScheduleBlock';
import { DailyFitnessBlock } from './daily/DailyFitnessBlock';
import { DailyNutritionBlock } from './daily/DailyNutritionBlock';
import { DailyMindAndRoutineBlock } from './daily/DailyMindAndRoutineBlock';

export type AppTabId = 'today' | 'nutrition' | 'fitness' | 'life' | 'progress';
export type LifeSubTabId = 'career' | 'sleep' | 'library' | 'campaigns';

interface TodayDashboardProps {
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({ onOpenTab }) => {
  const {
    state,
    city,
    streakStatus,
    todayISO,
    activeDate,
    activeLog,
    isEditingPastDate,
    isViewingFutureDate,
    officialStartDate,
    isTestMode,
    resetTestDataForOfficialStart,
    setActiveDate,
    resetToToday,
    setPlanMode,
    toggleVacationMode,
    setVacationRange,
    togglePrepChecklist,
  } = useCronica();

  const datePickerRef = useRef<HTMLInputElement>(null);
  const [showTestInfo, setShowTestInfo] = useState(false);
  const [confirmClearTest, setConfirmClearTest] = useState(false);
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [showMonthlyScale, setShowMonthlyScale] = useState(false);
  const [showPrepChecklist, setShowPrepChecklist] = useState(false);
  const [showRoutineOnVacation, setShowRoutineOnVacation] = useState(false);
  const [showVacationPlanner, setShowVacationPlanner] = useState(false);
  const [vacStart, setVacStart] = useState(activeDate);
  const [vacEnd, setVacEnd] = useState(() => addDaysISO(activeDate, 3));

  useEffect(() => {
    setVacStart(activeDate);
    setVacEnd(addDaysISO(activeDate, 3));
    setShowRoutineOnVacation(false);
  }, [activeDate]);

  const summary = useMemo(() => computeDailyRings(state, activeDate), [state, activeDate]);
  const weekStrip = useMemo(
    () => computeWeekRingsStrip(state, activeDate, todayISO),
    [state, activeDate, todayISO]
  );

  // Live 2027 Annual Batch Nutrition context (Sun–Tue / Wed–Sat, synced via CronicaState)
  // On future preview dates, always follow the real calendar rotation (e.g. S1 on Jan 4, 2027)
  const resolvedNutritionDay = useMemo(
    () =>
      resolveNutritionDay2027(
        activeDate,
        isViewingFutureDate
          ? null
          : (state.profile.nutritionBatchPrefs?.selectedWeekOverride ?? null)
      ),
    [activeDate, isViewingFutureDate, state.profile.nutritionBatchPrefs?.selectedWeekOverride]
  );

  // Live hero pillar counters
  const moveDone = useMemo(() => {
    const prog = resolveWorkoutProgramState(state.profile.workoutProgramState);
    const tennis = resolveTennisKneeState(state.profile.tennisKneeState);
    const backDone =
      Boolean(activeLog.habits.back_routine) ||
      state.workouts.some((w) => w.date === activeDate && w.templateId === 'back_only');
    const workoutDone =
      Boolean(activeLog.habits.workout_cardio) ||
      prog.restDaysLogged.includes(activeDate) ||
      state.workouts.some((w) => w.date === activeDate && w.templateId !== 'back_only');
    const kneeDone = tennis.recentStabilityLog.some((e) => e.date === activeDate);
    return (backDone ? 1 : 0) + (workoutDone ? 1 : 0) + (kneeDone ? 1 : 0);
  }, [
    state.profile.workoutProgramState,
    state.profile.tennisKneeState,
    state.workouts,
    activeDate,
    activeLog.habits.back_routine,
    activeLog.habits.workout_cardio,
  ]);

  const mealsDone = useMemo(
    () =>
      resolvedNutritionDay.todayMeals.filter((m) =>
        (activeLog.mealsCompleted || []).includes(m.completionKey)
      ).length,
    [resolvedNutritionDay.todayMeals, activeLog.mealsCompleted]
  );

  const workMinutes = useMemo(
    () =>
      state.deepWorkSessions
        .filter((s) => s.date === activeDate)
        .reduce((sum, s) => sum + s.durationMin, 0),
    [state.deepWorkSessions, activeDate]
  );

  const readyCapsules = useMemo(
    () => (state.timeCapsules || []).filter((c) => !c.openedAt && c.unlockDate <= todayISO),
    [state.timeCapsules, todayISO]
  );
  const topFlashback = useMemo(
    () => computeOnThisDayMemories(state, todayISO)[0],
    [state, todayISO]
  );

  const prepDoneCount = PREP_CHECKLIST_ITEMS.filter(
    (i) => state.profile.prepChecklist[i.id]
  ).length;

  const weighInCtx = useMemo(() => getMonthWeighInContext(activeDate), [activeDate]);
  const currentMonthWeighIn = useMemo(
    () => getLatestWeightForMonth(state.measurements, weighInCtx.monthKey, false),
    [state.measurements, weighInCtx.monthKey]
  );

  const isVacation = Boolean(activeLog.vacationMode);
  const isFuture = isViewingFutureDate;
  const daysAhead = isFuture ? Math.max(1, daysBetweenISO(todayISO, activeDate)) : 0;
  const daysUntilOfficialStart = isTestMode
    ? Math.max(0, daysBetweenISO(todayISO, officialStartDate))
    : 0;
  const isViewingOfficialDayOne = activeDate === officialStartDate;
  const isOfficialPrepSunday = todayISO === FIRST_BATCH_PREP_DATE_2027;
  const testCounts = useMemo(
    () => (isTestMode ? countPreLaunchTestEntries(state, officialStartDate) : null),
    [isTestMode, state, officialStartDate]
  );
  const maxFutureISO = useMemo(() => addDaysISO(todayISO, 365), [todayISO]);

  const weekRangeLabel = useMemo(() => {
    if (weekStrip.length < 7) return '';
    const first = weekStrip[0].date;
    const last = weekStrip[6].date;
    const MONTHS_RO = [
      'Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun',
      'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const [fy, fm, fd] = first.split('-').map(Number);
    const [ly, lm, ld] = last.split('-').map(Number);
    if (fm === lm) {
      return `${fd}–${ld} ${MONTHS_RO[(fm || 1) - 1]} ${ly}`;
    }
    return `${fd} ${MONTHS_RO[(fm || 1) - 1]} – ${ld} ${MONTHS_RO[(lm || 1) - 1]} ${fy === ly ? ly : `${fy}/${ly}`}`;
  }, [weekStrip]);

  const openDatePicker = () => {
    const el = datePickerRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // fallback below
      }
    }
    el.focus();
    el.click();
  };

  const hasTelemetryValues = Boolean(
    activeLog.energyScore ||
      activeLog.moodScore ||
      activeLog.backPainScore !== undefined ||
      activeLog.stepsCount ||
      activeLog.notes
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-10">
      {/* 1. AIRY 7-DAY WEEK STRIP + FUTURE/PAST WEEK NAVIGATION */}
      <div className="animate-card-rise stagger-1 space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setActiveDate(addDaysISO(activeDate, -7))}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.04] text-[#56635E] transition hover:bg-black/[0.08] active:scale-90 dark:bg-white/[0.06] dark:text-[#9AA7A1]"
            aria-label="Săptămâna anterioară"
            title="Săptămâna anterioară"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="relative flex items-center">
            <button
              type="button"
              onClick={openDatePicker}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold text-[#56635E] transition hover:bg-black/[0.045] active:scale-95 tabular-nums dark:text-[#B6C2BC] dark:hover:bg-white/[0.07]"
              title="Alege orice zi din calendar (inclusiv zile viitoare)"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#2E856E] dark:text-[#5CC5A5]" />
              <span>{weekRangeLabel}</span>
            </button>
            <input
              ref={datePickerRef}
              type="date"
              value={activeDate}
              max={maxFutureISO}
              onChange={(e) => {
                if (e.target.value) setActiveDate(e.target.value);
              }}
              aria-label="Sari la o dată"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              tabIndex={-1}
            />
          </div>

          <button
            type="button"
            onClick={() => setActiveDate(addDaysISO(activeDate, 7))}
            disabled={addDaysISO(activeDate, 7) > maxFutureISO}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.04] text-[#56635E] transition hover:bg-black/[0.08] active:scale-90 disabled:opacity-30 dark:bg-white/[0.06] dark:text-[#9AA7A1]"
            aria-label="Săptămâna următoare"
            title="Săptămâna următoare (previzualizare)"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 px-0.5">
          {weekStrip.map((day) => {
            const selected = day.date === activeDate;
            const hasActivity = day.movePct > 0 || day.nutritionPct > 0 || day.mindPct > 0;
            const strongDay =
              day.closedCount >= 2 || (day.movePct + day.nutritionPct + day.mindPct) / 3 >= 60;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setActiveDate(day.date)}
                title={day.isFuture ? `${day.date} (previzualizare plan)` : day.date}
                className={`flex flex-col items-center rounded-2xl py-2.5 transition-all duration-200 active:scale-90 ${
                  selected
                    ? day.isFuture
                      ? 'bg-gradient-to-b from-[#237499] to-[#3B6AC9] text-white shadow-[0_8px_20px_-4px_rgba(47,149,184,0.52)]'
                      : 'bg-gradient-to-b from-[#1D6B58] to-[#247D8A] text-[#FCFBF8] shadow-[0_8px_20px_-4px_rgba(32,126,112,0.5)] dark:from-[#269E82] dark:to-[#2884AE] dark:text-white dark:shadow-[0_8px_22px_-4px_rgba(40,162,134,0.58)]'
                    : day.isVacation
                      ? 'bg-[#2F95B8]/16 text-[#1E6F8D] hover:bg-[#2F95B8]/24 dark:bg-[#59CCF0]/20 dark:text-[#7CD9F7]'
                      : day.isRestPass
                        ? 'bg-[#2E856E]/16 text-[#1D6B57] ring-1 ring-[#52D1AA]/30 hover:bg-[#2E856E]/24 dark:bg-[#52D1AA]/18 dark:text-[#86ECD0]'
                        : day.isFuture
                        ? 'text-[#5F747A] hover:bg-[#2F95B8]/12 hover:text-[#1D6E8A] dark:bg-white/[0.025] dark:text-[#8EB0B9] dark:hover:bg-[#59CCF0]/15 dark:hover:text-[#7FD3EE]'
                        : 'text-[#4F615C] hover:bg-[#F7F4EC]/80 dark:bg-white/[0.03] dark:text-[#A4BEB8] dark:hover:bg-[#52D1AA]/12 dark:hover:text-white'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                  {day.weekdayShort}
                </span>
                <span className="mt-1 text-[14px] font-extrabold tabular-nums">
                  {day.dayNumber}
                </span>
                <span
                  className={`mt-1.5 h-1.5 w-1.5 rounded-full transition-transform ${
                    day.isVacation
                      ? selected
                        ? 'bg-[#A6E4F7]'
                        : 'bg-[#2F95B8]'
                      : day.isRestPass
                        ? 'bg-[#F0AE4A]'
                        : day.isFuture
                        ? selected
                          ? 'bg-white/90'
                          : 'bg-[#2F95B8]/35'
                        : strongDay
                          ? 'scale-110 bg-[#38A169]'
                          : hasActivity
                            ? selected
                              ? 'bg-[#61CF93] dark:bg-[#2E856E]'
                              : 'bg-[#2E856E]'
                            : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Pre-Launch Test Mode Strip (only before 2027-01-04) */}
        {isTestMode && (
          <div className="ios-card overflow-hidden rounded-2xl border-[#7269C4]/28 bg-gradient-to-r from-[#EFEBF9] via-[#F7F3EA] to-[#E6F6F0] dark:border-[#A59BF5]/30 dark:from-[#251E42]/92 dark:via-[#162734]/90 dark:to-[#13322C]/90">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowTestInfo((v) => !v);
                  setConfirmClearTest(false);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#7269C4]/15 text-[#5B52A8] dark:bg-[#A39CE8]/20 dark:text-[#BDB7F4]">
                  <FlaskConical className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold leading-snug text-[#18221F] dark:text-white">
                    {isOfficialPrepSunday
                      ? 'Duminică 3 Ian · Cumpărături & gătit pentru startul de mâine!'
                      : 'Mod Test · Start: 4 Ian 2027'}
                  </div>
                  <div className="text-[10.5px] leading-snug text-[#6A7570] dark:text-[#9AA7A1]">
                    {isOfficialPrepSunday
                      ? 'Bifările din lista de cumpărături și gătit de azi se păstrează automat pe 4 Ian.'
                      : daysUntilOfficialStart === 1
                        ? 'Mâine începem serios — azi testezi liber'
                        : `Peste ${daysUntilOfficialStart} zile · pe 4 ianuarie pornim curat de la 0`}
                  </div>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                    showTestInfo ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {!isViewingOfficialDayOne ? (
                <button
                  type="button"
                  onClick={() => setActiveDate(officialStartDate)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#2F95B8] px-3 py-1 text-[11px] font-bold text-white shadow-xs transition hover:brightness-105 active:scale-95"
                >
                  <Rocket className="h-3 w-3" /> Vezi 4 Ian
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#38A169]/15 px-2.5 py-1 text-[10.5px] font-bold text-[#227248] dark:bg-[#61CF93]/20 dark:text-[#7CE0A8]">
                  <Rocket className="h-3 w-3" /> Ziua 1
                </span>
              )}
            </div>

            <SmoothCollapse open={showTestInfo}>
              <div className="space-y-2.5 border-t border-black/[0.06] bg-[#FAF7F0]/75 px-3.5 py-3 text-[11.5px] leading-relaxed text-[#56635E] dark:border-white/10 dark:bg-[#0D1A21]/65 dark:text-[#A8C2BC]">
                <p>
                  Până pe <strong>3 ianuarie 2027</strong> poți testa liber orice rutină, masă,
                  animație sau statistică. Pe <strong>Luni, 4 ianuarie 2027</strong> aplicația va
                  curăța automat datele de test și va începe colectarea oficială de la{' '}
                  <strong>Sesiunea #1 (Upper Push)</strong>, <strong>S1 (Lot Duminică 3 Ian)</strong>{' '}
                  și <strong>Ziua 1/30</strong>.
                </p>
                <p className="text-[11px] text-[#7D8984]">
                  Profilul tău, greutatea țintă, cărțile, bifările din <em>Pregătire 2027</em>,
                  lista de cumpărături din 3 ianuarie și zilele de concediu planificate pentru 2027
                  rămân 100% păstrate.
                </p>

                {testCounts && testCounts.totalTestItems > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[10.5px] font-semibold text-[#7269C4] tabular-nums dark:text-[#BDB7F4]">
                      Date de test acum: {testCounts.testDaysCount}z · {testCounts.testWorkoutsCount}{' '}
                      antrenamente
                    </span>
                    {confirmClearTest ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            resetTestDataForOfficialStart();
                            setConfirmClearTest(false);
                            setShowTestInfo(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#D4524C] px-3 py-1 text-[11px] font-bold text-white transition active:scale-95"
                        >
                          <Trash2 className="h-3 w-3" /> Confirmă curățarea
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearTest(false)}
                          className="rounded-full bg-black/[0.06] px-2.5 py-1 text-[11px] font-semibold text-[#56635E] dark:bg-white/10 dark:text-[#CFD7D2]"
                        >
                          Anulează
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearTest(true)}
                        className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1 text-[11px] font-bold text-[#56635E] transition hover:bg-[#FAECE9] hover:text-[#C2524B] dark:bg-white/10 dark:text-[#CFD7D2]"
                      >
                        <Trash2 className="h-3 w-3" /> Curăță datele de test
                      </button>
                    )}
                  </div>
                )}
              </div>
            </SmoothCollapse>
          </div>
        )}

        {/* Read-Only Future Preview Banner */}
        {isFuture && (
          <div className="animate-ios-pop flex items-center justify-between gap-2 rounded-2xl border border-[#2F95B8]/25 bg-gradient-to-r from-[#E6F5FA] via-[#EEF7FC] to-[#F1EFFC] px-3.5 py-2.5 text-xs text-[#1B607A] dark:border-[#5CC3E3]/25 dark:from-[#142730] dark:via-[#16242C] dark:to-[#1E1C2E] dark:text-[#8DD8F0]">
            <span className="flex min-w-0 items-center gap-1.5 font-medium">
              {isViewingOfficialDayOne ? (
                <Rocket className="h-3.5 w-3.5 shrink-0 text-[#2E856E] dark:text-[#61CF93]" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0 text-[#2F95B8] dark:text-[#5CC3E3]" />
              )}
              <span className="truncate">
                {isViewingOfficialDayOne ? (
                  <>
                    <strong>Ziua 1 Oficială (doar citire):</strong> Luni, 4 Ian 2027
                  </>
                ) : (
                  <>
                    <strong>Previzualizare (doar citire):</strong>{' '}
                    {formatCompactDateRo(activeDate, todayISO)}
                    {daysAhead > 1 ? ` · peste ${daysAhead} zile` : ''}
                  </>
                )}
              </span>
            </span>
            <button
              type="button"
              onClick={resetToToday}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#2F95B8] px-3 py-1 text-[11px] font-bold text-white shadow-xs transition active:scale-95"
            >
              <RotateCcw className="h-3 w-3" /> Înapoi la Azi
            </button>
          </div>
        )}

        {/* Past-date banner ONLY when inspecting a past day */}
        {isEditingPastDate && (
          <div className="animate-ios-pop flex items-center justify-between rounded-2xl border border-[#E09132]/25 bg-gradient-to-r from-[#FDF3E3] to-[#FAF1E4] px-3.5 py-2 text-xs text-[#8D5C21] dark:border-[#F2B05C]/25 dark:from-[#2B2318] dark:to-[#241E16] dark:text-[#F2B05C]">
            <span className="font-medium">
              Vizualizezi <strong>{formatCompactDateRo(activeDate, todayISO)}</strong>
            </span>
            <button
              type="button"
              onClick={resetToToday}
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-3 py-1 text-[11px] font-bold text-white shadow-xs transition active:scale-95"
            >
              <RotateCcw className="h-3 w-3" /> Înapoi la Azi
            </button>
          </div>
        )}
      </div>

      {/* 2. RICH ANIMATED DAILY HERO CARD (RING + 4 COLOR PILLARS + MODE SWITCH) */}
      <div className="animate-card-rise stagger-2">
        <DailyHeroCard
          habitsDone={summary.habitsDone}
          habitsTotal={summary.habitsTotal}
          vitalityScore={summary.vitalityScore}
          isDaySuccessful={summary.isDaySuccessful}
          isVacation={isVacation}
          isRestPass={Boolean(activeLog.restPassUsed && !isVacation)}
          availableRestPasses={streakStatus.availableRestPasses}
          isFuture={isFuture}
          daysAhead={daysAhead}
          planMode={activeLog.planMode}
          streak={city.currentStreak}
          moveDone={moveDone}
          mealsDone={mealsDone}
          waterMl={activeLog.waterMl || 0}
          workMinutes={workMinutes}
          highlightTitle={activeLog.highlight?.title}
          highlightDone={Boolean(activeLog.highlight?.done)}
          onSelectPlanMode={(mode) => setPlanMode(mode, activeDate)}
          onActivateVacation={() => {
            if (!isVacation) toggleVacationMode(activeDate);
          }}
          onToggleFutureVacation={() => toggleVacationMode(activeDate)}
        />
      </div>

      {/* 2A. SLEEK DAY STREAK & REST PASS STRIP (AUTO-EXPANDS ON RESCUE OR TAP) */}
      {!isFuture && (
        <div className="animate-card-rise stagger-2">
          <StreakShieldCard activeDate={activeDate} activeLog={activeLog} isFuture={isFuture} />
        </div>
      )}

      {/* 2B. PEACEFUL VACATION CARD (WHEN IN CONCEDIU MODE) */}
      {isVacation && (
        <section className="animate-card-rise stagger-3 ios-card space-y-3 rounded-[26px] border-[#2F95B8]/30 bg-gradient-to-br from-[#E2F3FA] via-[#F2F7F8] to-[#EAF1FA] p-4 dark:border-[#59CCF0]/30 dark:from-[#123140]/92 dark:via-[#142736]/90 dark:to-[#1C213B]/90">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2F95B8] to-[#56BCDD] text-white shadow-[0_6px_16px_rgba(47,149,184,0.3)]">
              <Palmtree className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-[#18221F] dark:text-white">
                Zi liberă, fără presiune
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#56635E] dark:text-[#9AA7A1]">
                Ești plecat / în concediu — această zi nu îți rupe streak-ul, nu îți scade mediile
                din Statistici și pune pe silențios reminderele de rutină.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setShowVacationPlanner((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2F95B8]/15 px-3.5 py-1.5 text-xs font-bold text-[#1E6F8D] transition hover:bg-[#2F95B8]/25 active:scale-95 dark:bg-[#5CC3E3]/20 dark:text-[#5CC3E3]"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              {showVacationPlanner ? 'Ascunde perioada' : 'Marchează mai multe zile'}
            </button>

            <button
              type="button"
              onClick={() => setShowRoutineOnVacation((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-[#56635E] transition hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
            >
              {showRoutineOnVacation ? 'Ascunde rutina zilnică' : 'Notează ceva opțional azi'}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  showRoutineOnVacation ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <SmoothCollapse open={showVacationPlanner}>
            <div className="space-y-2.5 rounded-2xl bg-[#FAF7F0]/90 p-3 dark:bg-[#10232D]/90">
              <div className="text-[11px] font-medium text-[#56635E] dark:text-[#A2BAB4]">
                Pleci mai multe zile? Marchează toată perioada dintr-o dată:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block rounded-xl bg-[#ECE7DB] px-2.5 py-1.5 dark:bg-[#1A313D]">
                  <span className="block text-[10px] font-medium text-[#56635E] dark:text-[#A2BAB4]">
                    De la
                  </span>
                  <input
                    type="date"
                    value={vacStart}
                    onChange={(e) => setVacStart(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                  />
                </label>
                <label className="block rounded-xl bg-[#ECE7DB] px-2.5 py-1.5 dark:bg-[#1A313D]">
                  <span className="block text-[10px] font-medium text-[#56635E] dark:text-[#9AA7A1]">
                    Până la
                  </span>
                  <input
                    type="date"
                    value={vacEnd}
                    onChange={(e) => setVacEnd(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVacationRange(vacStart, vacEnd, true);
                  setShowVacationPlanner(false);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2F95B8] to-[#237B9C] py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                Salvează perioada de concediu
              </button>
            </div>
          </SmoothCollapse>
        </section>
      )}

      {/* 3–7. DAILY EXECUTION BLOCKS (WITH STAGGERED ENTRANCES) */}
      {(!isVacation || showRoutineOnVacation) && (
        <>
          <div className="animate-card-rise stagger-3">
            <MakeTimeFocusCard
              activeDate={activeDate}
              activeLog={activeLog}
              isFuture={isFuture}
              variant="dashboard"
              onOpenFocusTab={() => onOpenTab('life', 'career')}
            />
          </div>

          {/* Automatic End-of-Month Weigh-In Prompt (last 3 days of every month!) */}
          {weighInCtx.isEndOfMonthWindow && (
            <div className="animate-card-rise stagger-4">
              <MonthlyWeighInCard
                activeDate={activeDate}
                isFuture={isFuture}
                variant="dashboard"
                onOpenBodyTab={() => onOpenTab('progress', 'measurements')}
              />
            </div>
          )}

          <div className="animate-card-rise stagger-4">
            <DailyPrepAndScheduleBlock
              resolvedDay={resolvedNutritionDay}
              isFuture={isFuture}
              onOpenTab={onOpenTab}
            />
          </div>

          <div className="animate-card-rise stagger-4">
            <DailyFitnessBlock
              activeDate={activeDate}
              activeLog={activeLog}
              isFuture={isFuture}
              onOpenTab={onOpenTab}
            />
          </div>

          <div className="animate-card-rise stagger-5">
            <DailyNutritionBlock
              activeDate={activeDate}
              activeLog={activeLog}
              resolvedDay={resolvedNutritionDay}
              isFuture={isFuture}
            />
          </div>

          <div className="animate-card-rise stagger-6">
            <DailyMindAndRoutineBlock
              activeDate={activeDate}
              activeLog={activeLog}
              isFuture={isFuture}
            />
          </div>
        </>
      )}

      {/* 6B. ALPINE EXPEDITION 2027 PANORAMA (ACTION-FIRST LAYOUT: SEE YOUR CLIMB RIGHT AFTER DAILY TASKS!) */}
      {!isFuture && (
        <div className="animate-card-rise stagger-6">
          <AlpineExpeditionCard
            variant="compact"
            onOpenFullExpedition={() => onOpenTab('progress', 'expedition')}
          />
        </div>
      )}

      {/* 7. QUIET OPTIONAL EXPANDABLES (TELEMETRY HIDDEN ON FUTURE DATES) */}
      {!isFuture && (
        <section className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] bg-gradient-to-br from-[#F3F0FA]/90 via-[#F7F4EC]/90 to-[#EAF6F1]/90 dark:divide-white/10 dark:border-[#A59BF5]/20 dark:from-[#1D1E36]/88 dark:via-[#152530]/88 dark:to-[#122928]/88">
        <div>
          <button
            type="button"
            onClick={() => setShowTelemetry((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7269C4]/14 text-[#7269C4] dark:bg-[#9E96EB]/18 dark:text-[#9E96EB]">
                <CheckInBloomIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[#18221F] dark:text-white">
                  Cum te simți azi?
                </div>
                <div className="text-[11px] text-[#7D8984]">
                  {hasTelemetryValues
                    ? 'Check-in completat — apasă pentru editare'
                    : 'Energie, spate, genunchi, pași și notițe'}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#7D8984] transition-transform duration-300 ${
                showTelemetry ? 'rotate-180' : ''
              }`}
            />
          </button>
          <SmoothCollapse open={showTelemetry}>
            <div className="ios-module-scope px-3 pb-4">
              <DailyTelemetryCard selectedDate={activeDate} log={activeLog} />
            </div>
          </SmoothCollapse>
        </div>

        {/* Always-accessible Monthly Scale Row (when not already promoted at top during end-of-month) */}
        {!weighInCtx.isEndOfMonthWindow && (
          <div>
            <button
              type="button"
              onClick={() => setShowMonthlyScale((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2E856E]/15 text-[#2E856E] dark:bg-[#52D1AA]/18 dark:text-[#6EE8B8]">
                  <Scale className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#18221F] dark:text-white">
                    Cântar lunar ({weighInCtx.monthName})
                  </div>
                  <div className="text-[11px] text-[#7D8984] tabular-nums dark:text-[#9CB8B1]">
                    {currentMonthWeighIn
                      ? `${currentMonthWeighIn.weightKg} kg notat · apasă pentru editare`
                      : `Actual: ${city.stats.latestWeightKg} kg · apare automat la final de lună`}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#7D8984] transition-transform duration-300 ${
                  showMonthlyScale ? 'rotate-180' : ''
                }`}
              />
            </button>
            <SmoothCollapse open={showMonthlyScale}>
              <div className="px-3 pb-3.5">
                <MonthlyWeighInCard
                  activeDate={activeDate}
                  isFuture={isFuture}
                  variant="dashboard"
                  onOpenBodyTab={() => onOpenTab('progress', 'measurements')}
                />
              </div>
            </SmoothCollapse>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setShowPrepChecklist((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2E856E]/14 text-[#2E856E] dark:bg-[#52BFA0]/18 dark:text-[#52BFA0]">
                <Shield className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[#18221F] dark:text-white">
                  Pregătire 2027
                </div>
                <div className="text-[11px] text-[#7D8984] tabular-nums">
                  {prepDoneCount} din {PREP_CHECKLIST_ITEMS.length} bifate
                </div>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#7D8984] transition-transform duration-300 ${
                showPrepChecklist ? 'rotate-180' : ''
              }`}
            />
          </button>
          <SmoothCollapse open={showPrepChecklist}>
            <div className="divide-y divide-black/[0.05] px-4 pb-3 dark:divide-white/10">
              {PREP_CHECKLIST_ITEMS.map((item) => {
                const done = Boolean(state.profile.prepChecklist[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePrepChecklist(item.id)}
                    className="flex w-full items-center gap-3 py-2.5 text-left text-xs"
                  >
                    <span
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                        done
                          ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                          : 'border-[#D3CEC2] dark:border-[#58655E]'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`flex-1 ${
                        done ? 'text-[#7D8984] line-through' : 'text-[#18221F] dark:text-white'
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </SmoothCollapse>
        </div>
      </section>
      )}

      {/* 8. SUBTLE MEMORY / READY CAPSULE CARD (ONLY ON TODAY) */}
      {!isFuture && (readyCapsules.length > 0 || topFlashback) && (
        <section className="space-y-2">
          {readyCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'capsules')}
              className="ios-card flex w-full items-center gap-3 rounded-[22px] bg-gradient-to-r from-[#FBECE7] to-[#F7F4EC] px-4 py-3.5 text-left transition hover:-translate-y-0.5 active:scale-[0.99] dark:border-[#F58C73]/22 dark:from-[#301E22]/90 dark:to-[#17242E]/90"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E06D53] to-[#F29C7E] text-white shadow-xs">
                <MailOpen className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-[#D15B41] dark:text-[#F08D76]">
                  Capsulă gata de deschis
                </div>
                <div className="truncate text-sm font-semibold text-[#18221F] dark:text-white">
                  {readyCapsules[0].title}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#C6C0B4]" />
            </button>
          )}
          {topFlashback && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'timemachine')}
              className="ios-card flex w-full items-center gap-3 rounded-[22px] bg-gradient-to-r from-[#EFEBF9] to-[#F7F4EC] px-4 py-3.5 text-left transition hover:-translate-y-0.5 active:scale-[0.99] dark:border-[#A59BF5]/22 dark:from-[#221F3B]/90 dark:to-[#162530]/90"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7269C4] to-[#9D95E8] text-white shadow-xs">
                <CalendarHeart className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-[#7269C4] dark:text-[#9E96EB]">
                  În ziua asta · {topFlashback.horizonLabel}
                </div>
                <div className="truncate text-sm font-semibold text-[#18221F] dark:text-white">
                  {topFlashback.memoryTitle || topFlashback.experienceTitle || topFlashback.date}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#C6C0B4]" />
            </button>
          )}
        </section>
      )}
    </div>
  );
};
