import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarHeart,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  MailOpen,
  Palmtree,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { PREP_CHECKLIST_ITEMS } from '../../data/biblia2027';
import { addDaysISO } from '../../engine/cityEngine';
import { computeDailyRings, computeWeekRingsStrip } from '../../engine/dailyRingsEngine';
import { computeOnThisDayMemories } from '../../engine/chroniclerEngine';
import {
  getDayKeyFromISO,
  getResolvedDayPlan,
  getSeasonForDate,
  getWeekNumberOfYear,
} from '../../engine/nutritionEngine';
import { useNutritionPrefs } from '../../lib/nutritionStorage';
import { formatCompactDateRo } from '../ActiveDateBar';
import { DailyTelemetryCard } from '../citadel/DailyTelemetryCard';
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
    todayISO,
    activeDate,
    activeLog,
    isEditingPastDate,
    setActiveDate,
    resetToToday,
    setPlanMode,
    toggleVacationMode,
    setVacationRange,
    togglePrepChecklist,
  } = useCronica();

  const [prefs, setPrefs] = useNutritionPrefs();
  const [showTelemetry, setShowTelemetry] = useState(false);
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

  // Live 52-week nutrition context for activeDate (shared reactively with Nutriție tab)
  const weekNum = useMemo(() => getWeekNumberOfYear(activeDate), [activeDate]);
  const dayKey = useMemo(() => getDayKeyFromISO(activeDate), [activeDate]);
  const season = useMemo(() => getSeasonForDate(activeDate), [activeDate]);

  const dayNutritionPlan = useMemo(
    () => getResolvedDayPlan(weekNum, dayKey, prefs, season),
    [weekNum, dayKey, prefs, season]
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

  const isVacation = Boolean(activeLog.vacationMode);

  const dayMoodText = isVacation
    ? 'Mod concediu · pauză protejată'
    : summary.vitalityScore >= 85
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
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
      {/* 1. AIRY BORDERLESS 7-DAY WEEK STRIP */}
      <div className="space-y-2">
        <div className="grid grid-cols-7 gap-1 px-0.5">
          {weekStrip.map((day) => {
            const selected = day.date === activeDate;
            const hasActivity = day.movePct > 0 || day.nutritionPct > 0 || day.mindPct > 0;
            const strongDay =
              day.closedCount >= 2 || (day.movePct + day.nutritionPct + day.mindPct) / 3 >= 60;
            return (
              <button
                key={day.date}
                type="button"
                disabled={day.isFuture && !day.isVacation}
                onClick={() => setActiveDate(day.date)}
                className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 disabled:opacity-30 ${
                  selected
                    ? 'bg-[#23332D] text-[#FCFBF8] shadow-sm dark:bg-[#EAE6DC] dark:text-[#1A2420]'
                    : day.isVacation
                      ? 'bg-[#4C8FA6]/12 text-[#2F6275] hover:bg-[#4C8FA6]/20 dark:bg-[#4C8FA6]/20 dark:text-[#74B9CF]'
                      : 'text-[#606B66] hover:bg-black/[0.04] dark:text-[#9BA6A0] dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                  {day.weekdayShort}
                </span>
                <span className="mt-1 text-[14px] font-bold tabular-nums">{day.dayNumber}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    day.isVacation
                      ? selected
                        ? 'bg-[#74B9CF] dark:bg-[#4C8FA6]'
                        : 'bg-[#4C8FA6]'
                      : strongDay
                        ? 'bg-[#4E9671]'
                        : hasActivity
                          ? selected
                            ? 'bg-[#74B9CF] dark:bg-[#3B7A69]'
                            : 'bg-[#3B7A69]'
                          : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Date-return strip ONLY when inspecting a past/future day */}
        {isEditingPastDate && (
          <div className="flex items-center justify-between rounded-2xl bg-[#FAF1E4] px-3.5 py-2 text-xs text-[#8D5C21] dark:bg-[#E3AA64]/15 dark:text-[#E3AA64]">
            <span className="font-medium">
              Vizualizezi <strong>{formatCompactDateRo(activeDate, todayISO)}</strong>
            </span>
            <button
              type="button"
              onClick={resetToToday}
              className="inline-flex items-center gap-1 rounded-full bg-[#3B7A69] px-3 py-1 text-[11px] font-semibold text-white"
            >
              <RotateCcw className="h-3 w-3" /> Înapoi la Azi
            </button>
          </div>
        )}
      </div>

      {/* 2. SLIM, CALM DAILY PROGRESS HEADER + 3-WAY MODE (Normal · Zi grea · Concediu) */}
      <section className="ios-card rounded-[24px] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            {isVacation ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-base font-bold text-[#3D7A8E] dark:text-[#74B9CF]">
                  <Palmtree className="h-4.5 w-4.5" />
                  Mod Concediu
                </span>
                {city.currentStreak > 0 && (
                  <span className="rounded-full bg-[#4C8FA6]/12 px-2 py-0.5 text-[11px] font-semibold text-[#3D7A8E] tabular-nums dark:bg-[#4C8FA6]/22 dark:text-[#74B9CF]">
                    Streak {city.currentStreak}z protejat
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-[#1E2623] tabular-nums dark:text-white">
                  {summary.habitsDone}
                  <span className="text-sm font-medium text-[#848F8A]">/{summary.habitsTotal}</span>
                </span>
                <span className="text-xs font-semibold text-[#3B7A69] tabular-nums dark:text-[#68B59E]">
                  {summary.vitalityScore}%
                </span>
                <span className="truncate text-xs text-[#848F8A]">
                  · {dayMoodText}
                  {city.currentStreak > 0 ? ` · ${city.currentStreak}z` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isVacation
                ? 'bg-gradient-to-r from-[#4C8FA6] to-[#74B9CF]'
                : 'bg-gradient-to-r from-[#3B7A69] via-[#4E9671] to-[#6FAF8B]'
            }`}
            style={{
              width: isVacation
                ? '100%'
                : `${Math.max(summary.vitalityScore > 0 ? 4 : 0, summary.vitalityScore)}%`,
            }}
          />
        </div>

        {/* Clean 3-option mode switcher: Normal · Zi grea · Concediu */}
        <div className="ios-segmented mt-3 grid grid-cols-3 gap-1 rounded-full p-0.5 text-[11.5px] font-semibold">
          <button
            type="button"
            onClick={() => setPlanMode('A', activeDate)}
            className={`rounded-full py-1.5 transition ${
              !isVacation && activeLog.planMode === 'A'
                ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                : 'text-[#606B66] dark:text-[#9BA6A0]'
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => setPlanMode('B', activeDate)}
            className={`rounded-full py-1.5 transition ${
              !isVacation && activeLog.planMode === 'B'
                ? 'bg-white text-[#8D5C21] shadow-2xs dark:bg-[#2F3934] dark:text-[#E3AA64]'
                : 'text-[#606B66] dark:text-[#9BA6A0]'
            }`}
          >
            Zi grea
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isVacation) toggleVacationMode(activeDate);
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 transition ${
              isVacation
                ? 'bg-[#4C8FA6] text-white shadow-2xs'
                : 'text-[#606B66] dark:text-[#9BA6A0]'
            }`}
          >
            <Palmtree className="h-3 w-3" />
            Concediu
          </button>
        </div>
      </section>

      {/* 2B. PEACEFUL VACATION CARD (WHEN IN CONCEDIU MODE) */}
      {isVacation && (
        <section className="ios-card space-y-3 rounded-[24px] border-[#4C8FA6]/25 bg-gradient-to-br from-[#F3F8FA] to-[#FCFBF8] p-4 dark:border-[#74B9CF]/25 dark:from-[#182529] dark:to-[#1B211E]">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4C8FA6]/15 text-[#4C8FA6] dark:bg-[#4C8FA6]/25 dark:text-[#74B9CF]">
              <Palmtree className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-[#1E2623] dark:text-white">
                Zi liberă, fără presiune
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
                Ești plecat / în concediu — această zi nu îți rupe streak-ul, nu îți scade mediile
                din Statistici și pune pe silențios reminderele de rutină.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setShowVacationPlanner((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4C8FA6]/14 px-3.5 py-1.5 text-xs font-semibold text-[#2F6275] transition hover:bg-[#4C8FA6]/22 active:scale-95 dark:bg-[#4C8FA6]/25 dark:text-[#74B9CF]"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              {showVacationPlanner ? 'Ascunde perioada' : 'Marchează mai multe zile'}
            </button>

            <button
              type="button"
              onClick={() => setShowRoutineOnVacation((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-medium text-[#606B66] transition hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
            >
              {showRoutineOnVacation ? 'Ascunde rutina zilnică' : 'Notează ceva opțional azi'}
              {showRoutineOnVacation ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {showVacationPlanner && (
            <div className="space-y-2.5 rounded-2xl bg-white/80 p-3 dark:bg-[#1B211E]/90">
              <div className="text-[11px] font-medium text-[#606B66] dark:text-[#9BA6A0]">
                Pleci mai multe zile? Marchează toată perioada dintr-o dată:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block rounded-xl bg-[#EFECE4] px-2.5 py-1.5 dark:bg-[#242C28]">
                  <span className="block text-[10px] font-medium text-[#606B66] dark:text-[#9BA6A0]">
                    De la
                  </span>
                  <input
                    type="date"
                    value={vacStart}
                    onChange={(e) => setVacStart(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#1E2623] outline-none tabular-nums dark:text-white"
                  />
                </label>
                <label className="block rounded-xl bg-[#EFECE4] px-2.5 py-1.5 dark:bg-[#242C28]">
                  <span className="block text-[10px] font-medium text-[#606B66] dark:text-[#9BA6A0]">
                    Până la
                  </span>
                  <input
                    type="date"
                    value={vacEnd}
                    onChange={(e) => setVacEnd(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#1E2623] outline-none tabular-nums dark:text-white"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVacationRange(vacStart, vacEnd, true);
                  setShowVacationPlanner(false);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#4C8FA6] py-2 text-xs font-semibold text-white transition hover:bg-[#3D7A8E] active:scale-[0.98]"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                Salvează perioada de concediu ✓
              </button>
            </div>
          )}
        </section>
      )}

      {/* 3–6. DAILY EXECUTION BLOCKS (Tucked gently away on Vacation unless user expands them!) */}
      {(!isVacation || showRoutineOnVacation) && (
        <>
          <DailyPrepAndScheduleBlock
            activeDate={activeDate}
            weekNum={weekNum}
            dayKey={dayKey}
            season={season}
            prefs={prefs}
            setPrefs={setPrefs}
            onOpenTab={onOpenTab}
          />

          <DailyFitnessBlock
            activeDate={activeDate}
            activeLog={activeLog}
            onOpenTab={onOpenTab}
          />

          <DailyNutritionBlock
            activeDate={activeDate}
            activeLog={activeLog}
            dayPlan={dayNutritionPlan}
            prefs={prefs}
            setPrefs={setPrefs}
          />

          <DailyMindAndRoutineBlock activeDate={activeDate} activeLog={activeLog} />
        </>
      )}

      {/* 7. QUIET OPTIONAL EXPANDABLES (TELEMETRY + 2027 PREP) */}
      <section className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        <div>
          <button
            type="button"
            onClick={() => setShowTelemetry((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Activity className="h-4.5 w-4.5 text-[#6F6AA6]" />
              <div>
                <div className="text-sm font-medium text-[#1E2623] dark:text-white">
                  Cum te simți azi?
                </div>
                <div className="text-[11px] text-[#848F8A]">
                  {hasTelemetryValues
                    ? 'Check-in completat — apasă pentru editare'
                    : 'Energie, spate, genunchi, pași și notițe'}
                </div>
              </div>
            </div>
            {showTelemetry ? (
              <ChevronUp className="h-4 w-4 text-[#848F8A]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#848F8A]" />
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
              <Shield className="h-4.5 w-4.5 text-[#3B7A69]" />
              <div>
                <div className="text-sm font-medium text-[#1E2623] dark:text-white">
                  Pregătire 2027
                </div>
                <div className="text-[11px] text-[#848F8A] tabular-nums">
                  {prepDoneCount} din {PREP_CHECKLIST_ITEMS.length} bifate
                </div>
              </div>
            </div>
            {showPrepChecklist ? (
              <ChevronUp className="h-4 w-4 text-[#848F8A]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#848F8A]" />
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
                          ? 'border-[#4E9671] bg-[#4E9671] text-white'
                          : 'border-[#D3CEC2] dark:border-[#58655E]'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`flex-1 ${
                        done ? 'text-[#848F8A] line-through' : 'text-[#1E2623] dark:text-white'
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

      {/* 8. SUBTLE MEMORY / READY CAPSULE CARD (ONLY WHEN RELEVANT) */}
      {(readyCapsules.length > 0 || topFlashback) && (
        <section className="space-y-2">
          {readyCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'capsules')}
              className="ios-card flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <MailOpen className="h-5 w-5 shrink-0 text-[#C96E5B]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold text-[#C96E5B]">
                  Capsulă gata de deschis
                </div>
                <div className="truncate text-sm font-semibold text-[#1E2623] dark:text-white">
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
              className="ios-card flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <CalendarHeart className="h-5 w-5 shrink-0 text-[#6F6AA6]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold text-[#6F6AA6]">
                  În ziua asta · {topFlashback.horizonLabel}
                </div>
                <div className="truncate text-sm font-semibold text-[#1E2623] dark:text-white">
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
