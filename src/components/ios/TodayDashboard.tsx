import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarHeart,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Droplets,
  Dumbbell,
  MailOpen,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Timer,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { DAILY_HABITS, PREP_CHECKLIST_ITEMS } from '../../data/biblia2027';
import { getSessionPlan2027, resolveWorkoutProgramState } from '../../data/workoutPlan2027';
import { computeDailyRings, computeWeekRingsStrip } from '../../engine/dailyRingsEngine';
import { computeOnThisDayMemories } from '../../engine/chroniclerEngine';
import {
  getDayKeyFromISO,
  getResolvedDayPlan,
  getSeasonForDate,
  getWeekNumberOfYear,
} from '../../engine/nutritionEngine';
import { loadNutritionPrefs } from '../../lib/nutritionStorage';
import { playGentleChime } from '../../lib/chime';
import { formatCompactDateRo } from '../ActiveDateBar';
import { DailyTelemetryCard } from '../citadel/DailyTelemetryCard';

export type AppTabId = 'today' | 'nutrition' | 'fitness' | 'life' | 'progress';
export type LifeSubTabId = 'career' | 'sleep' | 'library' | 'campaigns';

interface TodayDashboardProps {
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

const SEGMENT_TITLES: Record<'dimineata' | 'zi' | 'seara', string> = {
  dimineata: 'Dimineață',
  zi: 'Pe parcursul zilei',
  seara: 'Seară',
};

export const TodayDashboard: React.FC<TodayDashboardProps> = ({ onOpenTab }) => {
  const {
    state,
    city,
    todayISO,
    todayLog,
    activeDate,
    activeLog,
    isEditingPastDate,
    setActiveDate,
    resetToToday,
    toggleHabit,
    setPlanMode,
    addWater,
    toggleMealCompleted,
    togglePrepChecklist,
  } = useCronica();

  const [showTelemetry, setShowTelemetry] = useState(false);
  const [showPrepChecklist, setShowPrepChecklist] = useState(false);
  const [fiveMinLeft, setFiveMinLeft] = useState(0);
  const [fiveMinDone, setFiveMinDone] = useState(false);

  useEffect(() => {
    if (fiveMinLeft <= 0) return;
    const id = window.setInterval(() => {
      setFiveMinLeft((s) => {
        if (s <= 1) {
          playGentleChime('complete');
          setFiveMinDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [fiveMinLeft]);

  const summary = useMemo(() => computeDailyRings(state, activeDate), [state, activeDate]);
  const weekStrip = useMemo(
    () => computeWeekRingsStrip(state, activeDate, todayISO),
    [state, activeDate, todayISO]
  );

  // Today's 52-week Nutrition Plan for calm 1-tap meal check-off
  const nutritionPrefs = useMemo(() => loadNutritionPrefs(), [activeDate]);
  const dayNutritionPlan = useMemo(() => {
    const wk = getWeekNumberOfYear(activeDate);
    const dk = getDayKeyFromISO(activeDate);
    const season = getSeasonForDate(activeDate);
    return getResolvedDayPlan(wk, dk, nutritionPrefs, season);
  }, [activeDate, nutritionPrefs]);

  const eatenMacros = useMemo(() => {
    const done = activeLog.mealsCompleted || [];
    return dayNutritionPlan.slots.reduce(
      (acc, slot) => {
        if (!done.includes(slot.completionKey)) return acc;
        return {
          kcal: acc.kcal + slot.meal.macroPer1Persoana.kcal,
          proteina: acc.proteina + slot.meal.macroPer1Persoana.proteina,
        };
      },
      { kcal: 0, proteina: 0 }
    );
  }, [dayNutritionPlan.slots, activeLog.mealsCompleted]);

  const mealsDoneCount = (activeLog.mealsCompleted || []).filter((k) =>
    dayNutritionPlan.slots.some((s) => s.completionKey === k)
  ).length;

  const nextSession2027 = useMemo(() => {
    const prog = resolveWorkoutProgramState(state.profile.workoutProgramState);
    return getSessionPlan2027(prog.currentSessionNumber);
  }, [state.profile.workoutProgramState]);

  // Single quiet "What's Next Now" focus recommendation
  const nextFocus = useMemo(() => {
    const h = new Date().getHours();
    if (!todayLog.habits.water_morning && h < 11) {
      return {
        label: 'Acum',
        title: '500 ml apă + 10 min spate',
        subtitle: 'Start simplu înainte de telefon',
        cta: 'Începe',
        action: () => onOpenTab('fitness'),
      };
    }
    if (!todayLog.habits.back_routine && h < 14) {
      return {
        label: 'Acum',
        title: 'Rutina de 10 min pentru spate',
        subtitle: 'Îți ține coloana relaxată toată ziua',
        cta: 'Pornește',
        action: () => onOpenTab('fitness'),
      };
    }
    if (!todayLog.habits.deep_work && h >= 9 && h < 19) {
      return {
        label: 'Focus',
        title: 'Bloc Deep Work (Fotografie / QA)',
        subtitle: 'Telefonul departe · 1 sesiune curată',
        cta: 'Timer',
        action: () => onOpenTab('life', 'career'),
      };
    }
    if (!todayLog.habits.workout_cardio && h >= 10 && h < 20) {
      return {
        label: `Antrenament #${nextSession2027.sessionNumber}`,
        title: nextSession2027.shortTitle,
        subtitle: `~${nextSession2027.estimatedMin} min · Faza ${nextSession2027.phase.phase}`,
        cta: 'Începe',
        action: () => onOpenTab('fitness'),
      };
    }
    if (todayLog.waterMl < 2000 && h < 20) {
      return {
        label: 'Hidratare',
        title: `Încă ${((2000 - todayLog.waterMl) / 1000).toFixed(1)} L până la 2 L`,
        subtitle: 'Un pahar mare acum',
        cta: '+500 ml',
        action: () => addWater(500, activeDate),
      };
    }
    if (!todayLog.habits.reading_15min) {
      return {
        label: 'Seară',
        title: '15–20 min de lectură',
        subtitle: 'Lasă telefonul departe de pat',
        cta: 'Lectură',
        action: () => onOpenTab('life', 'library'),
      };
    }
    return {
      label: 'Zi completă',
      title: 'Pregătește un somn de 8 ore',
      subtitle: 'Ai făcut ce era important azi',
      cta: 'Somn',
      action: () => onOpenTab('life', 'sleep'),
    };
  }, [todayLog, nextSession2027, onOpenTab, addWater, activeDate]);

  const readyCapsules = useMemo(
    () => (state.timeCapsules || []).filter((c) => !c.openedAt && c.unlockDate <= todayISO),
    [state.timeCapsules, todayISO]
  );
  const topFlashback = useMemo(() => computeOnThisDayMemories(state, todayISO)[0], [state, todayISO]);

  const waterPct = Math.min(100, Math.round(((activeLog.waterMl || 0) / 2000) * 100));
  const prepDoneCount = PREP_CHECKLIST_ITEMS.filter((i) => state.profile.prepChecklist[i.id]).length;
  const targetMinHabits = activeLog.planMode === 'B' ? 3 : 6;
  const dayMoodText =
    summary.vitalityScore >= 85
      ? 'Zi excelentă'
      : summary.isDaySuccessful
        ? 'Zi validată ✓'
        : summary.vitalityScore >= 35
          ? 'Ești în ritm'
          : 'Un pas pe rând';

  const hasTelemetryValues = Boolean(
    activeLog.energyScore ||
      activeLog.moodScore ||
      activeLog.backPainScore !== undefined ||
      activeLog.stepsCount ||
      activeLog.notes
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      {/* 1. AIRY BORDERLESS 7-DAY WEEK STRIP */}
      <div className="space-y-2">
        <div className="grid grid-cols-7 gap-1 px-0.5">
          {weekStrip.map((day) => {
            const selected = day.date === activeDate;
            const hasActivity = day.movePct > 0 || day.nutritionPct > 0 || day.mindPct > 0;
            const strongDay = day.closedCount >= 2 || (day.movePct + day.nutritionPct + day.mindPct) / 3 >= 60;
            return (
              <button
                key={day.date}
                type="button"
                disabled={day.isFuture}
                onClick={() => setActiveDate(day.date)}
                className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 disabled:opacity-30 ${
                  selected
                    ? 'bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1C1C1E]'
                    : 'text-[#6E6E73] hover:bg-black/[0.04] dark:text-[#98989D] dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                  {day.weekdayShort}
                </span>
                <span className="mt-1 text-[14px] font-bold tabular-nums">{day.dayNumber}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    strongDay
                      ? 'bg-[#34C759]'
                      : hasActivity
                        ? selected
                          ? 'bg-[#64D2FF] dark:bg-[#007AFF]'
                          : 'bg-[#007AFF]'
                        : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Show date-return strip ONLY when viewing a past day */}
        {isEditingPastDate && (
          <div className="flex items-center justify-between rounded-2xl bg-[#FFF4E5] px-3.5 py-2 text-xs text-[#9A5300] dark:bg-[#FF9F0A]/15 dark:text-[#FFB340]">
            <span className="font-medium">
              Vizualizezi <strong>{formatCompactDateRo(activeDate, todayISO)}</strong>
            </span>
            <button
              type="button"
              onClick={resetToToday}
              className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-3 py-1 text-[11px] font-semibold text-white"
            >
              <RotateCcw className="h-3 w-3" /> Înapoi la Azi
            </button>
          </div>
        )}
      </div>

      {/* 2. CALM HERO CARD: DAILY PROGRESS + ONE CLEAR NEXT STEP */}
      <section className="ios-card rounded-[28px] p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#86868B]">{dayMoodText}</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tracking-tight text-[#1D1D1F] tabular-nums dark:text-white">
                {summary.habitsDone}
                <span className="text-base font-medium text-[#86868B]">/{summary.habitsTotal}</span>
              </span>
              <span className="text-xs text-[#86868B]">
                obiceiuri{city.currentStreak > 0 ? ` · ${city.currentStreak} zile la rând` : ''}
              </span>
            </div>
          </div>
          <span className="font-display text-lg font-bold text-[#007AFF] tabular-nums dark:text-[#409CFF]">
            {summary.vitalityScore}%
          </span>
        </div>

        {/* Single Fluid Progress Bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#007AFF] to-[#34C759] transition-all duration-700 ease-out"
            style={{ width: `${Math.max(summary.vitalityScore > 0 ? 4 : 0, summary.vitalityScore)}%` }}
          />
        </div>

        {/* One Clear Focus Action Right Now */}
        {!isEditingPastDate && (
          <div className="mt-5 border-t border-black/[0.06] pt-4 dark:border-white/10">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#007AFF] dark:text-[#64D2FF]">
                  {nextFocus.label}
                </div>
                <div className="mt-0.5 truncate text-[16px] font-bold text-[#1D1D1F] dark:text-white">
                  {nextFocus.title}
                </div>
                <div className="text-xs text-[#86868B]">{nextFocus.subtitle}</div>
              </div>
              <button
                type="button"
                onClick={nextFocus.action}
                className="shrink-0 rounded-full bg-[#007AFF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0066D6] active:scale-95"
              >
                {nextFocus.cta}
              </button>
            </div>

            {/* Subtle 5-Minute Anti-Inertia Starter (only expands when active!) */}
            <div className="mt-3 flex items-center justify-between">
              {fiveMinLeft > 0 ? (
                <button
                  type="button"
                  onClick={() => setFiveMinLeft(0)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9500]/15 px-3 py-1 text-xs font-semibold text-[#C86D00] tabular-nums dark:text-[#FFB340]"
                >
                  <Timer className="h-3.5 w-3.5" />
                  {Math.floor(fiveMinLeft / 60)}:{String(fiveMinLeft % 60).padStart(2, '0')} · Oprește
                </button>
              ) : fiveMinDone ? (
                <span className="text-xs font-medium text-[#248A3D] dark:text-[#30D158]">
                  5 minute bifate — continuă doar dacă simți ritmul.
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setFiveMinDone(false);
                    setFiveMinLeft(5 * 60);
                    playGentleChime('step');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#86868B] transition hover:text-[#007AFF]"
                >
                  <Play className="h-3 w-3" /> N-ai chef? Începe doar 5 minute
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. CORE DAILY ESSENTIALS: WATER + MOVEMENT IN ONE CALM CARD */}
      <section className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-[#86868B]">
          Esențial azi
        </h2>
        <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
          {/* Row 1: Hydration */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#32ADE6]/14 text-[#007AFF] dark:text-[#64D2FF]">
                  <Droplets className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1D1D1F] dark:text-white">Apă</div>
                  <div className="text-xs text-[#86868B] tabular-nums">
                    {((activeLog.waterMl || 0) / 1000).toFixed(2)} / 2.00 L
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {(activeLog.waterMl || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => addWater(-250, activeDate)}
                    aria-label="Scade 250 ml"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition active:scale-95 dark:bg-white/10 dark:text-[#D1D1D6]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => addWater(250, activeDate)}
                  className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-[#1D1D1F] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
                >
                  <Plus className="h-3 w-3" /> 250
                </button>
                <button
                  type="button"
                  onClick={() => addWater(500, activeDate)}
                  className="inline-flex items-center gap-0.5 rounded-full bg-[#007AFF] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0066D6] active:scale-95"
                >
                  <Plus className="h-3 w-3" /> 500
                </button>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#32ADE6] transition-all duration-500"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          {/* Row 2: Movement / Workout */}
          <div className="flex items-center justify-between gap-3 p-4">
            <button
              type="button"
              onClick={() => onOpenTab('fitness')}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FA114F]/12 text-[#FA114F]">
                <Dumbbell className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  {activeLog.habits.workout_cardio
                    ? 'Antrenament finalizat ✓'
                    : `#${nextSession2027.sessionNumber} · ${nextSession2027.shortTitle}`}
                </div>
                <div className="text-xs text-[#86868B]">
                  ~{nextSession2027.estimatedMin} min · Deschide planul
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleHabit('back_routine', activeDate)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                activeLog.habits.back_routine
                  ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                  : 'bg-black/[0.05] text-[#1D1D1F] hover:bg-black/10 dark:bg-white/10 dark:text-white'
              }`}
            >
              {activeLog.habits.back_routine ? 'Spate ✓' : 'Spate 10m'}
            </button>
          </div>
        </div>
      </section>

      {/* 4. TODAY'S MEALS (CLEAN 4-ROW CHECKLIST, ZERO VISUAL CLUTTER) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Mâncare · {mealsDoneCount}/4
          </h2>
          <button
            type="button"
            onClick={() => onOpenTab('nutrition')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#007AFF] dark:text-[#409CFF]"
          >
            <span className="text-[#86868B] tabular-nums">
              {eatenMacros.kcal} kcal · {eatenMacros.proteina}g P
            </span>
            <span>· Meniu</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
          {dayNutritionPlan.slots.map((slot) => {
            const done = (activeLog.mealsCompleted || []).includes(slot.completionKey);
            return (
              <button
                key={slot.completionKey}
                type="button"
                onClick={() =>
                  toggleMealCompleted(slot.completionKey, activeDate, {
                    mealId: slot.meal.id,
                    title: slot.meal.titlu,
                    slotLabel: slot.slotLabel,
                    kcal: slot.meal.macroPer1Persoana.kcal,
                    proteina: slot.meal.macroPer1Persoana.proteina,
                    carbohidrati: slot.meal.macroPer1Persoana.carbohidrati,
                    grasimiTotale: slot.meal.macroPer1Persoana.grasimiTotale,
                    grasimiSaturate: slot.meal.macroPer1Persoana.grasimiSaturate,
                    fibre: slot.meal.macroPer1Persoana.fibre,
                  })
                }
                className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-black/[0.02] active:bg-black/[0.04] dark:hover:bg-white/[0.03]"
              >
                <span
                  className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    done
                      ? 'border-[#34C759] bg-[#34C759] text-white'
                      : 'border-[#D1D1D6] dark:border-[#636366]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-[14px] font-medium ${
                      done
                        ? 'text-[#86868B] line-through'
                        : 'text-[#1D1D1F] dark:text-white'
                    }`}
                  >
                    {slot.meal.titlu}
                  </div>
                  <div className="text-[11px] text-[#86868B]">{slot.slotLabel}</div>
                </div>

                <span className="shrink-0 text-xs font-medium text-[#86868B] tabular-nums">
                  {slot.meal.macroPer1Persoana.kcal} kcal
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. DAILY HABITS (CLEAN iOS REMINDERS FLOW — ZERO SUBTITLE CLUTTER) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Rutină zilnică · min {targetMinHabits}
          </h2>
          <div className="ios-segmented inline-flex rounded-full p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPlanMode('A', activeDate)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                activeLog.planMode === 'A'
                  ? 'bg-white text-[#1D1D1F] shadow-2xs dark:bg-[#3A3A3C] dark:text-white'
                  : 'text-[#86868B]'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setPlanMode('B', activeDate)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                activeLog.planMode === 'B'
                  ? 'bg-white text-[#FF9500] shadow-2xs dark:bg-[#3A3A3C] dark:text-[#FFB340]'
                  : 'text-[#86868B]'
              }`}
            >
              Zi grea
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {(['dimineata', 'zi', 'seara'] as const).map((seg) => {
            const items = DAILY_HABITS.filter((h) => h.segment === seg);
            return (
              <div key={seg} className="space-y-1.5">
                <div className="px-1 text-[11px] font-medium text-[#86868B]">
                  {SEGMENT_TITLES[seg]}
                </div>
                <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
                  {items.map((h) => {
                    const checked = Boolean(activeLog.habits[h.id]);
                    const isPlanB = activeLog.planMode === 'B';
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => toggleHabit(h.id, activeDate)}
                        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-black/[0.02] active:bg-black/[0.04] dark:hover:bg-white/[0.03]"
                      >
                        <span
                          className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                            checked
                              ? 'border-[#007AFF] bg-[#007AFF] text-white'
                              : isPlanB
                                ? 'border-[#FF9500]'
                                : 'border-[#D1D1D6] dark:border-[#636366]'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[14px] font-medium ${
                              checked
                                ? 'text-[#86868B] line-through'
                                : 'text-[#1D1D1F] dark:text-white'
                            }`}
                          >
                            {h.shortTitle}
                          </div>
                          {isPlanB && (
                            <div className="mt-0.5 text-[11px] text-[#86868B]">{h.planB}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. QUIET OPTIONAL EXPANDABLES (TELEMETRY + 2027 PREP — ZERO VISUAL NOISE UNTIL TAPPED) */}
      <section className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        <div>
          <button
            type="button"
            onClick={() => setShowTelemetry((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Activity className="h-4.5 w-4.5 text-[#5856D6]" />
              <div>
                <div className="text-sm font-medium text-[#1D1D1F] dark:text-white">
                  Cum te simți azi?
                </div>
                <div className="text-[11px] text-[#86868B]">
                  {hasTelemetryValues
                    ? 'Check-in completat — apasă pentru editare'
                    : 'Energie, spate, genunchi, pași și notițe'}
                </div>
              </div>
            </div>
            {showTelemetry ? (
              <ChevronUp className="h-4 w-4 text-[#86868B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#86868B]" />
            )}
          </button>
          {showTelemetry && (
            <div className="ios-module-scope px-3 pb-4">
              <DailyTelemetryCard selectedDate={activeDate} log={activeLog} />
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowPrepChecklist((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Shield className="h-4.5 w-4.5 text-[#007AFF]" />
              <div>
                <div className="text-sm font-medium text-[#1D1D1F] dark:text-white">
                  Pregătire 2027
                </div>
                <div className="text-[11px] text-[#86868B] tabular-nums">
                  {prepDoneCount} din {PREP_CHECKLIST_ITEMS.length} bifate
                </div>
              </div>
            </div>
            {showPrepChecklist ? (
              <ChevronUp className="h-4 w-4 text-[#86868B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#86868B]" />
            )}
          </button>
          {showPrepChecklist && (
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
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                        done
                          ? 'border-[#34C759] bg-[#34C759] text-white'
                          : 'border-[#D1D1D6] dark:border-[#636366]'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`flex-1 ${
                        done ? 'text-[#86868B] line-through' : 'text-[#1D1D1F] dark:text-white'
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 7. SUBTLE MEMORY / READY CAPSULE CARD (ONLY WHEN RELEVANT!) */}
      {(readyCapsules.length > 0 || topFlashback) && (
        <section className="space-y-2">
          {readyCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'capsules')}
              className="ios-card flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <MailOpen className="h-5 w-5 shrink-0 text-[#FF2D55]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold text-[#FF2D55]">Capsulă gata de deschis</div>
                <div className="truncate text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  {readyCapsules[0].title}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </button>
          )}
          {topFlashback && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'timemachine')}
              className="ios-card flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <CalendarHeart className="h-5 w-5 shrink-0 text-[#5856D6]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold text-[#5856D6]">
                  În ziua asta · {topFlashback.horizonLabel}
                </div>
                <div className="truncate text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  {topFlashback.memoryTitle || topFlashback.experienceTitle || topFlashback.date}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </button>
          )}
        </section>
      )}
    </div>
  );
};
