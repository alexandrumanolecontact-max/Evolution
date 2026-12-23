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

        {/* Date-return strip ONLY when inspecting a past day */}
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

      {/* 2. SLIM, CALM DAILY PROGRESS HEADER (keeps actual day actions immediately visible!) */}
      <section className="ios-card rounded-[24px] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-[#1D1D1F] tabular-nums dark:text-white">
                {summary.habitsDone}
                <span className="text-sm font-medium text-[#86868B]">/{summary.habitsTotal}</span>
              </span>
              <span className="text-xs font-semibold text-[#007AFF] tabular-nums dark:text-[#409CFF]">
                {summary.vitalityScore}%
              </span>
              <span className="truncate text-xs text-[#86868B]">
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

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#007AFF] to-[#34C759] transition-all duration-700 ease-out"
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

      {/* 8. SUBTLE MEMORY / READY CAPSULE CARD (ONLY WHEN RELEVANT) */}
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
                <div className="text-[11px] font-semibold text-[#FF2D55]">
                  Capsulă gata de deschis
                </div>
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
