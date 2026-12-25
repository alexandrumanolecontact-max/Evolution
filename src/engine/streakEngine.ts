import type { CronicaState, DailyLog } from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';

export const STREAK_DAYS_PER_REST_PASS = 7;
export const MAX_BANKED_REST_PASSES = 5;

export interface StreakRescueOpportunity {
  /** Missed ISO date that can be rescued (yesterday) */
  date: string;
  /** Streak count that survives if 1 Rest Pass is applied on `date` */
  streakToSave: number;
}

export interface StreakComputation {
  asOfDate: string;
  /** Active consecutive validated days (preserved across Vacation & Rest Pass days) */
  currentStreak: number;
  /** All-time longest consecutive validated streak up to `asOfDate` */
  bestStreak: number;
  /** Whether today (`asOfDate`) is already validated */
  todayValidated: boolean;
  /** Whether today is protected by an active Rest Pass */
  todayRestPassUsed: boolean;
  /** Whether today is in Vacation Mode */
  todayVacation: boolean;
  /** Rest Passes currently available to spend (0..MAX_BANKED_REST_PASSES) */
  availableRestPasses: number;
  /** Maximum Rest Passes that can be banked at once */
  maxRestPasses: number;
  /** Total Rest Passes earned across history (1 per 7 consecutive days) */
  earnedRestPassesTotal: number;
  /** Total Rest Passes spent across history */
  usedRestPassesTotal: number;
  /** Progress inside current 7-day cycle toward the next Rest Pass (0..7) */
  cycleDaysDone: number;
  /** Remaining validated days needed to earn the next +1 Rest Pass (1..7) */
  daysUntilNextPass: number;
  /** True if today just crossed a 7-day milestone (7, 14, 21...) and earned +1 Rest Pass */
  justEarnedPassToday: boolean;
  /** Consecutive unprotected missed days strictly before `asOfDate` */
  missedConsecutiveDays: number;
  /** If yesterday was missed but an earned Rest Pass can save the prior streak! */
  rescueOpportunity: StreakRescueOpportunity | null;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

export function isRestPassDay(log: DailyLog | undefined): boolean {
  return Boolean(log?.restPassUsed && !log?.vacationMode);
}

function isValidatedDay(log: DailyLog | undefined): boolean {
  if (!log || log.vacationMode) return false;
  const completedCount = DAILY_HABITS.filter((h) => log.habits[h.id]).length;
  // Make Time Highlight + healthy sleep (≥7h) also count toward daily validation!
  const highlightBonus = log.highlight?.done ? 1 : 0;
  const sleepBonus = typeof log.sleepHours === 'number' && log.sleepHours >= 7 ? 1 : 0;
  const effectiveScore = completedCount + highlightBonus + sleepBonus;
  return log.planMode === 'B' ? effectiveScore >= 3 : effectiveScore >= 6;
}

interface TimelineEval {
  currentStreak: number;
  bestStreak: number;
  bank: number;
  earnedTotal: number;
  usedTotal: number;
  justEarnedToday: boolean;
  missedConsecutiveDays: number;
}

function evaluateStreakTimeline(
  logsByDate: Record<string, DailyLog>,
  asOfDate: string
): TimelineEval {
  const filteredDates = Object.keys(logsByDate)
    .filter((d) => d <= asOfDate)
    .sort();

  if (filteredDates.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      bank: 0,
      earnedTotal: 0,
      usedTotal: 0,
      justEarnedToday: false,
      missedConsecutiveDays: 0,
    };
  }

  const firstDate = filteredDates[0];
  const spanDays = Math.min(1825, Math.max(0, diffDays(firstDate, asOfDate)));

  let running = 0;
  let bestStreak = 0;
  let bank = 0;
  let earnedTotal = 0;
  let usedTotal = 0;
  let justEarnedToday = false;

  for (let i = 0; i <= spanDays; i++) {
    const d = addDays(firstDate, i);
    const log = logsByDate[d];
    const isToday = d === asOfDate;

    if (log?.vacationMode) {
      // Vacation pauses & preserves streak without consuming Rest Pass or adding streak days
      continue;
    }

    if (isValidatedDay(log)) {
      running++;
      if (running > bestStreak) bestStreak = running;
      if (running % STREAK_DAYS_PER_REST_PASS === 0) {
        earnedTotal++;
        if (bank < MAX_BANKED_REST_PASSES) {
          bank++;
        }
        if (isToday) {
          justEarnedToday = true;
        }
      }
      continue;
    }

    if (log?.restPassUsed) {
      // Rest Pass preserves the streak across this day ("the streak can survive")!
      if (bank > 0) {
        bank--;
      }
      usedTotal++;
      continue;
    }

    if (!isToday) {
      // Unprotected missed past day resets the active streak (earned bank stays intact so user can rescue yesterday!)
      running = 0;
    }
  }

  // Compute missed consecutive unprotected days strictly before `asOfDate`
  let missedConsecutiveDays = 0;
  const todayLog = logsByDate[asOfDate];
  if (!isValidatedDay(todayLog) && !todayLog?.vacationMode && !todayLog?.restPassUsed) {
    for (let i = 1; i <= 14; i++) {
      const d = addDays(asOfDate, -i);
      if (d < firstDate) break;
      const log = logsByDate[d];
      if (log?.vacationMode || log?.restPassUsed) continue;
      if (!isValidatedDay(log)) {
        missedConsecutiveDays++;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak: running,
    bestStreak,
    bank,
    earnedTotal,
    usedTotal,
    justEarnedToday,
    missedConsecutiveDays,
  };
}

/**
 * Deterministic Day Streak & Rest Pass Engine.
 * - Every 7 consecutive validated days earns +1 Rest Pass (up to 5 banked).
 * - Applying a Rest Pass on Today OR retroactively on a missed Yesterday lets the streak survive intact.
 * - Automatically detects when Yesterday was missed and can be rescued with 1 Rest Pass.
 */
export function computeStreakStatus(
  state: CronicaState,
  asOfDate: string
): StreakComputation {
  const base = evaluateStreakTimeline(state.dailyLogs, asOfDate);
  const todayLog = state.dailyLogs[asOfDate];
  const todayValidated = isValidatedDay(todayLog);
  const todayVacation = Boolean(todayLog?.vacationMode);
  const todayRestPassUsed = Boolean(todayLog?.restPassUsed && !todayVacation && !todayValidated);

  // Check if yesterday was missed (unprotected) AND applying 1 Rest Pass on yesterday rescues a live streak!
  let rescueOpportunity: StreakRescueOpportunity | null = null;
  const yesterdayISO = addDays(asOfDate, -1);
  const yesterdayLog = state.dailyLogs[yesterdayISO];
  const yesterdayNeedsRescue =
    !isValidatedDay(yesterdayLog) &&
    !yesterdayLog?.vacationMode &&
    !yesterdayLog?.restPassUsed;

  if (yesterdayNeedsRescue) {
    // Check streak & bank right before yesterday (as of day - 2)
    const dayBeforeYesterdayISO = addDays(asOfDate, -2);
    const prior = evaluateStreakTimeline(state.dailyLogs, dayBeforeYesterdayISO);
    if (prior.currentStreak >= 1 && prior.bank >= 1) {
      // Verify simulated rescue gives a higher streak (and bank stays non-negative)
      const simulatedLogs: Record<string, DailyLog> = {
        ...state.dailyLogs,
        [yesterdayISO]: {
          ...(yesterdayLog || {
            date: yesterdayISO,
            planMode: 'A',
            habits: {},
            waterMl: 0,
            gregerItems: [],
            mealsCompleted: [],
            updatedAt: '',
          }),
          restPassUsed: true,
        },
      };
      const simulated = evaluateStreakTimeline(simulatedLogs, asOfDate);
      if (simulated.currentStreak > base.currentStreak) {
        rescueOpportunity = {
          date: yesterdayISO,
          streakToSave: simulated.currentStreak,
        };
      }
    }
  }

  const remainder = base.currentStreak % STREAK_DAYS_PER_REST_PASS;
  const cycleDaysDone =
    base.justEarnedToday && base.currentStreak > 0
      ? STREAK_DAYS_PER_REST_PASS
      : remainder;
  const daysUntilNextPass =
    remainder === 0 ? STREAK_DAYS_PER_REST_PASS : STREAK_DAYS_PER_REST_PASS - remainder;

  return {
    asOfDate,
    currentStreak: base.currentStreak,
    bestStreak: base.bestStreak,
    todayValidated,
    todayRestPassUsed,
    todayVacation,
    availableRestPasses: base.bank,
    maxRestPasses: MAX_BANKED_REST_PASSES,
    earnedRestPassesTotal: base.earnedTotal,
    usedRestPassesTotal: base.usedTotal,
    cycleDaysDone,
    daysUntilNextPass,
    justEarnedPassToday: base.justEarnedToday,
    missedConsecutiveDays: base.missedConsecutiveDays,
    rescueOpportunity,
  };
}

/**
 * Checks whether a user is allowed to spend 1 Rest Pass on `targetDate` (must have >=1 Rest Pass
 * available at that point in time, and `targetDate` must not already be validated or vacation).
 */
export function canSpendRestPassOnDate(
  state: CronicaState,
  targetDate: string,
  todayISO: string
): { allowed: boolean; reason?: string } {
  if (targetDate > todayISO) {
    return { allowed: false, reason: 'Zi viitoare — doar previzualizare.' };
  }
  const log = state.dailyLogs[targetDate];
  if (log?.vacationMode) {
    return { allowed: false, reason: 'Ziua este deja protejată prin Mod Concediu.' };
  }
  if (isValidatedDay(log)) {
    return { allowed: false, reason: 'Ziua este deja validată — nu ai nevoie de Rest Pass!' };
  }
  if (log?.restPassUsed) {
    return { allowed: true }; // toggling off is always allowed!
  }
  // Check bank right BEFORE targetDate (as of targetDate - 1) AND verify overall bank >= 1
  const prevDayEval = evaluateStreakTimeline(state.dailyLogs, addDays(targetDate, -1));
  const currentEval = evaluateStreakTimeline(state.dailyLogs, todayISO);
  if (prevDayEval.bank < 1 || currentEval.bank < 1) {
    return {
      allowed: false,
      reason: `Ai 0 Rest Pass-uri disponibile — completează 7 zile consecutive pentru a câștiga +1 Rest Pass!`,
    };
  }
  if (prevDayEval.currentStreak < 1) {
    return {
      allowed: false,
      reason: 'Nu ai un streak activ de protejat înaintea acestei zile.',
    };
  }
  return { allowed: true };
}
