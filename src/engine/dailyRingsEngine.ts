import type { CronicaState, DailyLog } from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';
import { addDaysISO, isDaySuccessful } from './cityEngine';

export interface RingMetric {
  id: 'move' | 'nutrition' | 'mind';
  label: string;
  shortLabel: string;
  percent: number; // 0..100+ (can exceed 100 like Apple Watch!)
  clampedPercent: number; // 0..100
  closed: boolean;
  valueLabel: string;
  detailLabel: string;
  colorStart: string;
  colorEnd: string;
  trackColor: string;
}

export interface DailyRingsSummary {
  date: string;
  move: RingMetric;
  nutrition: RingMetric;
  mind: RingMetric;
  vitalityScore: number; // 0..100
  closedCount: number; // 0..3
  isPerfectDay: boolean;
  isDaySuccessful: boolean;
  isVacation: boolean;
  isRestPass: boolean;
  habitsDone: number;
  habitsTotal: number;
}

export interface WeekStripDay {
  date: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
  isVacation: boolean;
  isRestPass: boolean;
  movePct: number;
  nutritionPct: number;
  mindPct: number;
  closedCount: number;
}

const WEEKDAY_INITIALS_RO = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export function computeDailyRings(state: CronicaState, dateISO: string): DailyRingsSummary {
  const log: DailyLog | undefined = state.dailyLogs[dateISO];
  const habits = log?.habits || {};
  const habitsDone = DAILY_HABITS.filter((h) => Boolean(habits[h.id])).length;
  const habitsTotal = DAILY_HABITS.length;

  const dayWorkouts = state.workouts.filter((w) => w.date === dateISO);
  const hasFullWorkout =
    Boolean(habits.workout_cardio) || dayWorkouts.some((w) => w.templateId !== 'back_only');
  const hasBackRoutine =
    Boolean(habits.back_routine) || dayWorkouts.some((w) => w.templateId === 'back_only');
  const hasKneeDrill = (state.profile.tennisKneeState?.recentStabilityLog || []).some(
    (e) => e.date === dateISO
  );
  const isRestDay = (state.profile.workoutProgramState?.restDaysLogged || []).includes(dateISO);
  const stepsCount = log?.stepsCount || 0;
  const stepsKm = log?.stepsKm || 0;
  const hasGoodSteps = stepsCount >= 6500 || stepsKm >= 5;

  // --- RING 1: MIȘCARE & CORP (Apple Fitness Red/Coral) ---
  let moveRaw = 0;
  if (hasBackRoutine) moveRaw += 40;
  if (hasFullWorkout) moveRaw += 60;
  else if (isRestDay) moveRaw += 45; // Active recovery rest day still lets you close the ring cleanly!
  if (hasKneeDrill) moveRaw += 25;
  if (hasGoodSteps) moveRaw += 20;
  else if (stepsCount >= 3000 || stepsKm >= 2.5) moveRaw += 10;

  const moveParts: string[] = [];
  if (hasFullWorkout) moveParts.push('Sală ✓');
  else if (isRestDay) moveParts.push('Zi odihnă');
  if (hasBackRoutine) moveParts.push('Spate ✓');
  if (hasKneeDrill) moveParts.push('Rotulă ✓');
  if (stepsCount > 0) moveParts.push(`${stepsCount.toLocaleString('ro-RO')} pași`);

  const move: RingMetric = {
    id: 'move',
    label: 'Mișcare & Corp',
    shortLabel: 'Mișcare',
    percent: Math.round(moveRaw),
    clampedPercent: Math.min(100, Math.round(moveRaw)),
    closed: moveRaw >= 100,
    valueLabel:
      hasFullWorkout && hasBackRoutine
        ? 'Complet'
        : hasFullWorkout
          ? 'Antrenament ✓'
          : hasBackRoutine
            ? 'Rutină Spate'
            : isRestDay
              ? 'Recuperare'
              : '0% Azi',
    detailLabel: moveParts.length > 0 ? moveParts.join(' · ') : 'Antrenament + 10 min Spate',
    colorStart: '#C96E5B',
    colorEnd: '#DE8877',
    trackColor: 'rgba(250, 17, 79, 0.16)',
  };

  // --- RING 2: NUTRIȚIE & APĂ (Apple Health Green) ---
  const waterMl = log?.waterMl || 0;
  const mealsCount = (log?.mealsCompleted || []).length;
  const gregerCount = (log?.gregerItems || []).length;
  const waterScore = Math.min(40, (waterMl / 2000) * 40);
  const mealsScore = Math.min(35, (mealsCount / 4) * 35);
  const rulesScore =
    (habits.menu_respected ? 15 : 0) +
    (habits.no_junk ? 10 : 0) +
    Math.min(12, gregerCount * 3);
  const nutritionRaw = waterScore + mealsScore + rulesScore;

  const nutrition: RingMetric = {
    id: 'nutrition',
    label: 'Nutriție & Apă',
    shortLabel: 'Nutriție',
    percent: Math.round(nutritionRaw),
    clampedPercent: Math.min(100, Math.round(nutritionRaw)),
    closed: nutritionRaw >= 100,
    valueLabel: `${(waterMl / 1000).toFixed(1)}L · ${mealsCount}/4`,
    detailLabel: `${waterMl} ml apă · ${mealsCount}/4 mese${habits.no_junk ? ' · 0 junk ✓' : ''}`,
    colorStart: '#4E9671',
    colorEnd: '#8CEB34',
    trackColor: 'rgba(48, 209, 88, 0.16)',
  };

  // --- RING 3: MINTE & DISCIPLINĂ (Apple System Blue / Cyan) ---
  const dayReadingPages = state.readingSessions
    .filter((r) => r.date === dateISO)
    .reduce((s, r) => s + r.pagesRead, 0);
  const dayDeepWorkMin = state.deepWorkSessions
    .filter((d) => d.date === dateISO)
    .reduce((s, d) => s + d.durationMin, 0);

  let mindRaw = 0;
  if (log?.planMode === 'B') {
    // Plan B hard-day scaling: hitting 3 habits closes the discipline ring cleanly
    mindRaw = (habitsDone / 3) * 100;
  } else {
    if (habits.airplane_morning) mindRaw += 18;
    if (habits.deep_work || dayDeepWorkMin >= 180) mindRaw += 26;
    else if (dayDeepWorkMin > 0) mindRaw += Math.round((dayDeepWorkMin / 180) * 26);
    if (habits.reading_15min || dayReadingPages >= 5) mindRaw += 22;
    if (habits.phone_away_evening) mindRaw += 14;
    if (habits.evening_skincare) mindRaw += 10;
    if (typeof log?.sleepHours === 'number' && log.sleepHours >= 7) mindRaw += 15;
    if (
      typeof log?.moodScore === 'number' ||
      typeof log?.energyScore === 'number' ||
      typeof log?.backPainScore === 'number'
    ) {
      mindRaw += 8;
    }
  }

  const mindParts: string[] = [`${habitsDone}/${habitsTotal} obiceiuri`];
  if (dayDeepWorkMin > 0) mindParts.push(`${(dayDeepWorkMin / 60).toFixed(1)}h/3h lucru`);
  if (dayReadingPages > 0) mindParts.push(`${dayReadingPages} pag`);
  if (log?.sleepHours) mindParts.push(`${log.sleepHours}h somn`);

  const mind: RingMetric = {
    id: 'mind',
    label: 'Minte & Rutină',
    shortLabel: 'Rutină',
    percent: Math.round(mindRaw),
    clampedPercent: Math.min(100, Math.round(mindRaw)),
    closed: mindRaw >= 100,
    valueLabel: `${habitsDone}/${habitsTotal}`,
    detailLabel: mindParts.join(' · '),
    colorStart: '#3B7A69',
    colorEnd: '#4C8FA6',
    trackColor: 'rgba(0, 122, 255, 0.16)',
  };

  const vitalityScore = Math.round(
    (move.clampedPercent * 0.34 + nutrition.clampedPercent * 0.33 + mind.clampedPercent * 0.33)
  );
  const closedCount = (move.closed ? 1 : 0) + (nutrition.closed ? 1 : 0) + (mind.closed ? 1 : 0);

  return {
    date: dateISO,
    move,
    nutrition,
    mind,
    vitalityScore,
    closedCount,
    isPerfectDay: closedCount === 3,
    isDaySuccessful: isDaySuccessful(log),
    isVacation: Boolean(log?.vacationMode),
    isRestPass: Boolean(log?.restPassUsed && !log?.vacationMode),
    habitsDone,
    habitsTotal,
  };
}

/**
 * Builds the 7-day Monday → Sunday week strip containing `referenceISO`,
 * showing Apple Fitness-style miniature 3-ring progress for every day.
 */
export function computeWeekRingsStrip(
  state: CronicaState,
  referenceISO: string,
  todayISO: string
): WeekStripDay[] {
  const [y, m, d] = referenceISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const mondayISO = addDaysISO(referenceISO, offsetToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(mondayISO, i);
    const [cy, cm, cd] = date.split('-').map(Number);
    const cdt = new Date(Date.UTC(cy, (cm || 1) - 1, cd || 1, 12, 0, 0));
    const isFuture = date > todayISO;
    const rawLog = state.dailyLogs[date];
    const summary = isFuture ? null : computeDailyRings(state, date);
    return {
      date,
      weekdayShort: WEEKDAY_INITIALS_RO[cdt.getUTCDay()],
      dayNumber: cd || 1,
      isToday: date === todayISO,
      isFuture,
      isVacation: Boolean(rawLog?.vacationMode),
      isRestPass: Boolean(rawLog?.restPassUsed && !rawLog?.vacationMode),
      movePct: summary?.move.clampedPercent || 0,
      nutritionPct: summary?.nutrition.clampedPercent || 0,
      mindPct: summary?.mind.clampedPercent || 0,
      closedCount: summary?.closedCount || 0,
    };
  });
}
