import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  CalendarHeart,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Droplets,
  Dumbbell,
  Flame,
  MailOpen,
  Minus,
  Moon,
  Play,
  Plus,
  Scale,
  Shield,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  Utensils,
  Zap,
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
import type { SecondaryModuleId } from '../../types/cronica';
import { ActiveDateBar } from '../ActiveDateBar';
import { DailyTelemetryCard } from '../citadel/DailyTelemetryCard';
import { ActivityRingsSvg } from './ActivityRingsSvg';

export type AppTabId = 'today' | 'nutrition' | 'fitness' | 'life' | 'progress';
export type LifeSubTabId = 'career' | 'sleep' | 'library' | 'campaigns';

interface TodayDashboardProps {
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
  onOpenLevelModal: () => void;
  onOpenQuickTool: (tool: SecondaryModuleId) => void;
}

const PERIOD_LABELS: Record<'dimineata' | 'zi' | 'seara', { title: string; subtitle: string; dot: string }> = {
  dimineata: { title: 'Dimineață', subtitle: 'Ancore de start', dot: '#FF9500' },
  zi: { title: 'Pe parcursul zilei', subtitle: 'Execuție & disciplină', dot: '#34C759' },
  seara: { title: 'Seară', subtitle: 'Închidere & somn adânc', dot: '#5856D6' },
};

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  onOpenTab,
  onOpenLevelModal,
  onOpenQuickTool,
}) => {
  const {
    state,
    city,
    playerLevel,
    todayISO,
    todayLog,
    activeDate,
    activeLog,
    isEditingPastDate,
    setActiveDate,
    toggleHabit,
    setPlanMode,
    addWater,
    toggleMealCompleted,
    togglePrepChecklist,
  } = useCronica();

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

  const rings = useMemo(() => computeDailyRings(state, activeDate), [state, activeDate]);
  const weekStrip = useMemo(
    () => computeWeekRingsStrip(state, activeDate, todayISO),
    [state, activeDate, todayISO]
  );

  // Today's 52-week Nutrition Plan for 1-tap meal check-off directly from Home!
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
          carbohidrati: acc.carbohidrati + slot.meal.macroPer1Persoana.carbohidrati,
          grasimiTotale:
            Math.round((acc.grasimiTotale + slot.meal.macroPer1Persoana.grasimiTotale) * 10) / 10,
          grasimiSaturate:
            Math.round((acc.grasimiSaturate + slot.meal.macroPer1Persoana.grasimiSaturate) * 10) / 10,
          fibre: Math.round((acc.fibre + slot.meal.macroPer1Persoana.fibre) * 10) / 10,
        };
      },
      { kcal: 0, proteina: 0, carbohidrati: 0, grasimiTotale: 0, grasimiSaturate: 0, fibre: 0 }
    );
  }, [dayNutritionPlan.slots, activeLog.mealsCompleted]);

  const nextSession2027 = useMemo(() => {
    const prog = resolveWorkoutProgramState(state.profile.workoutProgramState);
    return getSessionPlan2027(prog.currentSessionNumber);
  }, [state.profile.workoutProgramState]);

  // Smart Time-Aware Apple Spotlight Coach
  const liveCoach = useMemo(() => {
    const h = new Date().getHours();
    if (!todayLog.habits.water_morning && h < 11) {
      return {
        eyebrow: 'Prioritate Dimineață',
        title: '500 ml apă + 10 min Spate',
        detail: 'Pornește hidratarea, digestia și mobilitatea coloanei înainte de telefon.',
        cta: 'Ghid Spate 10m',
        action: () => onOpenTab('fitness'),
        microTask: 'Doar 5 min: bea un pahar mare cu apă și fă 10 repetări de Cat-Cow.',
        accent: '#FF9500',
      };
    }
    if (!todayLog.habits.back_routine && h < 14) {
      return {
        eyebrow: 'Protecție Coloană',
        title: 'Rutina de 10 minute pentru spate',
        detail: 'Menține coloana relaxată și postura dreaptă pe tot parcursul zilei.',
        cta: 'Pornește Ghidul Live',
        action: () => onOpenTab('fitness'),
        microTask: 'Doar 5 min: Cat-Cow + Open Books + Glute Bridge pe covor.',
        accent: '#FA114F',
      };
    }
    if (!todayLog.habits.deep_work && h >= 9 && h < 19) {
      return {
        eyebrow: 'Focus & Carieră',
        title: 'Bloc Deep Work (Fotografie / QA)',
        detail: 'Motivația apare după primele 10 minute. Pornește cronometrul fără telefon.',
        cta: 'Deschide Timer Focus',
        action: () => onOpenTab('life', 'career'),
        microTask: 'Doar 5 min: trimite un singur mesaj de outreach în Iași sau o aplicație QA.',
        accent: '#FF9500',
      };
    }
    if (!todayLog.habits.workout_cardio && h >= 10 && h < 20) {
      return {
        eyebrow: `Sesiunea #${nextSession2027.sessionNumber} · Ciclul ${nextSession2027.cycleNumber}/52`,
        title: nextSession2027.shortTitle,
        detail: `Faza ${nextSession2027.phase.phase} · ~${nextSession2027.estimatedMin} min · Progresie automată`,
        cta: 'Începe Antrenamentul',
        action: () => onOpenTab('fitness'),
        microTask: 'Doar 5 min: încălzire pe bandă (Nivel 2–4) și primele mobilizări.',
        accent: '#FA114F',
      };
    }
    if (todayLog.waterMl < 2000 && h < 20) {
      return {
        eyebrow: 'Hidratare Zilnică',
        title: `Încă ${((2000 - todayLog.waterMl) / 1000).toFixed(1)} L până la 2.0 L`,
        detail: 'Susține tranzitul intestinal, fibrele solubile și energia constantă.',
        cta: '+500 ml acum',
        action: () => addWater(500, activeDate),
        microTask: 'Bea un pahar mare chiar acum și bifează masa următoare.',
        accent: '#32ADE6',
      };
    }
    if (!todayLog.habits.reading_15min) {
      return {
        eyebrow: 'Rutină de Seară',
        title: '15–20 min Lectură cu Cronometru',
        detail: 'Lasă telefonul departe de pat și deschide cartea fizică.',
        cta: 'Pornește Lectura',
        action: () => onOpenTab('life', 'library'),
        microTask: 'Doar 5 min: deschide cartea și citește primele 3 pagini.',
        accent: '#00C7BE',
      };
    }
    return {
      eyebrow: 'Zi Câștigată',
      title: 'Pregătește un somn de 8–9 ore',
      detail: 'Ai bifat ancorele principale de azi. Verifică ora de culcare și închide ziua.',
      cta: 'Plan Somn & Detox',
      action: () => onOpenTab('life', 'sleep'),
      microTask: 'Spălat pe față & dinți, cremă, telefonul pe modul avion.',
      accent: '#5856D6',
    };
  }, [todayLog, nextSession2027, onOpenTab, addWater, activeDate]);

  // On This Day + Ready Time Capsules
  const readyCapsules = useMemo(
    () => (state.timeCapsules || []).filter((c) => !c.openedAt && c.unlockDate <= todayISO),
    [state.timeCapsules, todayISO]
  );
  const topFlashback = useMemo(() => computeOnThisDayMemories(state, todayISO)[0], [state, todayISO]);

  // Active Book & Life Glance Stats
  const activeBook = useMemo(
    () => state.books.find((b) => b.status === 'reading') || state.books[0],
    [state.books]
  );
  const bookPct = activeBook
    ? Math.min(100, Math.round((activeBook.currentPage / Math.max(1, activeBook.totalPages)) * 100))
    : 0;
  const housePct = Math.min(
    100,
    Math.round((city.stats.houseSavingsRon / Math.max(1, state.profile.houseFundGoalRon)) * 100)
  );
  const waterPct = Math.min(100, Math.round(((activeLog.waterMl || 0) / 2000) * 100));
  const prepDoneCount = PREP_CHECKLIST_ITEMS.filter((i) => state.profile.prepChecklist[i.id]).length;
  const targetMinHabits = activeLog.planMode === 'B' ? 3 : 6;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 pb-6">
      {/* 1. APPLE FITNESS 7-DAY MINI-RINGS WEEK STRIP + DATE PICKER */}
      <section className="ios-card overflow-hidden rounded-[26px]">
        <div className="grid grid-cols-7 gap-1 px-2.5 pb-2.5 pt-3">
          {weekStrip.map((day) => {
            const selected = day.date === activeDate;
            return (
              <button
                key={day.date}
                type="button"
                disabled={day.isFuture}
                onClick={() => setActiveDate(day.date)}
                className={`flex flex-col items-center rounded-2xl py-1.5 transition active:scale-95 disabled:opacity-35 ${
                  selected
                    ? 'bg-[#007AFF]/12 ring-1.5 ring-[#007AFF] dark:bg-[#0A84FF]/20'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase ${
                    selected
                      ? 'text-[#007AFF] dark:text-[#409CFF]'
                      : day.isToday
                        ? 'text-[#FA114F]'
                        : 'text-[#8E8E93]'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <div className="my-1">
                  <ActivityRingsSvg
                    movePct={day.movePct}
                    nutritionPct={day.nutritionPct}
                    mindPct={day.mindPct}
                    size={30}
                    strokeWidth={3.2}
                    showCenter={false}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    selected
                      ? 'text-[#007AFF] dark:text-[#409CFF]'
                      : day.isToday
                        ? 'text-[#1C1C1E] dark:text-white'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  {day.dayNumber}
                </span>
              </button>
            );
          })}
        </div>
        <ActiveDateBar />
      </section>

      {/* 2. HERO ACTIVITY RINGS CARD (Apple Fitness + Vitality + Personal Mastery Level) */}
      <section className="ios-card relative overflow-hidden rounded-[28px] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Concentric Apple Watch-style 3 Rings */}
          <div className="flex items-center gap-4 sm:gap-5">
            <ActivityRingsSvg
              movePct={rings.move.percent}
              nutritionPct={rings.nutrition.percent}
              mindPct={rings.mind.percent}
              size={144}
              strokeWidth={12.5}
              centerLabel={`${rings.vitalityScore}%`}
              centerSublabel={rings.isPerfectDay ? 'Perfect' : 'Azi'}
            />

            {/* Right beside rings: Exact 3-ring breakdown */}
            <div className="min-w-0 flex-1 space-y-2.5">
              {[rings.move, rings.nutrition, rings.mind].map((ring) => (
                <div key={ring.id} className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ring.colorStart }}
                      />
                      <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                        {ring.shortLabel}
                      </span>
                    </div>
                    <span
                      className="text-[13px] font-bold tabular-nums"
                      style={{ color: ring.colorStart }}
                    >
                      {ring.valueLabel}
                      {ring.closed && ' ✓'}
                    </span>
                  </div>
                  <div className="truncate pl-4 text-[10.5px] text-[#8E8E93]">
                    {ring.detailLabel}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Side / Bottom Pill Strip: Streak + Level 1-100 + Daily Status */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E5EA] pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0 dark:border-white/10">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E5] px-3 py-1.5 text-xs font-bold text-[#C86D00] tabular-nums dark:bg-[#FF9F0A]/15 dark:text-[#FFB340]">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{city.currentStreak} zile streak</span>
            </div>

            <button
              type="button"
              onClick={onOpenLevelModal}
              className="group inline-flex items-center gap-2 rounded-full bg-[#F2F2F7] px-3 py-1.5 text-left transition hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:hover:bg-[#3A3A3C]"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#007AFF] text-white">
                <Star className="h-3 w-3 fill-current" />
              </span>
              <span className="text-xs font-bold text-[#1C1C1E] tabular-nums dark:text-white">
                Lv {playerLevel.level}
              </span>
              <span className="text-[11px] font-semibold text-[#6E6E73] tabular-nums dark:text-[#98989D]">
                {playerLevel.progressPercent}%
              </span>
              {playerLevel.todayXp > 0 && (
                <span className="rounded-full bg-[#34C759]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#248A3D] tabular-nums dark:text-[#30D158]">
                  +{playerLevel.todayXp} XP
                </span>
              )}
              <ChevronRight className="h-3.5 w-3.5 text-[#8E8E93] transition group-hover:translate-x-0.5" />
            </button>

            <div className="text-[11px] font-medium text-[#8E8E93] tabular-nums">
              {rings.closedCount}/3 inele închise
              {rings.isDaySuccessful ? ' · Zi validată ✓' : ` · Min ${targetMinHabits} obiceiuri`}
            </div>
          </div>
        </div>

        {/* Celebratory Perfect Day Banner */}
        {rings.isPerfectDay && (
          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-[#30D158]/15 via-[#007AFF]/12 to-[#FA114F]/15 px-3.5 py-2.5 text-xs font-semibold text-[#1C1C1E] dark:text-white">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF9500]" />
              <strong>Zi Perfectă!</strong> Ai închis toate cele 3 inele zilnice.
            </span>
            <Trophy className="h-4 w-4 text-[#FF9500]" />
          </div>
        )}
      </section>

      {/* 3. READY CAPSULE OR "ON THIS DAY" APPLE JOURNAL FLASHBACK */}
      {(readyCapsules.length > 0 || topFlashback) && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {readyCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'capsules')}
              className="ios-card flex items-center gap-3 rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF2D55]/12 text-[#FF2D55]">
                <MailOpen className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#FF2D55]">
                  Capsulă gata de deschis
                </div>
                <div className="truncate text-sm font-bold text-[#1C1C1E] dark:text-white">
                  {readyCapsules[0].title}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#8E8E93]" />
            </button>
          )}
          {topFlashback && (
            <button
              type="button"
              onClick={() => onOpenTab('progress', 'timemachine')}
              className="ios-card flex items-center gap-3 rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#5856D6]/12 text-[#5856D6]">
                <CalendarHeart className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#5856D6] dark:text-[#9E9CFF]">
                  În ziua asta · {topFlashback.horizonLabel}
                </div>
                <div className="truncate text-sm font-bold text-[#1C1C1E] dark:text-white">
                  {topFlashback.memoryTitle ||
                    topFlashback.experienceTitle ||
                    topFlashback.bookTitle ||
                    topFlashback.date}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#8E8E93]" />
            </button>
          )}
        </div>
      )}

      {/* 4. SMART SPOTLIGHT COACH + 5-MINUTE ANTI-INERTIA TIMER */}
      {!isEditingPastDate && (
        <section className="ios-card rounded-[24px] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: liveCoach.accent }}
              >
                <Zap className="h-3.5 w-3.5" />
                {liveCoach.eyebrow}
              </div>
              <h2 className="mt-0.5 font-display text-[17px] font-bold text-[#1C1C1E] dark:text-white">
                {liveCoach.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
                {liveCoach.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={liveCoach.action}
              className="shrink-0 rounded-full bg-[#007AFF] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0066D6] active:scale-95"
            >
              {liveCoach.cta}
            </button>
          </div>

          {/* 5-Minute Anti-Inertia Rule */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F2F2F7] px-3 py-2 text-[11.5px] dark:bg-[#2C2C2E]">
            <span className="min-w-0 flex-1 text-[#3A3A3C] dark:text-[#D1D1D6]">
              <strong className="text-[#1C1C1E] dark:text-white">N-ai chef?</strong>{' '}
              {fiveMinDone
                ? 'Cele 5 minute au trecut! Continuă din inerție sau oprește-te fără vină.'
                : liveCoach.microTask}
            </span>
            {fiveMinLeft > 0 ? (
              <button
                type="button"
                onClick={() => setFiveMinLeft(0)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF9500] px-3 py-1 text-xs font-bold text-white tabular-nums"
              >
                <Timer className="h-3.5 w-3.5" />
                {Math.floor(fiveMinLeft / 60)}:{String(fiveMinLeft % 60).padStart(2, '0')} · Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFiveMinDone(false);
                  setFiveMinLeft(5 * 60);
                  playGentleChime('step');
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#007AFF] shadow-xs transition hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#3A3A3C] dark:text-[#409CFF]"
              >
                <Play className="h-3 w-3 fill-current" /> 5 min
              </button>
            )}
          </div>
        </section>
      )}

      {/* 5. QUICK-LOG BENTO ROW: WATER + WORKOUT SIDE BY SIDE */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Hydration Live Quick-Log Card */}
        <section className="ios-card flex flex-col justify-between rounded-[24px] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <button
                type="button"
                onClick={() => onOpenQuickTool('watermill')}
                className="flex items-center gap-1.5 text-xs font-bold text-[#007AFF] dark:text-[#64D2FF]"
              >
                <Droplets className="h-4 w-4" /> Hidratare
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              </button>
              <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                <span className="font-display text-2xl font-extrabold text-[#1C1C1E] dark:text-white">
                  {((activeLog.waterMl || 0) / 1000).toFixed(2)}
                </span>
                <span className="text-xs font-semibold text-[#8E8E93]">/ 2.00 L</span>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                (activeLog.waterMl || 0) >= 2000
                  ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                  : 'bg-[#32ADE6]/15 text-[#007AFF] dark:text-[#64D2FF]'
              }`}
            >
              {waterPct}%
            </span>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#32ADE6]/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#007AFF] to-[#32ADE6] transition-all duration-500"
              style={{ width: `${waterPct}%` }}
            />
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => addWater(250, activeDate)}
              className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-[#007AFF]/10 py-2 text-xs font-bold text-[#007AFF] transition hover:bg-[#007AFF]/18 active:scale-95 dark:bg-[#0A84FF]/20 dark:text-[#64D2FF]"
            >
              <Plus className="h-3.5 w-3.5" /> 250 ml
            </button>
            <button
              type="button"
              onClick={() => addWater(500, activeDate)}
              className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-[#007AFF] py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0066D6] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" /> 500 ml
            </button>
            <button
              type="button"
              onClick={() => addWater(-250, activeDate)}
              disabled={(activeLog.waterMl || 0) <= 0}
              aria-label="Scade 250 ml apă"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#F2F2F7] text-[#6E6E73] transition hover:bg-[#E5E5EA] active:scale-95 disabled:opacity-35 dark:bg-[#2C2C2E] dark:text-[#98989D]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Today's Workout & Back/Knee Quick Card */}
        <section className="ios-card flex flex-col justify-between rounded-[24px] p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#FA114F]">
                <Dumbbell className="h-4 w-4" /> Antrenament
              </div>
              <div className="mt-1 truncate font-display text-[17px] font-bold text-[#1C1C1E] dark:text-white">
                #{nextSession2027.sessionNumber} · {nextSession2027.shortTitle}
              </div>
              <div className="text-[11px] text-[#8E8E93] tabular-nums">
                Faza {nextSession2027.phase.phase} · ~{nextSession2027.estimatedMin} min · Genunchi{' '}
                {city.stats.tennisReadinessPercent}%
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenQuickTool('blacksmith')}
              className="shrink-0 rounded-full bg-[#FFECEF] px-2.5 py-1 text-[10.5px] font-bold text-[#D70040] transition hover:opacity-85 dark:bg-[#FA114F]/20 dark:text-[#FF6482]"
              title="Recorduri Personale (PR-uri)"
            >
              PR-uri
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenTab('fitness')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#FA114F] py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#E00F47] active:scale-95"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Deschide Sală
            </button>
            <button
              type="button"
              onClick={() => toggleHabit('back_routine', activeDate)}
              className={`flex items-center justify-center gap-1 rounded-2xl px-3 py-2 text-xs font-bold transition active:scale-95 ${
                activeLog.habits.back_routine
                  ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                  : 'bg-[#F2F2F7] text-[#3A3A3C] hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:text-[#D1D1D6]'
              }`}
            >
              <Check className="h-3.5 w-3.5" /> Spate 10m
            </button>
          </div>
        </section>
      </div>

      {/* 6. TODAY'S MEALS 1-TAP CHECKLIST + LIVE 6-MACRO SUMMARY */}
      <section className="ios-card rounded-[24px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#248A3D] dark:text-[#30D158]">
              <Utensils className="h-4 w-4" /> Mesele Zilei · Săpt. {dayNutritionPlan.weekNum}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-[#6E6E73] tabular-nums dark:text-[#98989D]">
              <span>
                <strong className="text-[#1C1C1E] dark:text-white">{eatenMacros.kcal}</strong> /{' '}
                {dayNutritionPlan.totalMacros1Pers.kcal} kcal
              </span>
              <span>
                <strong className="text-[#248A3D] dark:text-[#30D158]">{eatenMacros.proteina}g</strong> P
              </span>
              <span>{eatenMacros.carbohidrati}g C</span>
              <span>
                {eatenMacros.grasimiTotale}g G ({eatenMacros.grasimiSaturate}g sat)
              </span>
              <span>{eatenMacros.fibre}g fibre</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTab('nutrition')}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F2F2F7] px-3 py-1.5 text-[11.5px] font-bold text-[#007AFF] transition hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:text-[#409CFF]"
          >
            Meniu & Listă <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-3 divide-y divide-[#E5E5EA] overflow-hidden rounded-2xl bg-[#F8F8FA] dark:divide-white/10 dark:bg-[#2C2C2E]">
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
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-black/[0.025] active:bg-black/[0.04] dark:hover:bg-white/[0.04]"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    done
                      ? 'border-[#34C759] bg-[#34C759] text-white'
                      : 'border-[#C7C7CC] bg-white dark:border-[#636366] dark:bg-transparent'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-wide text-[#8E8E93]">
                      {slot.slotLabel}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#8E8E93] tabular-nums">
                      · {slot.meal.macroPer1Persoana.kcal} kcal · {slot.meal.macroPer1Persoana.proteina}g P
                    </span>
                  </div>
                  <div
                    className={`truncate text-[13px] font-semibold ${
                      done
                        ? 'text-[#8E8E93] line-through'
                        : 'text-[#1C1C1E] dark:text-white'
                    }`}
                  >
                    {slot.meal.titlu}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7. DAILY HABITS CHECKLIST (iOS Reminders Inset Grouped List + Plan A / Plan B Segmented Control) */}
      <section className="ios-card rounded-[24px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="font-display text-[17px] font-bold text-[#1C1C1E] dark:text-white">
              Obiceiuri Zilnice
            </h2>
            <p className="text-xs text-[#8E8E93] tabular-nums">
              {rings.habitsDone} din {rings.habitsTotal} bifate ·{' '}
              {rings.isDaySuccessful
                ? 'Ținta zilei atinsă ✓'
                : `Minim ${targetMinHabits} pentru continuitate`}
            </p>
          </div>

          {/* Native iOS Segmented Control: Plan A vs Plan B */}
          <div className="ios-segmented inline-flex rounded-xl p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPlanMode('A', activeDate)}
              className={`rounded-[10px] px-3 py-1 transition ${
                activeLog.planMode === 'A'
                  ? 'bg-white text-[#1C1C1E] shadow-xs dark:bg-[#3A3A3C] dark:text-white'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Plan A (Normal)
            </button>
            <button
              type="button"
              onClick={() => setPlanMode('B', activeDate)}
              className={`rounded-[10px] px-3 py-1 transition ${
                activeLog.planMode === 'B'
                  ? 'bg-white text-[#FF9500] shadow-xs dark:bg-[#3A3A3C] dark:text-[#FFB340]'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Plan B (Zi grea)
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {(['dimineata', 'zi', 'seara'] as const).map((period) => {
            const items = DAILY_HABITS.filter((h) => h.segment === period);
            const meta = PERIOD_LABELS[period];
            return (
              <div key={period}>
                <div className="mb-1.5 flex items-center gap-1.5 px-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.dot }}
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E73] dark:text-[#98989D]">
                    {meta.title}
                  </span>
                </div>
                <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-2xl bg-[#F8F8FA] dark:divide-white/10 dark:bg-[#2C2C2E]">
                  {items.map((h) => {
                    const checked = Boolean(activeLog.habits[h.id]);
                    const isPlanB = activeLog.planMode === 'B';
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => toggleHabit(h.id, activeDate)}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-black/[0.025] active:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                            checked
                              ? 'border-[#007AFF] bg-[#007AFF] text-white'
                              : isPlanB
                                ? 'border-[#FF9500] bg-white dark:bg-transparent'
                                : 'border-[#C7C7CC] bg-white dark:border-[#636366] dark:bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[13.5px] font-semibold ${
                                checked
                                  ? 'text-[#8E8E93] line-through'
                                  : 'text-[#1C1C1E] dark:text-white'
                              }`}
                            >
                              {h.shortTitle}
                            </span>
                            {isPlanB && (
                              <span className="rounded-full bg-[#FF9500]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[#C86D00] dark:text-[#FFB340]">
                                Plan B
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-[#8E8E93]">
                            {isPlanB ? h.planB : h.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible 2027 Preparation Checklist */}
        <div className="mt-4 border-t border-[#E5E5EA] pt-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => setShowPrepChecklist((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold text-[#6E6E73] dark:text-[#98989D]"
          >
            <span className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#007AFF]" />
              Lista de Pregătire 2027 ({prepDoneCount}/{PREP_CHECKLIST_ITEMS.length})
            </span>
            {showPrepChecklist ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showPrepChecklist && (
            <div className="mt-2.5 divide-y divide-[#E5E5EA] overflow-hidden rounded-2xl bg-[#F8F8FA] dark:divide-white/10 dark:bg-[#2C2C2E]">
              {PREP_CHECKLIST_ITEMS.map((item) => {
                const done = Boolean(state.profile.prepChecklist[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePrepChecklist(item.id)}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        done
                          ? 'border-[#34C759] bg-[#34C759] text-white'
                          : 'border-[#C7C7CC] bg-white dark:border-[#636366] dark:bg-transparent'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`flex-1 font-medium ${
                        done ? 'text-[#8E8E93] line-through' : 'text-[#1C1C1E] dark:text-white'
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

      {/* 8. 15-SECOND DAILY TELEMETRY CHECK-IN (Mood, Stress, Back Pain, Knee, Digestion, Steps, Notes) */}
      <div className="ios-module-scope">
        <DailyTelemetryCard selectedDate={activeDate} log={activeLog} />
      </div>

      {/* 9. APPLE HEALTH BENTO WIDGETS — ALL LIFE PILLARS AT A GLANCE */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-[15px] font-bold text-[#1C1C1E] dark:text-white">
            Pilonii Vieții
          </h3>
          <button
            type="button"
            onClick={() => onOpenTab('progress', 'stats')}
            className="text-xs font-semibold text-[#007AFF] dark:text-[#409CFF]"
          >
            Vezi toate statisticile →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* Sleep Widget */}
          <button
            type="button"
            onClick={() => onOpenTab('life', 'sleep')}
            className="ios-card flex flex-col justify-between rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#5856D6]/12 text-[#5856D6]">
                <Moon className="h-4 w-4" />
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </div>
            <div className="mt-3">
              <div className="text-[11px] font-semibold text-[#8E8E93]">Somn & Energie</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-[#1C1C1E] tabular-nums dark:text-white">
                {activeLog.sleepHours ? `${activeLog.sleepHours}h` : city.stats.avgSleepHours > 0 ? `${city.stats.avgSleepHours}h` : '8h țintă'}
              </div>
              <div className="text-[10.5px] text-[#8E8E93]">
                Trezire {state.profile.targetWakeTime || '06:30'}
              </div>
            </div>
          </button>

          {/* Reading Widget */}
          <button
            type="button"
            onClick={() => onOpenTab('life', 'library')}
            className="ios-card flex flex-col justify-between rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#00C7BE]/15 text-[#009992] dark:text-[#63E6E2]">
                <BookOpen className="h-4 w-4" />
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </div>
            <div className="mt-3">
              <div className="text-[11px] font-semibold text-[#8E8E93]">Lectură</div>
              <div className="mt-0.5 truncate font-display text-sm font-bold text-[#1C1C1E] dark:text-white">
                {activeBook ? activeBook.title : 'Adaugă carte'}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#00C7BE]/15">
                  <div className="h-full rounded-full bg-[#00C7BE]" style={{ width: `${bookPct}%` }} />
                </div>
                <span className="text-[10px] font-bold text-[#8E8E93] tabular-nums">{bookPct}%</span>
              </div>
            </div>
          </button>

          {/* Career & House Savings Widget */}
          <button
            type="button"
            onClick={() => onOpenTab('life', 'career')}
            className="ios-card flex flex-col justify-between rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF9500]/15 text-[#FF9500]">
                <Briefcase className="h-4 w-4" />
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </div>
            <div className="mt-3">
              <div className="text-[11px] font-semibold text-[#8E8E93]">Focus & Fond Casă</div>
              <div className="mt-0.5 font-display text-base font-extrabold text-[#1C1C1E] tabular-nums dark:text-white">
                {city.stats.houseSavingsRon.toLocaleString('ro-RO')} RON
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#FF9500]/15">
                  <div className="h-full rounded-full bg-[#FF9500]" style={{ width: `${housePct}%` }} />
                </div>
                <span className="text-[10px] font-bold text-[#8E8E93] tabular-nums">{housePct}%</span>
              </div>
            </div>
          </button>

          {/* Body & LDL Biomarkers Widget */}
          <button
            type="button"
            onClick={() => onOpenTab('progress', 'measurements')}
            className="ios-card flex flex-col justify-between rounded-[22px] p-3.5 text-left transition hover:scale-[1.01] active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]">
                <Scale className="h-4 w-4" />
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" />
            </div>
            <div className="mt-3">
              <div className="text-[11px] font-semibold text-[#8E8E93]">Corp & LDL</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-[#1C1C1E] tabular-nums dark:text-white">
                {city.stats.latestWeightKg} kg
              </div>
              <div className="text-[10.5px] text-[#8E8E93] tabular-nums">
                Țintă: {state.profile.targetWeightKg} kg
              </div>
            </div>
          </button>
        </div>

        {/* Quick Tools Row (Unlocked Day-1 Apple Utility Pills: PR-uri, Atelier Foto, Heatmap Apă, Tenis, Campanii) */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onOpenQuickTool('blacksmith')}
            className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] transition hover:bg-black/[0.03] active:scale-95 dark:text-white"
          >
            <Award className="h-3.5 w-3.5 text-[#FA114F]" /> Recorduri (PR)
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickTool('watermill')}
            className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] transition hover:bg-black/[0.03] active:scale-95 dark:text-white"
          >
            <Droplets className="h-3.5 w-3.5 text-[#32ADE6]" /> Heatmap Apă 28z
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickTool('photo_studio')}
            className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] transition hover:bg-black/[0.03] active:scale-95 dark:text-white"
          >
            <Camera className="h-3.5 w-3.5 text-[#FF9500]" /> Pachete & Portofoliu Foto
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickTool('tennis_court')}
            className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] transition hover:bg-black/[0.03] active:scale-95 dark:text-white"
          >
            <Activity className="h-3.5 w-3.5 text-[#34C759]" /> Jurnal Tenis
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('life', 'campaigns')}
            className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] transition hover:bg-black/[0.03] active:scale-95 dark:text-white"
          >
            <Target className="h-3.5 w-3.5 text-[#5856D6]" /> Provocare 30 Zile & Campanii
          </button>
        </div>
      </section>
    </div>
  );
};
