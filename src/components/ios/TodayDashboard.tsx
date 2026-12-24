import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarHeart,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  MailOpen,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { PREP_CHECKLIST_ITEMS } from '../../data/biblia2027';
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
    togglePrepChecklist,
  } = useCronica();

  const [prefs, setPrefs] = useNutritionPrefs();
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [showPrepChecklist, setShowPrepChecklist] = useState(false);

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
                disabled={day.isFuture}
                onClick={() => setActiveDate(day.date)}
                className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 disabled:opacity-30 ${
                  selected
                    ? 'bg-[#23332D] text-[#FCFBF8] shadow-sm dark:bg-[#EAE6DC] dark:text-[#1A2420]'
                    : 'text-[#606B66] hover:bg-black/[0.04] dark:text-[#9BA6A0] dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                  {day.weekdayShort}
                </span>
                <span className="mt-1 text-[14px] font-bold tabular-nums">{day.dayNumber}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    strongDay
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

        {/* Date-return strip ONLY when inspecting a past day */}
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

      {/* 2. SLIM, CALM DAILY PROGRESS HEADER (keeps actual day actions immediately visible!) */}
      <section className="ios-card rounded-[24px] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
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
          </div>

          <div className="ios-segmented inline-flex shrink-0 rounded-full p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPlanMode('A', activeDate)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                activeLog.planMode === 'A'
                  ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                  : 'text-[#848F8A]'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setPlanMode('B', activeDate)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                activeLog.planMode === 'B'
                  ? 'bg-white text-[#C78A42] shadow-2xs dark:bg-[#2F3934] dark:text-[#E3AA64]'
                  : 'text-[#848F8A]'
              }`}
            >
              Zi grea
            </button>
          </div>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3B7A69] via-[#4E9671] to-[#6FAF8B] transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(summary.vitalityScore > 0 ? 4 : 0, summary.vitalityScore)}%`,
            }}
          />
        </div>
      </section>

      {/* 3. SHOPPING / BATCH DAY STATUS + TODAY'S FACULTY SCHEDULE */}
      <DailyPrepAndScheduleBlock
        activeDate={activeDate}
        weekNum={weekNum}
        dayKey={dayKey}
        season={season}
        prefs={prefs}
        setPrefs={setPrefs}
        onOpenTab={onOpenTab}
      />

      {/* 4. MOVEMENT: BACK ROUTINE + TODAY'S WORKOUT (#N) + TENNIS KNEE */}
      <DailyFitnessBlock
        activeDate={activeDate}
        activeLog={activeLog}
        onOpenTab={onOpenTab}
      />

      {/* 5. NUTRITION & HYDRATION: WATER + 4 MEALS (EXPANDABLE) + SUPPLEMENTS + GREGER */}
      <DailyNutritionBlock
        activeDate={activeDate}
        activeLog={activeLog}
        dayPlan={dayNutritionPlan}
        prefs={prefs}
        setPrefs={setPrefs}
      />

      {/* 6. FOCUS, READING, SLEEP & REMAINING ANCHORS (ZERO DUPLICATION) */}
      <DailyMindAndRoutineBlock activeDate={activeDate} activeLog={activeLog} />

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
