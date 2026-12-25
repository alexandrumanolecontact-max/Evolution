import type {
  CronicaState,
  DailyHighlight,
  MakeTimeReason,
  MakeTimeState,
  WeeklyFocusPlan,
} from '../types/cronica';
import { addDaysISO, getDayOfWeekRo } from './cityEngine';

export interface MakeTimeReasonMeta {
  id: MakeTimeReason;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  activePillClass: string;
  accentHex: string;
}

export const MAKE_TIME_REASONS: MakeTimeReasonMeta[] = [
  {
    id: 'urgency',
    label: 'Urgență',
    shortLabel: 'Urgență',
    description: 'Cel mai important lucru care trebuie rezolvat azi',
    badgeClass:
      'bg-[#E06D53]/16 text-[#B84A32] dark:bg-[#F58C73]/20 dark:text-[#FFA590]',
    activePillClass:
      'bg-gradient-to-r from-[#E06D53] to-[#EE8669] text-white shadow-[0_4px_12px_rgba(224,109,83,0.34)]',
    accentHex: '#E06D53',
  },
  {
    id: 'satisfaction',
    label: 'Satisfacție',
    shortLabel: 'Satisfacție',
    description: 'Lucrul care îți aduce cea mai mare mulțumire diseară',
    badgeClass:
      'bg-[#2E856E]/15 text-[#1E6C57] dark:bg-[#52D1AA]/20 dark:text-[#86ECD0]',
    activePillClass:
      'bg-gradient-to-r from-[#269477] to-[#34B489] text-white shadow-[0_4px_12px_rgba(46,133,110,0.36)]',
    accentHex: '#2E856E',
  },
  {
    id: 'joy',
    label: 'Bucurie',
    shortLabel: 'Bucurie',
    description: 'Ceva ce abia aștepți să faci și te încarcă de energie',
    badgeClass:
      'bg-[#E09132]/16 text-[#A86515] dark:bg-[#F7B259]/20 dark:text-[#FFC878]',
    activePillClass:
      'bg-gradient-to-r from-[#D88725] to-[#F0AE4A] text-white shadow-[0_4px_12px_rgba(224,145,50,0.35)]',
    accentHex: '#E09132',
  },
];

export function getMakeTimeReasonMeta(reason?: MakeTimeReason): MakeTimeReasonMeta {
  return (
    MAKE_TIME_REASONS.find((r) => r.id === reason) || MAKE_TIME_REASONS[1] // default 'satisfaction'
  );
}

const SHORT_MONTHS_RO = [
  'Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun',
  'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Returns the Monday ISO date (YYYY-MM-DD) for the week containing `dateISO`.
 * Uses Europe/Bucharest calendar math via `getDayOfWeekRo` (1=Luni..7=Duminică).
 */
export function getWeekStartISO(dateISO: string): string {
  const dow = getDayOfWeekRo(dateISO); // 1=Luni .. 7=Duminică
  return addDaysISO(dateISO, -(dow - 1));
}

export function getWeekEndISO(weekStartISO: string): string {
  return addDaysISO(weekStartISO, 6);
}

export function isMondayISO(dateISO: string): boolean {
  return getDayOfWeekRo(dateISO) === 1;
}

export function isSundayISO(dateISO: string): boolean {
  return getDayOfWeekRo(dateISO) === 7;
}

export function formatWeekRangeRo(weekStartISO: string): string {
  const weekEndISO = getWeekEndISO(weekStartISO);
  const [sy, sm, sd] = weekStartISO.split('-').map(Number);
  const [ey, em, ed] = weekEndISO.split('-').map(Number);
  const smLabel = SHORT_MONTHS_RO[(sm || 1) - 1] || '';
  const emLabel = SHORT_MONTHS_RO[(em || 1) - 1] || '';
  if (sm === em && sy === ey) {
    return `${sd}–${ed} ${smLabel} ${sy}`;
  }
  if (sy === ey) {
    return `${sd} ${smLabel} – ${ed} ${emLabel} ${sy}`;
  }
  return `${sd} ${smLabel} ${sy} – ${ed} ${emLabel} ${ey}`;
}

export function resolveMakeTimeState(raw?: MakeTimeState | null): MakeTimeState {
  if (!raw || typeof raw !== 'object' || !raw.weeklyPlans || typeof raw.weeklyPlans !== 'object') {
    return { weeklyPlans: {} };
  }
  return {
    weeklyPlans: { ...raw.weeklyPlans },
  };
}

export function getWeeklyPlanForDate(state: CronicaState, dateISO: string): {
  weekStartISO: string;
  weekEndISO: string;
  rangeLabel: string;
  plan: WeeklyFocusPlan | null;
} {
  const weekStartISO = getWeekStartISO(dateISO);
  const weekEndISO = getWeekEndISO(weekStartISO);
  const mt = resolveMakeTimeState(state.profile.makeTimeState);
  return {
    weekStartISO,
    weekEndISO,
    rangeLabel: formatWeekRangeRo(weekStartISO),
    plan: mt.weeklyPlans[weekStartISO] || null,
  };
}

export interface MakeTimeHighlightHistoryItem {
  date: string;
  highlight: DailyHighlight;
}

export interface MakeTimeAnalytics {
  totalHighlightsSet: number;
  totalHighlightsCompleted: number;
  completionRatePct: number;
  highlightStreak: number;
  reasonCounts: Record<MakeTimeReason, number>;
  totalWeeklyObjectives: number;
  completedWeeklyObjectives: number;
  weeklyCompletionPct: number;
  weeksPlannedCount: number;
  recentHighlights: MakeTimeHighlightHistoryItem[];
  recentWeeks: WeeklyFocusPlan[];
}

export function computeMakeTimeAnalytics(
  state: CronicaState,
  todayISO: string
): MakeTimeAnalytics {
  const reasonCounts: Record<MakeTimeReason, number> = {
    urgency: 0,
    satisfaction: 0,
    joy: 0,
  };

  const highlightEntries: MakeTimeHighlightHistoryItem[] = [];
  for (const log of Object.values(state.dailyLogs)) {
    if (log.date > todayISO) continue;
    if (log.highlight && log.highlight.title.trim()) {
      highlightEntries.push({ date: log.date, highlight: log.highlight });
      const r = log.highlight.reason || 'satisfaction';
      reasonCounts[r] = (reasonCounts[r] || 0) + 1;
    }
  }
  highlightEntries.sort((a, b) => b.date.localeCompare(a.date));

  const totalHighlightsSet = highlightEntries.length;
  const totalHighlightsCompleted = highlightEntries.filter((e) => e.highlight.done).length;
  const completionRatePct =
    totalHighlightsSet > 0
      ? Math.round((totalHighlightsCompleted / totalHighlightsSet) * 100)
      : 0;

  // Compute consecutive Highlight completion streak ending today (or yesterday if today not finished yet).
  // Vacation days preserve the streak without breaking it!
  let highlightStreak = 0;
  let cursor = todayISO;
  const todayLog = state.dailyLogs[todayISO];
  const todayDone = Boolean(todayLog?.highlight?.done);
  if (!todayDone && !todayLog?.vacationMode && !todayLog?.restPassUsed) {
    cursor = addDaysISO(todayISO, -1);
  }
  for (let i = 0; i < 365; i++) {
    const log = state.dailyLogs[cursor];
    if (log?.highlight?.done) {
      highlightStreak++;
      cursor = addDaysISO(cursor, -1);
    } else if (log?.vacationMode || log?.restPassUsed) {
      cursor = addDaysISO(cursor, -1);
    } else {
      break;
    }
  }

  const mt = resolveMakeTimeState(state.profile.makeTimeState);
  const currentWeekStart = getWeekStartISO(todayISO);
  const allWeeks = Object.values(mt.weeklyPlans)
    .filter((w) => w.weekStartISO <= currentWeekStart && (w.objectives.length > 0 || w.theme?.trim()))
    .sort((a, b) => b.weekStartISO.localeCompare(a.weekStartISO));

  let totalWeeklyObjectives = 0;
  let completedWeeklyObjectives = 0;
  for (const w of allWeeks) {
    totalWeeklyObjectives += w.objectives.length;
    completedWeeklyObjectives += w.objectives.filter((o) => o.done).length;
  }

  const weeklyCompletionPct =
    totalWeeklyObjectives > 0
      ? Math.round((completedWeeklyObjectives / totalWeeklyObjectives) * 100)
      : 0;

  return {
    totalHighlightsSet,
    totalHighlightsCompleted,
    completionRatePct,
    highlightStreak,
    reasonCounts,
    totalWeeklyObjectives,
    completedWeeklyObjectives,
    weeklyCompletionPct,
    weeksPlannedCount: allWeeks.length,
    recentHighlights: highlightEntries.slice(0, 14),
    recentWeeks: allWeeks.slice(0, 8),
  };
}
