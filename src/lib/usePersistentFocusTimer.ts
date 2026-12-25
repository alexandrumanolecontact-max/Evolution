import { useCallback, useEffect, useState } from 'react';
import { playGentleChime } from './chime';

const STORAGE_KEY = 'cronica_persistent_focus_timer_v1';
const SYNC_EVENT = 'cronica-focus-timer-sync';

export interface PersistentFocusTimerState {
  running: boolean;
  mode: 'laser' | 'work';
  label: string;
  totalSec: number;
  /** Wall-clock timestamp (ms) when current countdown segment started */
  startedAtMs: number | null;
  /** Remaining seconds stored when paused or when starting the current segment */
  baseRemainingSec: number;
}

const DEFAULT_STATE: PersistentFocusTimerState = {
  running: false,
  mode: 'work',
  label: '',
  totalSec: 0,
  startedAtMs: null,
  baseRemainingSec: 0,
};

function readStoredTimer(): PersistentFocusTimerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistentFocusTimerState>;
    if (!parsed || typeof parsed.totalSec !== 'number') return DEFAULT_STATE;
    return {
      running: Boolean(parsed.running),
      mode: parsed.mode === 'laser' ? 'laser' : 'work',
      label: typeof parsed.label === 'string' ? parsed.label : '',
      totalSec: Math.max(0, Math.round(parsed.totalSec)),
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
      baseRemainingSec: Math.max(0, Math.round(parsed.baseRemainingSec || 0)),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeStoredTimer(next: PersistentFocusTimerState) {
  try {
    if (!next.running && next.baseRemainingSec <= 0) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

function computeRemainingSec(s: PersistentFocusTimerState, nowMs: number): number {
  if (!s.running || !s.startedAtMs) return Math.max(0, s.baseRemainingSec);
  const elapsed = Math.floor((nowMs - s.startedAtMs) / 1000);
  return Math.max(0, s.baseRemainingSec - Math.max(0, elapsed));
}

/**
 * Shared wall-clock focus timer persisted in localStorage so Make Time Laser Focus
 * and the 3h Work Timer stay 100% synced and survive tab switches or page reloads!
 */
export function usePersistentFocusTimer() {
  const [timer, setTimer] = useState<PersistentFocusTimerState>(() => readStoredTimer());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const onSync = () => {
      setTimer(readStoredTimer());
      setNowMs(Date.now());
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const secondsLeft = computeRemainingSec(timer, nowMs);
  const elapsedSec = Math.max(0, timer.totalSec - secondsLeft);
  const isActive = timer.totalSec > 0 && (timer.running || secondsLeft > 0);

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const rem = computeRemainingSec(timer, now);
      if (rem <= 0) {
        const finished: PersistentFocusTimerState = {
          ...timer,
          running: false,
          startedAtMs: null,
          baseRemainingSec: 0,
        };
        writeStoredTimer(finished);
        setTimer(finished);
        playGentleChime('complete');
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  const start = useCallback((durationMin: number, mode: 'laser' | 'work', label: string) => {
    const sec = Math.max(60, Math.round(durationMin * 60));
    const next: PersistentFocusTimerState = {
      running: true,
      mode,
      label,
      totalSec: sec,
      startedAtMs: Date.now(),
      baseRemainingSec: sec,
    };
    writeStoredTimer(next);
    setTimer(next);
    setNowMs(Date.now());
    playGentleChime('step');
  }, []);

  const togglePause = useCallback(() => {
    const cur = readStoredTimer();
    if (cur.running) {
      const rem = computeRemainingSec(cur, Date.now());
      const next: PersistentFocusTimerState = {
        ...cur,
        running: false,
        startedAtMs: null,
        baseRemainingSec: rem,
      };
      writeStoredTimer(next);
      setTimer(next);
    } else if (cur.baseRemainingSec > 0) {
      const next: PersistentFocusTimerState = {
        ...cur,
        running: true,
        startedAtMs: Date.now(),
      };
      writeStoredTimer(next);
      setTimer(next);
      setNowMs(Date.now());
    }
  }, []);

  const reset = useCallback(() => {
    writeStoredTimer(DEFAULT_STATE);
    setTimer(DEFAULT_STATE);
  }, []);

  return {
    running: timer.running,
    mode: timer.mode,
    label: timer.label,
    totalSec: timer.totalSec,
    secondsLeft,
    elapsedSec,
    isActive,
    start,
    togglePause,
    reset,
  };
}
