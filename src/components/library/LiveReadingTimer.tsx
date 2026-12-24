import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Pause, Play, Square, Timer } from 'lucide-react';
import type { BookItem } from '../../types/cronica';
import { playGentleChime } from '../../lib/chime';

interface PersistedReadingTimer {
  bookId: string;
  startedAt: number | null; // ms timestamp while running
  accumulatedSec: number;
  isPaused: boolean;
}

const READING_TIMER_KEY = 'cronica_live_reading_timer_v1';

interface LiveReadingTimerProps {
  books: BookItem[];
  selectedBookId: string;
  onSelectBookId: (id: string) => void;
  onSaveSession: (payload: {
    bookId: string;
    bookTitle: string;
    pagesRead: number;
    durationMin: number;
    note?: string;
  }) => void;
}

function readPersistedTimer(): PersistedReadingTimer | null {
  try {
    const raw = localStorage.getItem(READING_TIMER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedReadingTimer;
  } catch {
    return null;
  }
}

export const LiveReadingTimer: React.FC<LiveReadingTimerProps> = ({
  books,
  selectedBookId,
  onSelectBookId,
  onSaveSession,
}) => {
  const [timer, setTimer] = useState<PersistedReadingTimer | null>(() => readPersistedTimer());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finishing, setFinishing] = useState(false);

  const activeBook = useMemo(() => {
    const targetId = timer?.bookId || selectedBookId;
    return books.find((b) => b.id === targetId) || books.find((b) => b.status === 'reading') || books[0];
  }, [books, timer?.bookId, selectedBookId]);

  const [endPage, setEndPage] = useState<number>(() => (activeBook ? Math.min(activeBook.totalPages, activeBook.currentPage + 10) : 10));
  const [note, setNote] = useState('');

  // Persist active timer state across tab switches & browser reloads
  useEffect(() => {
    try {
      if (timer) localStorage.setItem(READING_TIMER_KEY, JSON.stringify(timer));
      else localStorage.removeItem(READING_TIMER_KEY);
    } catch {
      // ignore
    }
  }, [timer]);

  // Live 1-second ticker
  useEffect(() => {
    if (!timer) {
      setElapsedSec(0);
      return;
    }
    const computeSec = () => {
      if (timer.isPaused || !timer.startedAt) return timer.accumulatedSec;
      return timer.accumulatedSec + Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000));
    };
    setElapsedSec(computeSec());
    if (timer.isPaused) return;
    const id = window.setInterval(() => setElapsedSec(computeSec()), 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  if (!activeBook) return null;

  const handleStart = () => {
    setFinishing(false);
    setTimer({
      bookId: activeBook.id,
      startedAt: Date.now(),
      accumulatedSec: 0,
      isPaused: false,
    });
    playGentleChime('step');
  };

  const handleTogglePause = () => {
    if (!timer) return;
    if (timer.isPaused) {
      setTimer({
        ...timer,
        startedAt: Date.now(),
        isPaused: false,
      });
    } else {
      const total =
        timer.accumulatedSec +
        (timer.startedAt ? Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000)) : 0);
      setTimer({
        ...timer,
        startedAt: null,
        accumulatedSec: total,
        isPaused: true,
      });
    }
  };

  const handleBeginFinish = () => {
    if (!timer) return;
    // Pause while user enters the page reached
    const total =
      timer.accumulatedSec +
      (!timer.isPaused && timer.startedAt ? Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000)) : 0);
    setTimer({
      ...timer,
      startedAt: null,
      accumulatedSec: total,
      isPaused: true,
    });
    setElapsedSec(total);
    const estPages = Math.max(1, Math.round((total / 60) * 0.7) || 5);
    setEndPage(Math.min(activeBook.totalPages, activeBook.currentPage + estPages));
    setFinishing(true);
  };

  const handleCancel = () => {
    setTimer(null);
    setFinishing(false);
    setNote('');
  };

  const durationMin = Math.max(1, Math.round(elapsedSec / 60));
  const pagesRead = Math.max(1, endPage - activeBook.currentPage);
  const pagesPerHour = Math.round((pagesRead / Math.max(1, durationMin)) * 60);

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSession({
      bookId: activeBook.id,
      bookTitle: activeBook.title,
      pagesRead,
      durationMin,
      note: note.trim() || undefined,
    });
    playGentleChime('complete');
    setTimer(null);
    setFinishing(false);
    setNote('');
  };

  const minsDisplay = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secsDisplay = String(elapsedSec % 60).padStart(2, '0');
  const goalPct = Math.min(100, Math.round((elapsedSec / (15 * 60)) * 100));

  // --- STATE 1: IDLE (Pick book & hit Start!) ---
  if (!timer) {
    return (
      <div className="rounded-2xl border-2 border-[#3B7A69]/45 bg-gradient-to-br from-[#1F2D38] via-[#263846] to-[#1C242D] p-4 text-[#FFFFFF] shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#9ECAE6]">
            <Timer className="h-3.5 w-3.5" /> Cronometru Live de Lectură
          </div>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#DCE8F0] tabular-nums">
            p. {activeBook.currentPage} / {activeBook.totalPages}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-2.5">
          <div
            style={{ backgroundColor: activeBook.coverColor }}
            className="flex h-11 w-8 shrink-0 items-center justify-center rounded-md text-white shadow-inner"
          >
            <BookOpen className="h-4 w-4" />
          </div>
          <select
            value={activeBook.id}
            onChange={(e) => onSelectBookId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs font-bold text-[#FFF8EA]"
            aria-label="Alege cartea de citit"
          >
            {books.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#212E39] text-white">
                {b.title} (pag. {b.currentPage}/{b.totalPages})
              </option>
            ))}
          </select>
        </div>

        <p className="mt-2 text-[11px] text-[#C6D5E0]">
          Pornește timer-ul când deschizi cartea fizică. Când termini, treci doar pagina la care ai ajuns și totul se
          salvează automat!
        </p>

        <button
          type="button"
          onClick={handleStart}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#3B7A69] py-2.5 text-xs font-semibold text-white shadow transition hover:bg-[#2E6455] active:scale-[0.99]"
        >
          <Play className="h-4 w-4 fill-current" /> Începe Sesiunea de Citit
        </button>
      </div>
    );
  }

  // --- STATE 2: FINISHING (Enter exact page reached & save!) ---
  if (finishing) {
    return (
      <form
        onSubmit={handleConfirmSave}
        className="space-y-3 rounded-[24px] border border-[#3B7A69]/40 bg-[#FFFFFF] p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#3B7A69]">
              Sesiune încheiată · {activeBook.title}
            </div>
            <h4 className="font-display text-sm font-bold text-[#1E2623]">La ce pagină ai ajuns?</h4>
          </div>
          <span className="rounded-full bg-[#3B7A69]/12 px-3 py-1 font-display text-sm font-bold text-[#3B7A69] tabular-nums">
            {durationMin} min
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-[#EFECE4] px-3 py-2 text-center">
            <div className="text-[9px] font-bold uppercase text-[#606B66]">Start</div>
            <div className="font-display text-sm font-bold text-[#606B66] tabular-nums">p. {activeBook.currentPage}</div>
          </div>
          <span className="font-bold text-[#848F8A]">→</span>
          <label className="flex-1">
            <span className="text-[10px] font-bold uppercase text-[#606B66]">Pagina curentă</span>
            <input
              type="number"
              min={activeBook.currentPage + 1}
              max={activeBook.totalPages}
              value={endPage}
              onChange={(e) =>
                setEndPage(
                  Math.min(
                    activeBook.totalPages,
                    Math.max(activeBook.currentPage + 1, Number(e.target.value) || activeBook.currentPage + 1)
                  )
                )
              }
              className="mt-0.5 w-full rounded-xl border border-[#D3CEC2] bg-white px-3 py-1.5 font-display text-base font-bold text-[#1E2623] tabular-nums"
            />
          </label>
        </div>

        {/* Instant +pages quick pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold text-[#606B66]">Rapid:</span>
          {[5, 10, 15, 20, 30].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => setEndPage(Math.min(activeBook.totalPages, activeBook.currentPage + delta))}
              className="rounded-lg bg-[#EFECE4] px-2.5 py-1 text-[11px] font-bold text-[#3B4540] hover:bg-[#E4DFD4] tabular-nums"
            >
              +{delta} pag.
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-[#EBF4EE] px-3 py-2 text-[11px] font-semibold text-[#2D6A4E] tabular-nums">
          Total citit: <strong>+{pagesRead} pagini</strong> în <strong>{durationMin} min</strong> (~{pagesPerHour}{' '}
          pag/oră) · Recompensă: <strong>+{Math.round(pagesRead * 1.5)} XP</strong>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Un gând sau o idee din ce ai citit (opțional)..."
          className="w-full rounded-xl border border-[#D3CEC2] bg-white px-3 py-2 text-xs text-[#1E2623]"
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFinishing(false)}
            className="rounded-xl bg-[#E4DFD4] px-3 py-2.5 text-xs font-bold text-[#606B66]"
          >
            Înapoi
          </button>
          <button
            type="submit"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4E] py-2.5 text-xs font-bold text-white shadow hover:bg-[#2D6A4E]"
          >
            <Check className="h-4 w-4" /> Salvează Sesiunea (+{pagesRead} pag.)
          </button>
        </div>
      </form>
    );
  }

  // --- STATE 3: LIVE RUNNING / PAUSED ---
  return (
    <div className="rounded-2xl border-2 border-[#7FA8C2] bg-gradient-to-br from-[#1C2A35] to-[#162029] p-4 text-[#FFFFFF] shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#9ECAE6]">
          <span
            className={`h-2 w-2 rounded-full ${
              timer.isPaused ? 'bg-[#C78A42]' : 'animate-pulse bg-[#7AD198]'
            }`}
          />
          {timer.isPaused ? 'Lectură în pauză' : 'Citești acum...'}
        </div>
        <span className="text-[11px] font-semibold text-[#C6D5E0]">
          De la pag. {activeBook.currentPage}
        </span>
      </div>

      <div className="mt-1 truncate font-display text-sm font-bold text-[#FFF8EA]">{activeBook.title}</div>

      <div className="my-3 text-center">
        <div className="font-display text-4xl font-bold tracking-wider text-[#E3AA64] tabular-nums">
          {minsDisplay}:{secsDisplay}
        </div>
        <div className="mt-1 text-[11px] text-[#BDD0DE]">
          {elapsedSec >= 15 * 60
            ? 'Ținta zilnică de 15 minute a fost atinsă! ✓'
            : `Țintă zilnică: 15 min (${goalPct}%)`}
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/12">
        <div
          style={{ width: `${Math.max(4, goalPct)}%` }}
          className={`h-full rounded-full transition-all duration-500 ${
            elapsedSec >= 15 * 60 ? 'bg-[#7AD198]' : 'bg-[#3B7A69]'
          }`}
        />
      </div>

      <div className="mt-3.5 flex gap-2">
        <button
          type="button"
          onClick={handleTogglePause}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/12 py-2.5 text-xs font-bold text-white hover:bg-white/20"
        >
          {timer.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {timer.isPaused ? 'Continuă' : 'Pauză'}
        </button>
        <button
          type="button"
          onClick={handleBeginFinish}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4E] py-2.5 text-xs font-bold text-white hover:bg-[#2D6A4E]"
        >
          <Square className="h-3.5 w-3.5 fill-current" /> Termină & Salvează
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-xl bg-white/8 px-2.5 py-2.5 text-[11px] font-semibold text-[#C6B8A6] hover:bg-white/15"
        >
          Anulează
        </button>
      </div>
    </div>
  );
};
