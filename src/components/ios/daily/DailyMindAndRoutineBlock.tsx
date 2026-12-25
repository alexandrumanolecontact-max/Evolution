import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Moon,
  Pause,
  Play,
  Timer,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import { DAILY_HABITS } from '../../../data/biblia2027';
import { playGentleChime } from '../../../lib/chime';
import { usePersistentFocusTimer } from '../../../lib/usePersistentFocusTimer';
import type { DailyLog, HabitId } from '../../../types/cronica';
import { SmoothCollapse } from '../SmoothCollapse';

interface DailyMindAndRoutineBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  isFuture?: boolean;
}

const ANCHOR_HABIT_IDS: HabitId[] = [
  'airplane_morning',
  'phone_away_evening',
  'evening_skincare',
];

function formatDurationHm(totalMin: number): string {
  if (totalMin <= 0) return '0 min';
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function calcSleepHours(bed: string, wake: string): number {
  const [bh, bm] = bed.split(':').map(Number);
  const [wh, wm] = wake.split(':').map(Number);
  if (Number.isNaN(bh) || Number.isNaN(wh)) return 8;
  let start = bh * 60 + (bm || 0);
  let end = wh * 60 + (wm || 0);
  if (end <= start) end += 24 * 60;
  return Number(((end - start) / 60).toFixed(1));
}

function shiftTime(hhmm: string, deltaMin: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((((h || 6) * 60 + (m || 0) + deltaMin) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export const DailyMindAndRoutineBlock: React.FC<DailyMindAndRoutineBlockProps> = ({
  activeDate,
  activeLog,
  isFuture = false,
}) => {
  const {
    state,
    toggleHabit,
    addDeepWorkSession,
    deleteDeepWorkSession,
    logReadingSession,
    deleteReadingSession,
    updateDailyLog,
  } = useCronica();

  const [openRow, setOpenRow] = useState<'focus' | 'reading' | 'sleep' | null>(null);

  const [workMin, setWorkMin] = useState<number>(60);
  const [workNote, setWorkNote] = useState('');
  // Persistent wall-clock timer (survives tab switches and stays synced with Make Time!)
  const sharedTimer = usePersistentFocusTimer();
  const workTimerActive = sharedTimer.isActive && sharedTimer.mode === 'work';
  const timerRunning = workTimerActive && sharedTimer.running;
  const timerSecLeft = workTimerActive ? sharedTimer.secondsLeft : 0;

  const dateWorkSessions = useMemo(
    () => state.deepWorkSessions.filter((s) => s.date === activeDate),
    [state.deepWorkSessions, activeDate]
  );

  const dateWorkMinutes = useMemo(
    () => dateWorkSessions.reduce((sum, s) => sum + s.durationMin, 0),
    [dateWorkSessions]
  );

  const activeBooks = useMemo(
    () => state.books.filter((b) => b.status !== 'finished'),
    [state.books]
  );
  const [selectedBookId, setSelectedBookId] = useState<string>(
    activeBooks[0]?.id || state.books[0]?.id || ''
  );
  const [pagesInput, setPagesInput] = useState<number>(15);
  const [readMinInput, setReadMinInput] = useState<number>(20);

  useEffect(() => {
    if (!selectedBookId && activeBooks[0]) {
      setSelectedBookId(activeBooks[0].id);
    }
  }, [activeBooks, selectedBookId]);

  const currentBook =
    state.books.find((b) => b.id === selectedBookId) || activeBooks[0] || state.books[0];

  const bookPct = currentBook
    ? Math.min(100, Math.round((currentBook.currentPage / Math.max(1, currentBook.totalPages)) * 100))
    : 0;

  const dateReadingSessions = useMemo(
    () => state.readingSessions.filter((r) => r.date === activeDate),
    [state.readingSessions, activeDate]
  );

  const datePagesRead = useMemo(
    () => dateReadingSessions.reduce((sum, r) => sum + r.pagesRead, 0),
    [dateReadingSessions]
  );

  const targetWake = state.profile.targetWakeTime || '06:30';
  const defaultBedtime = useMemo(() => shiftTime(targetWake, -8 * 60), [targetWake]);

  const [bedtime, setBedtime] = useState(activeLog.sleepBedtime || defaultBedtime);
  const [waketime, setWaketime] = useState(activeLog.sleepWaketime || targetWake);
  const [sleepQuality, setSleepQuality] = useState(activeLog.sleepQuality || 4);
  const [energyScore, setEnergyScore] = useState(activeLog.energyScore || 7);

  useEffect(() => {
    setBedtime(activeLog.sleepBedtime || defaultBedtime);
    setWaketime(activeLog.sleepWaketime || targetWake);
    setSleepQuality(activeLog.sleepQuality || 4);
    setEnergyScore(activeLog.energyScore || 7);
  }, [activeDate, activeLog.updatedAt, defaultBedtime, targetWake]);

  const previewSleepHours = calcSleepHours(bedtime, waketime);
  const sleepLogged = Boolean(activeLog.sleepHours && activeLog.sleepHours > 0);

  const anchorHabits = useMemo(
    () => DAILY_HABITS.filter((h) => ANCHOR_HABIT_IDS.includes(h.id)),
    []
  );

  const isPlanB = activeLog.planMode === 'B';
  const workTargetMin = isPlanB ? 45 : 180;
  const workPct = Math.min(100, Math.round((dateWorkMinutes / workTargetMin) * 100));
  const workRemainingMin = Math.max(0, workTargetMin - dateWorkMinutes);
  const workDone = Boolean(activeLog.habits.deep_work || dateWorkMinutes >= workTargetMin);

  const handleLogWork = (overrideMin?: number) => {
    const minutesToSave =
      overrideMin ??
      (workTimerActive && sharedTimer.elapsedSec >= 300
        ? Math.max(5, Math.round(sharedTimer.elapsedSec / 60))
        : workMin);
    addDeepWorkSession({
      date: activeDate,
      category: 'altele',
      durationMin: minutesToSave,
      goal: workNote.trim() || 'Sesiune de lucru',
      completed: true,
    });
    if (workTimerActive) sharedTimer.reset();
    setWorkNote('');
    playGentleChime('complete');
    setOpenRow(null);
  };

  const handleLogReading = (overridePages?: number) => {
    if (!currentBook) return;
    const pages = overridePages ?? pagesInput;
    if (pages <= 0) return;
    logReadingSession({
      bookId: currentBook.id,
      bookTitle: currentBook.title,
      date: activeDate,
      pagesRead: pages,
      durationMin: overridePages ? Math.max(10, Math.round(pages * 1.2)) : readMinInput,
    });
    playGentleChime('complete');
    setOpenRow(null);
  };

  const handleSaveSleep = () => {
    updateDailyLog(
      {
        sleepBedtime: bedtime,
        sleepWaketime: waketime,
        sleepHours: previewSleepHours,
        sleepQuality,
        energyScore,
      },
      activeDate
    );
    playGentleChime('complete');
    setOpenRow(null);
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#7D8984]">
          Lucru, Somn & Rutină
        </h2>
        {timerSecLeft > 0 && (
          <span className="animate-ios-pop inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E09132]/20 to-[#E06D53]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#B06C19] tabular-nums dark:text-[#F2B05C]">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#E09132]" />
            <Timer className="h-3 w-3" />
            {Math.floor(timerSecLeft / 60)}:{String(timerSecLeft % 60).padStart(2, '0')}
          </span>
        )}
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[26px] bg-gradient-to-br from-[#F2EFFA]/92 via-[#F7F4EC]/90 to-[#FBF5E8]/90 dark:divide-white/10 dark:border-[#A59BF5]/22 dark:from-[#211E3B]/90 dark:via-[#172432]/88 dark:to-[#14292C]/88">
        {/* Subtle Gold -> Emerald -> Lavender Top Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#E09132] via-[#2E856E] to-[#7269C4]" />

        {/* ROW 1: GENERIC 3 HOURS OF WORK */}
        <div>
          <div className="px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isFuture}
                onClick={() => {
                  if (!isFuture) toggleHabit('deep_work', activeDate);
                }}
                aria-label="Bifează 3 ore de lucru"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:cursor-default ${
                  !isFuture && workDone
                    ? 'animate-check-pop bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.28)]'
                    : 'bg-gradient-to-br from-[#E09132] to-[#F3B252] text-white shadow-[0_4px_12px_rgba(224,145,50,0.3)]'
                }`}
              >
                {!isFuture && workDone ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <Clock className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                disabled={isFuture}
                onClick={() => {
                  if (!isFuture) setOpenRow((r) => (r === 'focus' ? null : 'focus'));
                }}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left disabled:cursor-default"
              >
                <div className="min-w-0">
                  <div
                    className={`truncate text-[14px] font-bold ${
                      !isFuture && workDone ? 'text-[#7D8984] line-through' : 'text-[#18221F] dark:text-white'
                    }`}
                  >
                    {!isFuture && isPlanB ? 'Lucru · minim 45 min' : 'Lucru · 3 ore'}
                  </div>
                  <div className="truncate text-xs text-[#7D8984] tabular-nums">
                    {isFuture
                      ? 'Țintă planificată: 3 ore în 1–3 blocuri flexibile'
                      : dateWorkMinutes > 0
                        ? `${formatDurationHm(dateWorkMinutes)} / ${isPlanB ? '45 min' : '3h'}${workRemainingMin > 0 ? ` · mai rămân ${formatDurationHm(workRemainingMin)}` : ' · țintă atinsă ✓'}`
                        : isPlanB
                          ? 'Zi grea · orice bloc scurt contează'
                          : '0 / 3 ore · în 1–3 blocuri, după ritmul tău'}
                  </div>
                </div>
                {!isFuture && (
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                      openRow === 'focus' ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>
            </div>

            {dateWorkMinutes > 0 && (
              <div className="mt-2.5 ml-10 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-[#E09132] to-[#38A169] transition-all duration-700 ease-out ${
                    workPct < 100 ? 'animate-shimmer' : ''
                  }`}
                  style={{ width: `${workPct}%` }}
                />
              </div>
            )}
          </div>

          <SmoothCollapse open={!isFuture && openRow === 'focus'}>
            <div className="space-y-3 border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="flex items-center justify-between text-[11px] text-[#7D8984] tabular-nums">
                <span>
                  Progres azi: {formatDurationHm(dateWorkMinutes)} / {isPlanB ? '45 min' : '3 ore'}
                </span>
                <span className="font-bold text-[#E09132]">{workPct}%</span>
              </div>

              <div className="flex items-center gap-1.5">
                {[30, 45, 60, 90, 180].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setWorkMin(m);
                      if (workTimerActive) sharedTimer.reset();
                    }}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-bold tabular-nums transition ${
                      workMin === m
                        ? 'bg-gradient-to-r from-[#E09132] to-[#E9A645] text-white shadow-xs'
                        : 'bg-[#FAF7F0]/90 text-[#18221F] dark:bg-[#12222B]/90 dark:text-[#E6EFEA]'
                    }`}
                  >
                    {m === 180 ? '3h' : `${m}m`}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={workNote}
                onChange={(e) => setWorkNote(e.target.value)}
                placeholder="Notiță opțională..."
                className="w-full rounded-2xl border border-black/[0.08] bg-[#FAF7F0] px-3.5 py-2 text-xs text-[#18221F] outline-none focus:border-[#E09132] dark:border-white/12 dark:bg-[#12222B] dark:text-white"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!workTimerActive || timerSecLeft <= 0) {
                      sharedTimer.start(workMin, 'work', workNote.trim() || `Lucru ${workMin}m`);
                    } else {
                      sharedTimer.togglePause();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 py-2 text-xs font-bold text-[#18221F] transition active:scale-95 dark:bg-white/10 dark:text-white"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {workTimerActive && timerSecLeft > 0
                    ? `${Math.floor(timerSecLeft / 60)}:${String(timerSecLeft % 60).padStart(2, '0')}`
                    : `Timer ${workMin === 180 ? '3h' : `${workMin}m`}`}
                </button>

                <button
                  type="button"
                  onClick={() => handleLogWork()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  Adaugă {workMin === 180 ? '3 ore' : `${workMin} min`}
                </button>
              </div>

              {/* 1-Tap Undo List for Work Sessions Logged Today */}
              {dateWorkSessions.length > 0 && (
                <div className="space-y-1 border-t border-black/[0.05] pt-2.5 dark:border-white/10">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7D8984]">
                    Înregistrate azi (apasă coșul pentru Undo)
                  </div>
                  <div className="space-y-1">
                    {dateWorkSessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F0]/80 px-2.5 py-1.5 text-[11px] dark:bg-[#12222B]/85"
                      >
                        <span className="min-w-0 truncate text-[#18221F] dark:text-[#E6EFEA]">
                          <strong className="tabular-nums">{formatDurationHm(s.durationMin)}</strong>
                          {s.goal ? ` · ${s.goal}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteDeepWorkSession(s.id)}
                          aria-label={`Șterge sesiunea de ${s.durationMin} min`}
                          title="Șterge sesiunea"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-[#FAECE9] hover:text-[#D4524C] dark:hover:bg-[#D4524C]/20 dark:hover:text-[#FF9E86]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SmoothCollapse>
        </div>

        {/* ROW 2: READING */}
        <div>
          <div className="px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isFuture}
                onClick={() => {
                  if (!isFuture) toggleHabit('reading_15min', activeDate);
                }}
                aria-label="Bifează lectura de azi"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:cursor-default ${
                  !isFuture && activeLog.habits.reading_15min
                    ? 'animate-check-pop bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.28)]'
                    : 'bg-gradient-to-br from-[#2E856E] to-[#3BA396] text-white shadow-[0_4px_12px_rgba(46,133,110,0.28)]'
                }`}
              >
                {!isFuture && activeLog.habits.reading_15min ? (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                disabled={isFuture}
                onClick={() => {
                  if (!isFuture) setOpenRow((r) => (r === 'reading' ? null : 'reading'));
                }}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left disabled:cursor-default"
              >
                <div className="min-w-0">
                  <div
                    className={`truncate text-[14px] font-bold ${
                      !isFuture && activeLog.habits.reading_15min
                        ? 'text-[#7D8984] line-through'
                        : 'text-[#18221F] dark:text-white'
                    }`}
                  >
                    Lectură
                  </div>
                  <div className="truncate text-xs text-[#7D8984] tabular-nums">
                    {currentBook
                      ? `${currentBook.title} · p. ${currentBook.currentPage}/${currentBook.totalPages} (${bookPct}%)${!isFuture && datePagesRead > 0 ? ` · +${datePagesRead} azi` : ''}`
                      : '15–20 min înainte de somn'}
                  </div>
                </div>
                {!isFuture && (
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                      openRow === 'reading' ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>
            </div>
          </div>

          <SmoothCollapse open={!isFuture && openRow === 'reading' && Boolean(currentBook)}>
            {currentBook && (
              <div className="space-y-3 border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                {activeBooks.length > 1 && (
                  <select
                    value={currentBook.id}
                    onChange={(e) => setSelectedBookId(e.target.value)}
                    className="w-full rounded-2xl border border-black/[0.08] bg-[#FAF7F0] px-3 py-2 text-xs font-medium text-[#18221F] outline-none dark:border-white/12 dark:bg-[#12222B] dark:text-white"
                  >
                    {activeBooks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} (p. {b.currentPage}/{b.totalPages})
                      </option>
                    ))}
                  </select>
                )}

                <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2E856E] to-[#3BA396] transition-all duration-500"
                    style={{ width: `${bookPct}%` }}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {[5, 10, 15, 20].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleLogReading(p)}
                      className="flex-1 rounded-xl bg-[#FAF7F0]/90 py-2 text-xs font-bold text-[#18221F] shadow-2xs transition hover:bg-[#2E856E] hover:text-white active:scale-95 tabular-nums dark:bg-[#12222B]/90 dark:text-white"
                    >
                      +{p} pag
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex flex-1 items-center justify-between rounded-xl bg-[#FAF7F0]/90 px-3 py-1.5 text-xs dark:bg-[#12222B]/90">
                    <span className="text-[#7D8984] dark:text-[#9CB8B1]">Pagini</span>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={pagesInput}
                      onChange={(e) => setPagesInput(Math.max(1, Number(e.target.value) || 1))}
                      className="w-12 bg-transparent text-right font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                    />
                  </label>
                  <label className="flex flex-1 items-center justify-between rounded-xl bg-[#FAF7F0]/90 px-3 py-1.5 text-xs dark:bg-[#12222B]/90">
                    <span className="text-[#7D8984]">Min</span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={readMinInput}
                      onChange={(e) => setReadMinInput(Math.max(1, Number(e.target.value) || 1))}
                      className="w-12 bg-transparent text-right font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleLogReading()}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Salvează
                  </button>
                </div>

                {/* 1-Tap Undo List for Reading Sessions Logged Today */}
                {dateReadingSessions.length > 0 && (
                  <div className="space-y-1 border-t border-black/[0.05] pt-2.5 dark:border-white/10">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#7D8984]">
                      Citit azi (apasă coșul pentru Undo)
                    </div>
                    <div className="space-y-1">
                      {dateReadingSessions.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F0]/80 px-2.5 py-1.5 text-[11px] dark:bg-[#12222B]/85"
                        >
                          <span className="min-w-0 truncate text-[#18221F] dark:text-[#E6EFEA]">
                            <strong className="tabular-nums">+{r.pagesRead} pag</strong> · {r.bookTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteReadingSession(r.id)}
                            aria-label={`Șterge ${r.pagesRead} pagini`}
                            title="Șterge sesiunea"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-[#FAECE9] hover:text-[#D4524C] dark:hover:bg-[#D4524C]/20 dark:hover:text-[#FF9E86]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </SmoothCollapse>
        </div>

        {/* ROW 3: SLEEP & ENERGY */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <button
              type="button"
              disabled={isFuture}
              onClick={() => {
                if (!isFuture) setOpenRow((r) => (r === 'sleep' ? null : 'sleep'));
              }}
              aria-label="Deschide jurnal somn"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:cursor-default ${
                !isFuture && sleepLogged
                  ? 'animate-check-pop bg-gradient-to-br from-[#7269C4] to-[#9D95E8] text-white shadow-[0_4px_12px_rgba(114,105,196,0.32)]'
                  : 'bg-[#7269C4]/14 text-[#7269C4] dark:bg-[#9E96EB]/20 dark:text-[#9E96EB]'
              }`}
            >
              {!isFuture && sleepLogged ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              disabled={isFuture}
              onClick={() => {
                if (!isFuture) setOpenRow((r) => (r === 'sleep' ? null : 'sleep'));
              }}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left disabled:cursor-default"
            >
              <div className="min-w-0">
                <div className="truncate text-[14px] font-bold text-[#18221F] dark:text-white">
                  Somn & Energie
                </div>
                <div className="truncate text-xs text-[#7D8984] tabular-nums">
                  {isFuture
                    ? `Program țintă: ${defaultBedtime}–${targetWake} (8h)`
                    : sleepLogged
                      ? `${activeLog.sleepHours}h (${activeLog.sleepBedtime || defaultBedtime}–${activeLog.sleepWaketime || targetWake})${activeLog.energyScore ? ` · Energie ${activeLog.energyScore}/10` : ''}`
                      : `Neînregistrat · țintă 8h → ${targetWake}`}
                </div>
              </div>
              {!isFuture && (
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                    openRow === 'sleep' ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>
          </div>

          <SmoothCollapse open={!isFuture && openRow === 'sleep'}>
            <div className="space-y-3 border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block rounded-2xl bg-[#FAF7F0]/90 px-3 py-2 dark:bg-[#12222B]/90">
                  <span className="block text-[10.5px] font-medium text-[#7D8984] dark:text-[#9CB8B1]">Culcare</span>
                  <input
                    type="time"
                    value={bedtime}
                    onChange={(e) => setBedtime(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-sm font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                  />
                </label>
                <label className="block rounded-2xl bg-[#FAF7F0]/90 px-3 py-2 dark:bg-[#12222B]/90">
                  <span className="block text-[10.5px] font-medium text-[#7D8984] dark:text-[#9CB8B1]">Trezire</span>
                  <input
                    type="time"
                    value={waketime}
                    onChange={(e) => setWaketime(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-sm font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#7D8984]">Calitate somn</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSleepQuality(q)}
                      className={`h-7 w-7 rounded-full text-xs font-bold tabular-nums transition ${
                        sleepQuality === q
                          ? 'bg-gradient-to-br from-[#7269C4] to-[#9D95E8] text-white shadow-xs'
                          : 'bg-[#FAF7F0]/90 text-[#56635E] dark:bg-[#12222B]/90 dark:text-[#A2BAB4]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#7D8984]">Energie azi</span>
                  <span className="font-bold text-[#18221F] tabular-nums dark:text-white">
                    {energyScore}/10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={energyScore}
                  onChange={(e) => setEnergyScore(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[#7269C4]"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveSleep}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#7269C4] to-[#5B52A8] py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                Salvează somnul ({previewSleepHours}h)
              </button>
            </div>
          </SmoothCollapse>
        </div>

        {/* 3 CLEAN REMAINING ANCHOR HABITS */}
        {anchorHabits.map((h) => {
          const checked = !isFuture && Boolean(activeLog.habits[h.id]);
          return (
            <button
              key={h.id}
              type="button"
              disabled={isFuture}
              onClick={() => {
                if (!isFuture) toggleHabit(h.id, activeDate);
              }}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.015] active:bg-black/[0.03] disabled:cursor-default disabled:hover:bg-transparent dark:hover:bg-white/[0.02]"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${
                  checked
                    ? 'animate-check-pop border-[#38A169] bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-xs'
                    : isFuture
                      ? 'border-[#2F95B8]/30 bg-[#2F95B8]/6'
                      : isPlanB
                        ? 'border-[#E09132]'
                        : 'border-[#D3CEC2] dark:border-[#58655E]'
                }`}
              >
                {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-[14px] font-semibold ${
                    checked ? 'text-[#7D8984] line-through' : 'text-[#18221F] dark:text-white'
                  }`}
                >
                  {h.shortTitle}
                </div>
                {!isFuture && isPlanB && <div className="mt-0.5 text-[11px] text-[#7D8984]">{h.planB}</div>}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
