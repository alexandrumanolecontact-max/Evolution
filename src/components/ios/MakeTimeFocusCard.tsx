import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarRange,
  Check,
  ChevronDown,
  Compass,
  Edit3,
  Flame,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  Sparkles,
  Sun,
  Target,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  computeMakeTimeAnalytics,
  formatWeekRangeRo,
  getMakeTimeReasonMeta,
  getWeeklyPlanForDate,
  getWeekStartISO,
  isMondayISO,
  isSundayISO,
  MAKE_TIME_REASONS,
} from '../../engine/makeTimeEngine';
import { addDaysISO } from '../../engine/cityEngine';
import { playGentleChime } from '../../lib/chime';
import { usePersistentFocusTimer } from '../../lib/usePersistentFocusTimer';
import type { DailyLog, MakeTimeReason } from '../../types/cronica';
import { SmoothCollapse } from './SmoothCollapse';

interface MakeTimeFocusCardProps {
  activeDate: string;
  activeLog: DailyLog;
  isFuture?: boolean;
  variant?: 'dashboard' | 'focus';
  onOpenFocusTab?: () => void;
}

const REASON_ICON: Record<MakeTimeReason, React.ComponentType<{ className?: string }>> = {
  urgency: Zap,
  satisfaction: Sparkles,
  joy: Sun,
};

export const MakeTimeFocusCard: React.FC<MakeTimeFocusCardProps> = ({
  activeDate,
  activeLog,
  isFuture = false,
  variant = 'dashboard',
  onOpenFocusTab,
}) => {
  const {
    state,
    todayISO,
    setDailyHighlight,
    toggleDailyHighlightDone,
    updateDailyHighlightReflection,
    clearDailyHighlight,
    addWeeklyObjective,
    toggleWeeklyObjective,
    deleteWeeklyObjective,
    setWeeklyPlanMeta,
    addDeepWorkSession,
  } = useCronica();

  const highlight = activeLog.highlight;
  const isMonday = isMondayISO(activeDate);
  const isSunday = isSundayISO(activeDate);
  // On Sunday evening, let user switch 1-tap to plan upcoming Monday's weekly objectives!
  const [planningNextWeek, setPlanningNextWeek] = useState(false);

  const effectiveWeekAnchor =
    isSunday && planningNextWeek ? addDaysISO(activeDate, 1) : activeDate;

  const weekInfo = useMemo(
    () => getWeeklyPlanForDate(state, effectiveWeekAnchor),
    [state, effectiveWeekAnchor]
  );
  const currentWeekStart = useMemo(() => getWeekStartISO(todayISO), [todayISO]);
  const nextWeekStart = useMemo(() => addDaysISO(currentWeekStart, 7), [currentWeekStart]);
  // Allow editing current week AND next week (so Sunday evening planning works cleanly!)
  const isFutureWeek = weekInfo.weekStartISO > nextWeekStart;

  const analytics = useMemo(
    () => computeMakeTimeAnalytics(state, todayISO),
    [state, todayISO]
  );

  const objectives = weekInfo.plan?.objectives || [];
  const doneObjCount = objectives.filter((o) => o.done).length;
  const uncheckedObjectives = objectives.filter((o) => !o.done);
  const weeklyPct =
    objectives.length > 0 ? Math.round((doneObjCount / objectives.length) * 100) : 0;

  const linkedWeeklyObj = highlight?.linkedWeeklyGoalId
    ? objectives.find((o) => o.id === highlight.linkedWeeklyGoalId) || null
    : null;

  // Daily Highlight composer / edit state
  const [editingHighlight, setEditingHighlight] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [reasonInput, setReasonInput] = useState<MakeTimeReason>('satisfaction');
  const [plannedMinInput, setPlannedMinInput] = useState<number>(60);
  const [linkedGoalInput, setLinkedGoalInput] = useState<string | undefined>(undefined);

  // Evening reflection state
  const [showReflect, setShowReflect] = useState(false);
  const [reflectDraft, setReflectDraft] = useState('');

  // Shared persistent wall-clock Laser Focus timer (survives tab switches & syncs with 3h Work!)
  const sharedTimer = usePersistentFocusTimer();
  const laserActive = sharedTimer.isActive && sharedTimer.mode === 'laser';
  const laserRunning = laserActive && sharedTimer.running;
  const laserTotalSec = laserActive ? sharedTimer.totalSec : (highlight?.plannedMin || 60) * 60;
  const laserSecLeft = laserActive ? sharedTimer.secondsLeft : 0;

  // Weekly Compass (Monday Ritual) state
  const [weeklyOpen, setWeeklyOpen] = useState<boolean>(isMonday || variant === 'focus');
  const [newObjectiveText, setNewObjectiveText] = useState('');
  const [editingTheme, setEditingTheme] = useState(false);
  const [themeDraft, setThemeDraft] = useState('');
  const [showWeeklyReview, setShowWeeklyReview] = useState(false);
  const [weeklyReviewDraft, setWeeklyReviewDraft] = useState('');
  const [historyTab, setHistoryTab] = useState<'highlights' | 'weeks'>('highlights');

  useEffect(() => {
    setEditingHighlight(false);
    setTitleInput(highlight?.title || '');
    setReasonInput(highlight?.reason || 'satisfaction');
    setPlannedMinInput(highlight?.plannedMin || 60);
    setLinkedGoalInput(highlight?.linkedWeeklyGoalId);
    setReflectDraft(highlight?.reflection || '');
    setShowReflect(false);
  }, [activeDate, highlight?.title, highlight?.reason, highlight?.plannedMin, highlight?.linkedWeeklyGoalId, highlight?.reflection]);

  useEffect(() => {
    setPlanningNextWeek(false);
  }, [activeDate]);

  useEffect(() => {
    // Auto-open Monday weekly planning ritual so Mondays naturally start with weekly objectives!
    setWeeklyOpen(isMonday || variant === 'focus');
    setEditingTheme(false);
    setThemeDraft(weekInfo.plan?.theme || '');
    setWeeklyReviewDraft(weekInfo.plan?.weeklyReview || '');
    setShowWeeklyReview(false);
  }, [activeDate, isMonday, variant, weekInfo.weekStartISO, weekInfo.plan?.theme, weekInfo.plan?.weeklyReview]);

  const handleSaveHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFuture || !titleInput.trim()) return;
    setDailyHighlight(
      {
        title: titleInput.trim(),
        reason: reasonInput,
        plannedMin: plannedMinInput,
        linkedWeeklyGoalId: linkedGoalInput,
      },
      activeDate
    );
    setEditingHighlight(false);
  };

  const handlePromoteWeeklyToHighlight = (objId: string, objTitle: string) => {
    if (isFuture) return;
    setDailyHighlight(
      {
        title: objTitle,
        reason: 'satisfaction',
        plannedMin: 60,
        linkedWeeklyGoalId: objId,
      },
      activeDate
    );
    setEditingHighlight(false);
  };

  const handleStartOrToggleLaser = () => {
    if (isFuture || !highlight) return;
    if (!laserActive || laserSecLeft <= 0) {
      sharedTimer.start(highlight.plannedMin || 60, 'laser', highlight.title);
      return;
    }
    sharedTimer.togglePause();
  };

  const handleLogLaserToWork = () => {
    if (isFuture || !highlight) return;
    const elapsedSec = laserActive ? sharedTimer.elapsedSec : 0;
    const loggedMin =
      elapsedSec >= 300
        ? Math.round(elapsedSec / 60)
        : highlight.plannedMin || 60;
    addDeepWorkSession({
      date: activeDate,
      category: 'altele',
      durationMin: loggedMin,
      goal: `★ Highlight: ${highlight.title}`,
      completed: true,
    });
    sharedTimer.reset();
    playGentleChime('complete');
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFuture) return;
    updateDailyHighlightReflection(reflectDraft, activeDate);
    playGentleChime('step');
    setShowReflect(false);
  };

  const handleAddWeeklyObj = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFutureWeek || !newObjectiveText.trim()) return;
    addWeeklyObjective(newObjectiveText, weekInfo.weekStartISO);
    setNewObjectiveText('');
  };

  const handleSaveTheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFutureWeek) return;
    setWeeklyPlanMeta(weekInfo.weekStartISO, { theme: themeDraft });
    setEditingTheme(false);
  };

  const handleSaveWeeklyReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFutureWeek) return;
    setWeeklyPlanMeta(weekInfo.weekStartISO, { weeklyReview: weeklyReviewDraft });
    setShowWeeklyReview(false);
    playGentleChime('step');
  };

  const selectedReasonMeta = getMakeTimeReasonMeta(reasonInput);
  const activeReasonMeta = highlight ? getMakeTimeReasonMeta(highlight.reason) : null;
  const ActiveReasonIcon = highlight ? REASON_ICON[highlight.reason] : Sparkles;

  const laserProgressPct =
    laserTotalSec > 0 && laserSecLeft > 0
      ? Math.min(100, Math.round(((laserTotalSec - laserSecLeft) / laserTotalSec) * 100))
      : 0;

  return (
    <section className="space-y-2">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#7D8984] dark:text-[#9CB8B1]">
            Make Time · Obiectivul Zilei
          </h2>
          {!isFuture && analytics.highlightStreak > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E09132]/16 px-2 py-0.5 text-[10px] font-bold text-[#A86515] tabular-nums dark:bg-[#F7B259]/20 dark:text-[#FFC878]">
              <Flame className="h-2.5 w-2.5 text-[#E06D53]" />
              {analytics.highlightStreak}z
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {highlight?.done && !isFuture ? (
            <span className="rounded-full bg-[#38A169]/18 px-2.5 py-0.5 text-[10.5px] font-bold text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]">
              Highlight complet ✓
            </span>
          ) : isMonday ? (
            <span className="rounded-full bg-[#E09132]/16 px-2.5 py-0.5 text-[10.5px] font-bold text-[#A86515] dark:bg-[#F7B259]/22 dark:text-[#FFC878]">
              Luni · Plan săptămânal
            </span>
          ) : variant === 'dashboard' && onOpenFocusTab ? (
            <button
              type="button"
              onClick={onOpenFocusTab}
              className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#C2781F] transition hover:opacity-80 dark:text-[#F7B259]"
            >
              <span>Focus</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Make Time Luminous Card */}
      <div className="ios-card relative overflow-hidden rounded-[26px] border-[#E09132]/25 bg-gradient-to-br from-[#FBF5E8]/94 via-[#F8F3EC]/92 to-[#EEF7F3]/92 dark:border-[#F7B259]/26 dark:from-[#2B2219]/92 dark:via-[#182532]/90 dark:to-[#132B2C]/90">
        {/* Top Make Time Spotlight Ribbon */}
        <div className="h-1 w-full bg-gradient-to-r from-[#F5B45B] via-[#E06D53] to-[#52D1AA]" />

        {/* Subtle Ambient Spotlight Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#F5B45B]/16 blur-3xl dark:bg-[#F7B259]/18"
        />

        {/* ================================================================
            PART 1: THE SINGLE DAILY HIGHLIGHT
           ================================================================ */}
        <div className="relative p-4">
          {isFuture ? (
            /* Read-only future preview */
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2F95B8]/20 to-[#7269C4]/22 text-[#1D6E8A] dark:text-[#7FD3EE]">
                <Target className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-bold text-[#18221F] dark:text-white">
                  {highlight
                    ? highlight.title
                    : isMonday
                      ? 'Luni — Alege Highlight-ul Zilei & Obiectivele Săptămânii'
                      : '1 singur Highlight al zilei (Make Time)'}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5E706A] dark:text-[#A2BAB4]">
                  {isMonday
                    ? `În dimineața zilei de Luni (${weekInfo.rangeLabel}) îți notezi 3–5 obiective săptămânale și alegi singurul obiectiv prioritar pe care îl termini în acea zi.`
                    : 'În fiecare dimineață alegi un singur obiectiv de 60–90 min (Urgență, Satisfacție sau Bucurie) pe care îl protejezi și îl duci la capăt.'}
                </p>
              </div>
            </div>
          ) : !highlight || editingHighlight ? (
            /* Quick Inline Highlight Composer */
            <form onSubmit={handleSaveHighlight} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E09132] to-[#E06D53] text-white shadow-[0_4px_12px_rgba(224,145,50,0.34)]">
                    <Target className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-bold text-[#18221F] dark:text-white">
                      {editingHighlight
                        ? 'Editează Highlight-ul zilei'
                        : 'Care e singurul lucru pe care vrei să-l termini azi?'}
                    </div>
                    <div className="text-[11px] text-[#6A7D78] dark:text-[#9CB8B1]">
                      Un singur obiectiv clar · 60–90 min de focus real
                    </div>
                  </div>
                </div>
                {editingHighlight && (
                  <button
                    type="button"
                    onClick={() => setEditingHighlight(false)}
                    aria-label="Anulează editarea"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.05] text-[#5E706A] dark:bg-white/10 dark:text-[#A2BAB4]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <input
                type="text"
                value={titleInput}
                onChange={(e) => {
                  setTitleInput(e.target.value);
                  if (linkedGoalInput) setLinkedGoalInput(undefined);
                }}
                placeholder="Ex: Termină capitolul proiectului / Editează galeria foto / Trimite 5 mesaje..."
                maxLength={140}
                className="w-full rounded-2xl border border-[#D8CEBA] bg-[#FAF7F0] px-3.5 py-2.5 text-[13px] font-medium text-[#18221F] placeholder:text-[#869690] outline-none transition focus:border-[#E09132] focus:ring-2 focus:ring-[#E09132]/20 dark:border-[#F7B259]/25 dark:bg-[#11212B]/92 dark:text-white dark:placeholder:text-[#74918B]"
              />

              {/* 3 Make Time Selection Lenses: Urgență / Satisfacție / Bucurie */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {MAKE_TIME_REASONS.map((r) => {
                    const Icon = REASON_ICON[r.id];
                    const active = reasonInput === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReasonInput(r.id)}
                        className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
                          active
                            ? r.activePillClass
                            : 'bg-black/[0.045] text-[#56635E] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:text-[#A4C0B9] dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span>{r.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="px-0.5 text-[10.5px] text-[#6A7D78] dark:text-[#90ACA5]">
                  {selectedReasonMeta.description}
                </div>
              </div>

              {/* Duration pills + Submit CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-0.5 text-[11px] font-bold dark:bg-white/[0.08]">
                  {[45, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPlannedMinInput(m)}
                      className={`rounded-full px-2.5 py-1 tabular-nums transition ${
                        plannedMinInput === m
                          ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#23434E] dark:text-white'
                          : 'text-[#6A7D78] dark:text-[#9CB8B1]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={!titleInput.trim()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#D88725] via-[#E06D53] to-[#2E856E] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(224,145,50,0.45)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-40 sm:flex-initial"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {editingHighlight ? 'Salvează modificarea' : 'Setează Highlight-ul zilei'}
                </button>
              </div>

              {/* 1-Tap Promote from Weekly Objectives! */}
              {!editingHighlight && uncheckedObjectives.length > 0 && (
                <div className="space-y-1.5 border-t border-black/[0.06] pt-2.5 dark:border-white/10">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7D8984] dark:text-[#9CB8B1]">
                    Sau alege direct din obiectivele săptămânii:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {uncheckedObjectives.slice(0, 4).map((obj) => (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => handlePromoteWeeklyToHighlight(obj.id, obj.title)}
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#E09132]/28 bg-[#FAF3E4] px-2.5 py-1 text-[11px] font-semibold text-[#8A5313] transition hover:bg-[#F5E7CB] active:scale-95 dark:border-[#F7B259]/28 dark:bg-[#2E2418]/90 dark:text-[#FFC878] dark:hover:bg-[#3A2D1E]"
                      >
                        <Target className="h-3 w-3 shrink-0 opacity-80" />
                        <span className="truncate">{obj.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          ) : (
            /* Active Daily Highlight Spotlight */
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleDailyHighlightDone(activeDate)}
                  aria-label={
                    highlight.done
                      ? 'Anulează finalizarea Highlight-ului'
                      : 'Marchează Highlight-ul zilei ca finalizat'
                  }
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
                    highlight.done
                      ? 'animate-check-pop border-[#38A169] bg-gradient-to-br from-[#2E9E6E] to-[#5EE09A] text-white shadow-[0_6px_16px_rgba(56,161,105,0.42)]'
                      : 'border-[#E09132]/70 bg-[#E09132]/10 text-transparent hover:border-[#38A169] hover:bg-[#38A169]/12 dark:border-[#F7B259]/70 dark:bg-[#F7B259]/12'
                  }`}
                >
                  {highlight.done && <Check className="h-4 w-4 stroke-[3]" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeReasonMeta && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${activeReasonMeta.badgeClass}`}
                      >
                        <ActiveReasonIcon className="h-2.5 w-2.5" />
                        {activeReasonMeta.label}
                      </span>
                    )}
                    <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] font-bold text-[#5E706A] tabular-nums dark:bg-white/10 dark:text-[#A4C0B9]">
                      Bloc {highlight.plannedMin || 60}m
                    </span>
                    {linkedWeeklyObj && (
                      <span className="inline-flex max-w-[180px] items-center gap-1 truncate rounded-full bg-[#7269C4]/14 px-2 py-0.5 text-[10px] font-semibold text-[#5249A2] dark:bg-[#A59BF5]/20 dark:text-[#CBC5FA]">
                        <Compass className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">Din planul săptămânii</span>
                      </span>
                    )}
                  </div>

                  <div
                    className={`mt-1.5 font-display text-[16px] font-extrabold leading-snug tracking-tight transition ${
                      highlight.done
                        ? 'text-[#6A7D78] line-through dark:text-[#88A59E]'
                        : 'text-[#172522] dark:text-white'
                    }`}
                  >
                    {highlight.title}
                  </div>

                  {highlight.reflection && !showReflect && (
                    <p className="mt-1 text-[11.5px] italic text-[#5E706A] dark:text-[#A4C0B9]">
                      „{highlight.reflection}”
                    </p>
                  )}
                </div>

                {/* Quick Edit / Clear Icons */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTitleInput(highlight.title);
                      setReasonInput(highlight.reason);
                      setPlannedMinInput(highlight.plannedMin || 60);
                      setLinkedGoalInput(highlight.linkedWeeklyGoalId);
                      setEditingHighlight(true);
                    }}
                    aria-label="Editează Highlight"
                    title="Editează Highlight"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-black/[0.06] hover:text-[#18221F] dark:text-[#90ACA5] dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => clearDailyHighlight(activeDate)}
                    aria-label="Șterge Highlight"
                    title="Șterge Highlight"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-[#FAECE9] hover:text-[#D4524C] dark:text-[#90ACA5] dark:hover:bg-[#D4524C]/20 dark:hover:text-[#FF9E86]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Active Laser Focus Timer Bar OR Action Strip */}
              {laserSecLeft > 0 ? (
                <div className="space-y-2 rounded-2xl border border-[#E09132]/28 bg-[#FAF2E1]/90 p-3 dark:border-[#F7B259]/28 dark:bg-[#10222C]/92">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#E06D53]" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#A86515] dark:text-[#FFC878]">
                        Mod Laser Activ
                      </span>
                    </div>
                    <span className="font-display text-lg font-extrabold text-[#18221F] tabular-nums dark:text-white">
                      {String(Math.floor(laserSecLeft / 60)).padStart(2, '0')}:
                      {String(laserSecLeft % 60).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/12">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E09132] via-[#E06D53] to-[#52D1AA] transition-all duration-700"
                      style={{ width: `${Math.max(4, laserProgressPct)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={handleStartOrToggleLaser}
                      className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-3 py-1.5 text-[11.5px] font-bold text-[#18221F] transition active:scale-95 dark:bg-white/12 dark:text-white"
                    >
                      {laserRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      {laserRunning ? 'Pauză' : 'Continuă'}
                    </button>
                    <button
                      type="button"
                      onClick={handleLogLaserToWork}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-3 py-1.5 text-[11.5px] font-bold text-white shadow-xs transition active:scale-95"
                    >
                      <Check className="h-3 w-3 stroke-[2.5]" />
                      Salvează în Lucru
                    </button>
                    <button
                      type="button"
                      onClick={() => sharedTimer.reset()}
                      className="rounded-full px-2 py-1 text-[11px] font-semibold text-[#7D8984] hover:text-[#18221F] dark:hover:text-white"
                    >
                      Anulează
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pl-11">
                  {!highlight.done && (
                    <button
                      type="button"
                      onClick={handleStartOrToggleLaser}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D88725] to-[#E06D53] px-3.5 py-1.5 text-[11.5px] font-bold text-white shadow-[0_4px_12px_rgba(224,109,83,0.3)] transition hover:brightness-105 active:scale-95"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Start Laser ({highlight.plannedMin || 60}m)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleDailyHighlightDone(activeDate)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
                      highlight.done
                        ? 'bg-[#38A169]/18 text-[#227248] dark:bg-[#5EE09A]/20 dark:text-[#86F0B3]'
                        : 'bg-[#2E856E]/14 text-[#1E6C57] hover:bg-[#2E856E]/22 dark:bg-[#52D1AA]/18 dark:text-[#86ECD0]'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[2.5]" />
                    {highlight.done ? 'Finalizat' : 'Marchează terminat'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowReflect((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] px-2.5 py-1.5 text-[11px] font-semibold text-[#5E706A] transition hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-[#A4C0B9] dark:hover:bg-white/[0.14]"
                  >
                    <MessageSquareText className="h-3 w-3" />
                    {highlight.reflection ? 'Editează reflecția' : 'Reflecție'}
                  </button>
                </div>
              )}

              {/* Smart 1-Tap Prompt to also check off linked Weekly Objective */}
              {highlight.done && linkedWeeklyObj && !linkedWeeklyObj.done && !isFutureWeek && (
                <div className="animate-ios-pop flex items-center justify-between gap-2 rounded-2xl border border-[#5EE09A]/30 bg-[#38A169]/12 px-3 py-2 text-[11.5px] text-[#1E6C48] dark:bg-[#5EE09A]/14 dark:text-[#96F3BE]">
                  <span className="truncate font-semibold">
                    Bifezi gata și obiectivul săptămânal „{linkedWeeklyObj.title}”?
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleWeeklyObjective(weekInfo.weekStartISO, linkedWeeklyObj.id)}
                    className="shrink-0 rounded-full bg-[#2E856E] px-2.5 py-1 text-[10.5px] font-bold text-white transition active:scale-95"
                  >
                    Bifează ✓
                  </button>
                </div>
              )}

              {/* Optional Make Time Evening Reflection ("Reflect") */}
              <SmoothCollapse open={showReflect}>
                <form
                  onSubmit={handleSaveReflection}
                  className="mt-1 space-y-2 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/90 p-3 dark:border-white/10 dark:bg-[#11212B]/90"
                >
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#7D8984] dark:text-[#9CB8B1]">
                    Reflecție Make Time (opțional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={reflectDraft}
                      onChange={(e) => setReflectDraft(e.target.value)}
                      placeholder="Ce te-a ajutat să rămâi focusat? Ce ajustezi mâine?"
                      className="min-w-0 flex-1 rounded-xl border border-black/[0.08] bg-white/80 px-3 py-1.5 text-xs text-[#18221F] outline-none focus:border-[#2E856E] dark:border-white/12 dark:bg-[#172C36] dark:text-white"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-full bg-[#2E856E] px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-95"
                    >
                      Salvează
                    </button>
                  </div>
                </form>
              </SmoothCollapse>
            </div>
          )}
        </div>

        {/* ================================================================
            PART 2: WEEKLY OBJECTIVES (MONDAY PLANNING RITUAL & COMPASS)
           ================================================================ */}
        <div className="border-t border-black/[0.06] bg-black/[0.018] dark:border-white/10 dark:bg-[#0D1A23]/45">
          <button
            type="button"
            onClick={() => setWeeklyOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                  isMonday && objectives.length === 0
                    ? 'bg-gradient-to-br from-[#E09132] to-[#E06D53] text-white shadow-xs'
                    : 'bg-[#7269C4]/15 text-[#5249A2] dark:bg-[#A59BF5]/20 dark:text-[#CBC5FA]'
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-[#18221F] dark:text-white">
                    {isMonday
                      ? 'Ritual de Luni · Obiectivele Săptămânii'
                      : 'Obiectivele Săptămânii'}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold text-[#7D8984] tabular-nums dark:text-[#9CB8B1]">
                    {weekInfo.rangeLabel}
                  </span>
                </div>
                <div className="truncate text-[11px] text-[#6A7D78] dark:text-[#90ACA5]">
                  {objectives.length > 0
                    ? `${doneObjCount}/${objectives.length} bifate${weekInfo.plan?.theme ? ` · „${weekInfo.plan.theme}”` : ''}`
                    : isMonday
                      ? 'Început de săptămână — scrie 3–5 obiective clare pe care vrei să le atingi'
                      : 'Niciun obiectiv săptămânal adăugat încă · apasă ca să adaugi'}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {objectives.length > 0 && (
                <span className="rounded-full bg-[#7269C4]/14 px-2 py-0.5 text-[10.5px] font-bold text-[#5249A2] tabular-nums dark:bg-[#A59BF5]/20 dark:text-[#CBC5FA]">
                  {doneObjCount}/{objectives.length}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-[#7D8984] transition-transform duration-300 ${
                  weeklyOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {/* Subtle Weekly Progress Bar when collapsed */}
          {!weeklyOpen && objectives.length > 0 && (
            <div className="px-4 pb-2.5">
              <div className="h-1 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7269C4] via-[#59CCF0] to-[#5EE09A] transition-all duration-500"
                  style={{ width: `${weeklyPct}%` }}
                />
              </div>
            </div>
          )}

          <SmoothCollapse open={weeklyOpen}>
            <div className="space-y-3 border-t border-black/[0.05] px-4 py-3.5 dark:border-white/10">
              {/* Sunday evening 1-tap toggle to plan upcoming Monday's objectives! */}
              {isSunday && !isFuture && (
                <div className="ios-segmented grid grid-cols-2 gap-1 rounded-full p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPlanningNextWeek(false)}
                    className={`rounded-full py-1 transition ${
                      !planningNextWeek
                        ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#223F49] dark:text-white'
                        : 'text-[#6A7D78] dark:text-[#9CB8B1]'
                    }`}
                  >
                    Săptămâna curentă
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanningNextWeek(true)}
                    className={`rounded-full py-1 transition ${
                      planningNextWeek
                        ? 'bg-gradient-to-r from-[#7269C4] to-[#2F95B8] text-white shadow-2xs'
                        : 'text-[#6A7D78] dark:text-[#9CB8B1]'
                    }`}
                  >
                    Planifică Luni →
                  </button>
                </div>
              )}

              {/* Optional Weekly Theme / Focus Intention */}
              {!isFutureWeek && (
                <div>
                  {editingTheme ? (
                    <form onSubmit={handleSaveTheme} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={themeDraft}
                        onChange={(e) => setThemeDraft(e.target.value)}
                        placeholder="Tema săptămânii (ex: Claritate & livrare, Fără amânări...)"
                        maxLength={80}
                        className="min-w-0 flex-1 rounded-xl border border-[#7269C4]/30 bg-[#FAF7F0] px-3 py-1.5 text-xs text-[#18221F] outline-none dark:border-[#A59BF5]/30 dark:bg-[#12222B] dark:text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-[#7269C4] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Salvează
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTheme(false)}
                        className="rounded-full px-2 py-1 text-[11px] text-[#7D8984]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#5E706A] dark:text-[#A4C0B9]">
                        <Compass className="h-3.5 w-3.5 text-[#7269C4] dark:text-[#A59BF5]" />
                        {weekInfo.plan?.theme ? (
                          <span>
                            Tema săptămânii:{' '}
                            <strong className="text-[#18221F] dark:text-white">
                              {weekInfo.plan.theme}
                            </strong>
                          </span>
                        ) : (
                          <span>Ideal 3–5 obiective concrete pe săptămână</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setThemeDraft(weekInfo.plan?.theme || '');
                          setEditingTheme(true);
                        }}
                        className="shrink-0 text-[11px] font-bold text-[#6E63CB] hover:underline dark:text-[#BDB7F4]"
                      >
                        {weekInfo.plan?.theme ? 'Schimbă tema' : '+ Temă'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Weekly Objectives List */}
              {objectives.length > 0 ? (
                <div className="divide-y divide-black/[0.05] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/8 dark:bg-[#12222B]/90">
                  {objectives.map((obj) => {
                    const isTodayHighlight = highlight?.linkedWeeklyGoalId === obj.id;
                    return (
                      <div key={obj.id} className="flex items-center gap-2.5 py-2.5">
                        <button
                          type="button"
                          disabled={isFutureWeek}
                          onClick={() => toggleWeeklyObjective(weekInfo.weekStartISO, obj.id)}
                          aria-label={`Bifează obiectivul ${obj.title}`}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 disabled:cursor-default disabled:opacity-50 ${
                            obj.done
                              ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                              : 'border-[#C8C0B0] hover:border-[#7269C4] dark:border-[#537079]'
                          }`}
                        >
                          {obj.done && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-semibold leading-snug ${
                              obj.done
                                ? 'text-[#7D8984] line-through'
                                : 'text-[#18221F] dark:text-white'
                            }`}
                          >
                            {obj.title}
                          </div>
                          {isTodayHighlight && !isFuture && (
                            <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#C2781F] dark:text-[#FFC878]">
                              ★ Highlight-ul de azi
                            </span>
                          )}
                        </div>

                        {!isFuture && !obj.done && !isTodayHighlight && (
                          <button
                            type="button"
                            onClick={() => handlePromoteWeeklyToHighlight(obj.id, obj.title)}
                            title="Setează ca Highlight-ul zilei de azi"
                            className="shrink-0 rounded-full bg-[#E09132]/15 px-2 py-0.5 text-[10px] font-bold text-[#A86515] transition hover:bg-[#E09132]/25 active:scale-95 dark:bg-[#F7B259]/18 dark:text-[#FFC878]"
                          >
                            → Azi
                          </button>
                        )}

                        {!isFutureWeek && (
                          <button
                            type="button"
                            onClick={() => deleteWeeklyObjective(weekInfo.weekStartISO, obj.id)}
                            aria-label={`Șterge ${obj.title}`}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8B9792] transition hover:bg-[#FAECE9] hover:text-[#D4524C] dark:hover:bg-[#D4524C]/20 dark:hover:text-[#FF9E86]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#7269C4]/28 bg-[#FAF7F0]/60 px-3.5 py-3 text-center text-[11.5px] text-[#5E706A] dark:border-[#A59BF5]/28 dark:bg-[#12222B]/65 dark:text-[#9CB8B1]">
                  {isFutureWeek
                    ? `Săptămâna ${weekInfo.rangeLabel} — pe Luni dimineață îți vei scrie aici cele 3–5 obiective ale săptămânii.`
                    : 'Scrie mai jos 3–5 obiective importante pentru săptămâna aceasta, iar în fiecare zi poți promova unul ca Highlight.'}
                </div>
              )}

              {/* Add Weekly Objective Input */}
              {!isFutureWeek && (
                <form onSubmit={handleAddWeeklyObj} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newObjectiveText}
                    onChange={(e) => setNewObjectiveText(e.target.value)}
                    placeholder={
                      isMonday
                        ? 'Scrie un obiectiv pentru săptămâna asta...'
                        : '+ Adaugă obiectiv săptămânal...'
                    }
                    maxLength={120}
                    className="min-w-0 flex-1 rounded-2xl border border-black/[0.08] bg-[#FAF7F0] px-3 py-2 text-xs text-[#18221F] placeholder:text-[#869690] outline-none focus:border-[#7269C4] dark:border-white/12 dark:bg-[#12222B] dark:text-white dark:placeholder:text-[#74918B]"
                  />
                  <button
                    type="submit"
                    disabled={!newObjectiveText.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#6E63CB] to-[#4E7EC9] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105 active:scale-95 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adaugă
                  </button>
                </form>
              )}

              {/* Optional End-of-Week Review (shown on Sunday or when note already exists) */}
              {!isFutureWeek && (isSunday || Boolean(weekInfo.plan?.weeklyReview) || doneObjCount > 0) && (
                <div className="pt-0.5">
                  {showWeeklyReview ? (
                    <form onSubmit={handleSaveWeeklyReview} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={weeklyReviewDraft}
                        onChange={(e) => setWeeklyReviewDraft(e.target.value)}
                        placeholder="Bilanț scurt: ce a mers bine săptămâna asta?"
                        className="min-w-0 flex-1 rounded-xl border border-black/[0.08] bg-[#FAF7F0] px-3 py-1.5 text-xs text-[#18221F] outline-none dark:border-white/12 dark:bg-[#12222B] dark:text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-[#2E856E] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Salvează
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowWeeklyReview(true)}
                      className="text-[11px] font-semibold text-[#6A7D78] hover:text-[#18221F] dark:text-[#90ACA5] dark:hover:text-white"
                    >
                      {weekInfo.plan?.weeklyReview
                        ? `Bilanț săptămână: „${weekInfo.plan.weeklyReview}” (editează)`
                        : '+ Adaugă o concluzie scurtă de final de săptămână'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </SmoothCollapse>
        </div>
      </div>

      {/* ====================================================================
          PART 3 (ONLY IN VIAȚĂ → FOCUS): RECENT MAKE TIME HISTORY & ARCHIVE
         ==================================================================== */}
      {variant === 'focus' &&
        (analytics.recentHighlights.length > 0 || analytics.recentWeeks.length > 0) && (
          <div className="ios-card overflow-hidden rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#18221F] dark:text-white">
                  Arhivă Make Time
                </div>
                <div className="text-[11px] text-[#7D8984] tabular-nums dark:text-[#9CB8B1]">
                  {analytics.totalHighlightsCompleted}/{analytics.totalHighlightsSet} Highlight-uri
                  finalizate ({analytics.completionRatePct}%) · {analytics.completedWeeklyObjectives}/
                  {analytics.totalWeeklyObjectives} obiective săptămânale
                </div>
              </div>

              <div className="ios-segmented inline-flex rounded-full p-0.5 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={() => setHistoryTab('highlights')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    historyTab === 'highlights'
                      ? 'bg-[#FAF7F0] text-[#18221F] shadow-2xs dark:bg-[#21404B] dark:text-white'
                      : 'text-[#7D8984] dark:text-[#9CB8B1]'
                  }`}
                >
                  Zilnice
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryTab('weeks')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    historyTab === 'weeks'
                      ? 'bg-[#FAF7F0] text-[#18221F] shadow-2xs dark:bg-[#21404B] dark:text-white'
                      : 'text-[#7D8984] dark:text-[#9CB8B1]'
                  }`}
                >
                  Săptămâni
                </button>
              </div>
            </div>

            {historyTab === 'highlights' ? (
              <div className="mt-3 divide-y divide-black/[0.05] dark:divide-white/8">
                {analytics.recentHighlights.length === 0 ? (
                  <p className="py-3 text-center text-xs text-[#7D8984]">
                    Încă nu ai salvat Highlight-uri zilnice.
                  </p>
                ) : (
                  analytics.recentHighlights.map((item) => {
                    const rm = getMakeTimeReasonMeta(item.highlight.reason);
                    return (
                      <div key={item.date} className="flex items-start gap-2.5 py-2.5 text-xs">
                        <span
                          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                            item.highlight.done
                              ? 'bg-[#38A169] text-white'
                              : 'border border-[#C8C0B0] dark:border-[#537079]'
                          }`}
                        >
                          {item.highlight.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-[#18221F] dark:text-white">
                              {item.highlight.title}
                            </span>
                            <span className="shrink-0 text-[10.5px] text-[#7D8984] tabular-nums">
                              {item.date}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${rm.badgeClass}`}
                            >
                              {rm.label}
                            </span>
                            {item.highlight.reflection && (
                              <span className="truncate text-[10.5px] italic text-[#6A7D78] dark:text-[#90ACA5]">
                                „{item.highlight.reflection}”
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {analytics.recentWeeks.length === 0 ? (
                  <p className="py-3 text-center text-xs text-[#7D8984]">
                    Încă nu ai planuri săptămânale salvate.
                  </p>
                ) : (
                  analytics.recentWeeks.map((wk) => {
                    const wkDone = wk.objectives.filter((o) => o.done).length;
                    return (
                      <div
                        key={wk.weekStartISO}
                        className="rounded-2xl bg-[#FAF7F0]/85 p-3 text-xs dark:bg-[#12222B]/85"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#18221F] dark:text-white">
                            {formatWeekRangeRo(wk.weekStartISO)}
                          </span>
                          <span className="rounded-full bg-[#7269C4]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#5249A2] tabular-nums dark:bg-[#A59BF5]/20 dark:text-[#CBC5FA]">
                            {wkDone}/{wk.objectives.length} bifate
                          </span>
                        </div>
                        {wk.theme && (
                          <div className="mt-0.5 text-[11px] font-medium text-[#6A7D78] dark:text-[#9CB8B1]">
                            Tema: {wk.theme}
                          </div>
                        )}
                        <ul className="mt-1.5 space-y-1">
                          {wk.objectives.map((o) => (
                            <li
                              key={o.id}
                              className={`flex items-center gap-1.5 text-[11.5px] ${
                                o.done
                                  ? 'text-[#7D8984] line-through'
                                  : 'text-[#3B4540] dark:text-[#D5E6E1]'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                  o.done ? 'bg-[#38A169]' : 'bg-[#7269C4]/50'
                                }`}
                              />
                              <span className="truncate">{o.title}</span>
                            </li>
                          ))}
                        </ul>
                        {wk.weeklyReview && (
                          <div className="mt-1.5 border-t border-black/[0.05] pt-1.5 text-[11px] italic text-[#6A7D78] dark:border-white/10 dark:text-[#90ACA5]">
                            „{wk.weeklyReview}”
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
    </section>
  );
};
