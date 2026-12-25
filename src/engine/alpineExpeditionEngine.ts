import type { CronicaState, DailyLog } from '../types/cronica';
import { addDaysISO, isDaySuccessful } from './cityEngine';
import { computeDailyRings } from './dailyRingsEngine';

export type AlpineNodeKind =
  | 'upcoming'
  | 'trailhead'
  | 'climb'
  | 'strong'
  | 'summit_stride'
  | 'campfire'
  | 'vacation'
  | 'rest_pass';

export interface MonthlyPeakConfig {
  monthIndex: number; // 0..11
  monthShort: string;
  monthFull: string;
  peakName: string;
  tagline: string;
  /** Target summit elevation displayed for this monthly peak (meters) */
  summitElevationM: number;
  /** Seasonal Alto's Odyssey / Firewatch color palette */
  palette: {
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    auroraPrimary: string;
    auroraSecondary: string;
    ridgeFar: string;
    ridgeMid: string;
    ridgeNear: string;
    pineColor: string;
    trailGlow: string;
    accentHex: string;
    hasSnowCaps: boolean;
  };
}

export const MONTHLY_PEAKS_2027: MonthlyPeakConfig[] = [
  {
    monthIndex: 0,
    monthShort: 'Ian',
    monthFull: 'Ianuarie',
    peakName: 'Vârful Fundației',
    tagline: 'Aer rece de iarnă, primii pași pe zăpadă proaspătă',
    summitElevationM: 2100,
    palette: {
      skyTop: '#07111F',
      skyMid: '#0E243B',
      skyHorizon: '#1D4359',
      auroraPrimary: '#4EE6B8',
      auroraSecondary: '#59CCF0',
      ridgeFar: '#16354D',
      ridgeMid: '#10293E',
      ridgeNear: '#0A1C2C',
      pineColor: '#06121D',
      trailGlow: '#7CE8C4',
      accentHex: '#59CCF0',
      hasSnowCaps: true,
    },
  },
  {
    monthIndex: 1,
    monthShort: 'Feb',
    monthFull: 'Februarie',
    peakName: 'Creasta Răbdării',
    tagline: 'Crepuscul ametist și pași liniștiți pe creastă',
    summitElevationM: 2450,
    palette: {
      skyTop: '#0B0F24',
      skyMid: '#1B1D42',
      skyHorizon: '#352C5A',
      auroraPrimary: '#A59BF5',
      auroraSecondary: '#5CE0C2',
      ridgeFar: '#27244C',
      ridgeMid: '#1B1A3B',
      ridgeNear: '#111229',
      pineColor: '#090B1A',
      trailGlow: '#C6BEFF',
      accentHex: '#A59BF5',
      hasSnowCaps: true,
    },
  },
  {
    monthIndex: 2,
    monthShort: 'Mar',
    monthFull: 'Martie',
    peakName: 'Colțul Primăverii',
    tagline: 'Dezgheț pe poteci și lumină coral la orizont',
    summitElevationM: 2700,
    palette: {
      skyTop: '#091522',
      skyMid: '#142B3E',
      skyHorizon: '#42394D',
      auroraPrimary: '#5EE09A',
      auroraSecondary: '#F59A7E',
      ridgeFar: '#23384C',
      ridgeMid: '#162838',
      ridgeNear: '#0D1C28',
      pineColor: '#07121A',
      trailGlow: '#F5B482',
      accentHex: '#F59A7E',
      hasSnowCaps: true,
    },
  },
  {
    monthIndex: 3,
    monthShort: 'Apr',
    monthFull: 'Aprilie',
    peakName: 'Piatra Clarității',
    tagline: 'Păduri de pini umezite de rouă și cer limpede',
    summitElevationM: 2950,
    palette: {
      skyTop: '#071420',
      skyMid: '#0F2E3E',
      skyHorizon: '#1F515B',
      auroraPrimary: '#5EE09A',
      auroraSecondary: '#7AD9F5',
      ridgeFar: '#163D49',
      ridgeMid: '#0F2E3A',
      ridgeNear: '#091F28',
      pineColor: '#05141B',
      trailGlow: '#7AF0B4',
      accentHex: '#5EE09A',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 4,
    monthShort: 'Mai',
    monthFull: 'Mai',
    peakName: 'Vârful Curajului',
    tagline: 'Apus cald de chihlimbar peste pădurile de brad',
    summitElevationM: 3200,
    palette: {
      skyTop: '#141024',
      skyMid: '#31203B',
      skyHorizon: '#6B3B44',
      auroraPrimary: '#F7B259',
      auroraSecondary: '#F07D6B',
      ridgeFar: '#3B253A',
      ridgeMid: '#261A2E',
      ridgeNear: '#171121',
      pineColor: '#0D0914',
      trailGlow: '#FFC978',
      accentHex: '#F7B259',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 5,
    monthShort: 'Iun',
    monthFull: 'Iunie',
    peakName: 'Șaua Prezenței',
    tagline: 'Nopți senine de vară și brize alpine calme',
    summitElevationM: 3500,
    palette: {
      skyTop: '#071326',
      skyMid: '#102B4A',
      skyHorizon: '#1D4D6B',
      auroraPrimary: '#59CCF0',
      auroraSecondary: '#66E6B2',
      ridgeFar: '#183C5C',
      ridgeMid: '#102B44',
      ridgeNear: '#091C30',
      pineColor: '#05111E',
      trailGlow: '#7EE4FF',
      accentHex: '#59CCF0',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 6,
    monthShort: 'Iul',
    monthFull: 'Iulie',
    peakName: 'Creasta Caracterului',
    tagline: 'Siluete Firewatch în amurg arămiu și focuri de veghe',
    summitElevationM: 3850,
    palette: {
      skyTop: '#171022',
      skyMid: '#3B2335',
      skyHorizon: '#85443C',
      auroraPrimary: '#FF9E68',
      auroraSecondary: '#FFD07A',
      ridgeFar: '#4C2A35',
      ridgeMid: '#301C29',
      ridgeNear: '#1C121D',
      pineColor: '#100912',
      trailGlow: '#FFB870',
      accentHex: '#FF9E68',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 7,
    monthShort: 'Aug',
    monthFull: 'August',
    peakName: 'Culmea Echilibrului',
    tagline: 'Ploaie de perseide peste crestele calde de august',
    summitElevationM: 4150,
    palette: {
      skyTop: '#0A1424',
      skyMid: '#1A2D42',
      skyHorizon: '#4A434B',
      auroraPrimary: '#F7C266',
      auroraSecondary: '#59CCF0',
      ridgeFar: '#27384A',
      ridgeMid: '#192736',
      ridgeNear: '#0E1924',
      pineColor: '#070E16',
      trailGlow: '#FFD985',
      accentHex: '#F7C266',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 8,
    monthShort: 'Sep',
    monthFull: 'Septembrie',
    peakName: 'Vârful Meșteșugului',
    tagline: 'Ceață aurie de toamnă și aer tare de munte',
    summitElevationM: 4450,
    palette: {
      skyTop: '#121322',
      skyMid: '#28263E',
      skyHorizon: '#5D4446',
      auroraPrimary: '#F0AE4A',
      auroraSecondary: '#52D1AA',
      ridgeFar: '#362D3F',
      ridgeMid: '#241F30',
      ridgeNear: '#151422',
      pineColor: '#0B0B14',
      trailGlow: '#F7C66E',
      accentHex: '#F0AE4A',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 9,
    monthShort: 'Oct',
    monthFull: 'Octombrie',
    peakName: 'Turnul Rezilienței',
    tagline: 'Vânt rece pe creastă, cabane calde în vale',
    summitElevationM: 4800,
    palette: {
      skyTop: '#140E20',
      skyMid: '#2E1C38',
      skyHorizon: '#633247',
      auroraPrimary: '#F08D76',
      auroraSecondary: '#B29DF5',
      ridgeFar: '#3A213C',
      ridgeMid: '#25172C',
      ridgeNear: '#160F1E',
      pineColor: '#0B0812',
      trailGlow: '#FFA78D',
      accentHex: '#F08D76',
      hasSnowCaps: true,
    },
  },
  {
    monthIndex: 10,
    monthShort: 'Nov',
    monthFull: 'Noiembrie',
    peakName: 'Pasul Profunzimii',
    tagline: 'Liniște adâncă sub bolta de iarnă timpurie',
    summitElevationM: 5200,
    palette: {
      skyTop: '#070F1C',
      skyMid: '#122238',
      skyHorizon: '#233B54',
      auroraPrimary: '#52D1AA',
      auroraSecondary: '#9E96EB',
      ridgeFar: '#1B314A',
      ridgeMid: '#112338',
      ridgeNear: '#0A1626',
      pineColor: '#050C16',
      trailGlow: '#7EE8C8',
      accentHex: '#52D1AA',
      hasSnowCaps: true,
    },
  },
  {
    monthIndex: 11,
    monthShort: 'Dec',
    monthFull: 'Decembrie',
    peakName: 'Vârful Recoltei 2027',
    tagline: 'Auroră deplină peste zăpada ultimului vârf al anului',
    summitElevationM: 5600,
    palette: {
      skyTop: '#06101E',
      skyMid: '#0F263D',
      skyHorizon: '#284A5E',
      auroraPrimary: '#63E8B4',
      auroraSecondary: '#FFD573',
      ridgeFar: '#193952',
      ridgeMid: '#11293E',
      ridgeNear: '#091A2B',
      pineColor: '#040F1A',
      trailGlow: '#FFE08A',
      accentHex: '#FFD573',
      hasSnowCaps: true,
    },
  },
];

export interface AltitudeBenchmark {
  id: string;
  name: string;
  region: string;
  meters: number;
}

export const ALTITUDE_BENCHMARKS: AltitudeBenchmark[] = [
  { id: 'base', name: 'Tabăra de Bază', region: 'Start', meters: 0 },
  { id: 'toaca', name: 'Vf. Toaca', region: 'Ceahlău', meters: 1907 },
  { id: 'moldoveanu', name: 'Vf. Moldoveanu', region: 'Carpați', meters: 2544 },
  { id: 'montblanc', name: 'Mont Blanc', region: 'Alpi', meters: 4808 },
  { id: 'kilimanjaro', name: 'Kilimanjaro', region: 'Africa', meters: 5895 },
  { id: 'everest', name: 'Vf. Everest', region: 'Himalaya', meters: 8848 },
  { id: 'clouds', name: 'Creasta Norilor', region: '6 Luni', meters: 15000 },
  { id: 'expedition', name: 'Expediția 2027', region: '12 Vârfuri', meters: 30000 },
];

export interface AlpineTrailWaypoint {
  date: string;
  dayNumber: number;
  weekdayShort: string;
  labelRo: string;
  isToday: boolean;
  isActiveSelected: boolean;
  isFuture: boolean;
  isVacation: boolean;
  isRestPass: boolean;
  isValidated: boolean;
  /** True when this day hit a 7-day consecutive streak milestone (7, 14, 21, 28...) */
  isCampfireMilestone: boolean;
  streakCountAtDay: number;
  altitudeGainM: number;
  cumulativeMonthMeters: number;
  score: number;
  habitsDone: number;
  habitsTotal: number;
  waterMl: number;
  mealsDone: number;
  workMinutes: number;
  hasWorkout: boolean;
  highlightDone: boolean;
  kind: AlpineNodeKind;
  kindLabel: string;
  /** Normalized SVG coordinates on the 640x260 alpine slope */
  x: number;
  y: number;
}

export interface MonthlyPeakSummary {
  monthKey: string; // YYYY-MM
  year: number;
  config: MonthlyPeakConfig;
  climbedMeters: number;
  targetMeters: number;
  progressPct: number; // 0..100
  conquered: boolean;
  validatedDays: number;
  vacationDays: number;
  restPassDays: number;
  campfiresCount: number;
  isCurrentMonth: boolean;
  isFutureMonth: boolean;
}

export interface AlpineExpeditionData {
  monthKey: string;
  year: number;
  peak: MonthlyPeakConfig;
  waypoints: AlpineTrailWaypoint[];
  /** Live hiker marker coordinates along the trail */
  hikerX: number;
  hikerY: number;
  hikerMode: 'climbing' | 'vacation_tent' | 'rest_pass_cabin' | 'camp_ready' | 'summit_reached';
  /** Active month progress */
  monthMeters: number;
  monthTargetMeters: number;
  monthProgressPct: number;
  monthValidatedDays: number;
  monthCampfires: number;
  monthConquered: boolean;
  /** Today / selected day snapshot */
  todayWaypoint: AlpineTrailWaypoint | null;
  todayGainM: number;
  /** Cumulative year / all-time stats */
  totalYearMeters: number;
  totalAllTimeMeters: number;
  totalCampfiresAllTime: number;
  conqueredPeaksCount: number;
  /** Real-world mountain benchmark progression */
  currentBenchmark: AltitudeBenchmark;
  nextBenchmark: AltitudeBenchmark | null;
  benchmarkProgressPct: number;
  metersToNextBenchmark: number;
  /** 12 monthly peaks for the selected year */
  yearPeaks: MonthlyPeakSummary[];
}

const WEEKDAYS_RO = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'];
const MONTHS_SHORT_RO = [
  'ian',
  'feb',
  'mar',
  'apr',
  'mai',
  'iun',
  'iul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

function formatDateRo(iso: string): {
  dayNumber: number;
  weekdayShort: string;
  labelRo: string;
} {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12));
  const wd = WEEKDAYS_RO[dt.getUTCDay()] || 'Zi';
  const monthName = MONTHS_SHORT_RO[(m || 1) - 1] || '';
  return {
    dayNumber: d || 1,
    weekdayShort: wd,
    labelRo: `${wd}, ${d} ${monthName}`,
  };
}

/**
 * Computes how many vertical meters the user climbed on a single day from real activity.
 */
export function computeDayAltitudeGainM(state: CronicaState, date: string): {
  meters: number;
  validated: boolean;
  isVacation: boolean;
  isRestPass: boolean;
  score: number;
  habitsDone: number;
  habitsTotal: number;
  waterMl: number;
  mealsDone: number;
  workMinutes: number;
  hasWorkout: boolean;
  highlightDone: boolean;
} {
  const log: DailyLog | undefined = state.dailyLogs[date];
  const rings = computeDailyRings(state, date);
  const isVacation = Boolean(log?.vacationMode);
  const isRestPass = Boolean(log?.restPassUsed && !isVacation);
  const validated = isDaySuccessful(log);
  const waterMl = log?.waterMl || 0;
  const mealsDone = (log?.mealsCompleted || []).length;
  const workMinutes = state.deepWorkSessions
    .filter((s) => s.date === date)
    .reduce((sum, s) => sum + s.durationMin, 0);
  const hasWorkout =
    Boolean(log?.habits?.workout_cardio) ||
    state.workouts.some((w) => w.date === date && w.templateId !== 'back_only');
  const hasBack =
    Boolean(log?.habits?.back_routine) ||
    state.workouts.some((w) => w.date === date && w.templateId === 'back_only');
  const highlightDone = Boolean(log?.highlight?.done);

  let meters = 0;
  if (!isVacation) {
    meters += rings.habitsDone * 12;
    if (validated) meters += 45;
    if (hasWorkout) meters += 55;
    if (hasBack) meters += 20;
    if (highlightDone) meters += 40;
    if (waterMl >= 2250) meters += 20;
    else if (waterMl >= 1000) meters += 8;
    if (workMinutes > 0) meters += Math.min(60, Math.round((workMinutes / 30) * 10));
    const hasReading =
      Boolean(log?.habits?.reading_15min) ||
      state.readingSessions.some((r) => r.date === date && r.pagesRead > 0);
    if (hasReading) meters += 20;
  }

  return {
    meters: Math.round(meters),
    validated,
    isVacation,
    isRestPass,
    score: rings.vitalityScore,
    habitsDone: rings.habitsDone,
    habitsTotal: rings.habitsTotal,
    waterMl,
    mealsDone,
    workMinutes,
    hasWorkout,
    highlightDone,
  };
}

/**
 * Evaluates consecutive streak counts across all logged dates up to `asOfDate`,
 * so we know the exact dates where a 7-day Campfire ignited (streak = 7, 14, 21, ...).
 */
function buildStreakAtDateMap(
  logsByDate: Record<string, DailyLog>,
  upToDate: string
): Map<string, { streak: number; isCampfire: boolean }> {
  const result = new Map<string, { streak: number; isCampfire: boolean }>();
  const dates = Object.keys(logsByDate)
    .filter((d) => d <= upToDate)
    .sort();
  if (dates.length === 0) return result;

  const first = dates[0];
  let cur = first;
  let running = 0;
  let safety = 0;

  while (cur <= upToDate && safety < 2000) {
    safety++;
    const log = logsByDate[cur];
    if (log?.vacationMode) {
      result.set(cur, { streak: running, isCampfire: false });
    } else if (isDaySuccessful(log)) {
      running++;
      const isCampfire = running > 0 && running % 7 === 0;
      result.set(cur, { streak: running, isCampfire });
    } else if (log?.restPassUsed) {
      result.set(cur, { streak: running, isCampfire: false });
    } else {
      running = 0;
      result.set(cur, { streak: 0, isCampfire: false });
    }
    cur = addDaysISO(cur, 1);
  }

  return result;
}

/**
 * Smooth Alto's Odyssey-style mountain ascent curve inside SVG 640x260:
 * winds organically from lower-left basecamp (x=42, y=214) via gentle alpine switchbacks
 * up to the high right summit crest (x=592, y=68).
 */
export function sampleAlpineTrailPoint(tRaw: number): { x: number; y: number } {
  const t = Math.max(0, Math.min(1, tRaw));
  const x = 42 + t * 544;
  // Monotonic ascent with organic alpine ridgeline undulations (ends at y=92 so summit flag stays well below top sky pills!)
  const baseElevation = 216 - Math.pow(t, 0.92) * 124;
  const undulation = Math.sin(t * Math.PI * 4.2) * 9 * (1 - t * 0.45);
  const y = Number((baseElevation + undulation).toFixed(1));
  return { x: Number(x.toFixed(1)), y };
}

/**
 * Computes the complete Alpine Expedition 2027 state for either compact (`Azi`) or full (`Progres`) display.
 */
export function computeAlpineExpedition(
  state: CronicaState,
  todayISO: string,
  activeDate: string,
  options?: {
    monthKey?: string;
    year?: number;
  }
): AlpineExpeditionData {
  const resolvedMonthKey = options?.monthKey || activeDate.slice(0, 7);
  const [mYear, mNum] = resolvedMonthKey.split('-').map(Number);
  const year = options?.year || mYear || Number(todayISO.slice(0, 4)) || 2027;
  const monthIdx = Math.max(0, Math.min(11, (mNum || 1) - 1));
  const peak = MONTHLY_PEAKS_2027[monthIdx] || MONTHLY_PEAKS_2027[0];

  const streakMap = buildStreakAtDateMap(state.dailyLogs, todayISO);

  // Build all days of the viewed month
  const daysInMonth = new Date(Date.UTC(mYear || year, monthIdx + 1, 0)).getUTCDate();
  const monthDates = Array.from(
    { length: daysInMonth },
    (_, i) => `${resolvedMonthKey}-${String(i + 1).padStart(2, '0')}`
  );

  let cumulativeMonthMeters = 0;
  let monthValidatedDays = 0;
  let monthVacationDays = 0;
  let monthCampfires = 0;

  const rawWaypoints = monthDates.map((date, idx) => {
    const t = daysInMonth <= 1 ? 0.5 : idx / (daysInMonth - 1);
    const { x, y } = sampleAlpineTrailPoint(t);
    const { dayNumber, weekdayShort, labelRo } = formatDateRo(date);
    const isFuture = date > todayISO;
    const isToday = date === todayISO;
    const isActiveSelected = date === activeDate;

    const evalDay = isFuture
      ? {
          meters: 0,
          validated: false,
          isVacation: Boolean(state.dailyLogs[date]?.vacationMode),
          isRestPass: false,
          score: 0,
          habitsDone: 0,
          habitsTotal: 11,
          waterMl: 0,
          mealsDone: 0,
          workMinutes: 0,
          hasWorkout: false,
          highlightDone: false,
        }
      : computeDayAltitudeGainM(state, date);

    const streakInfo = streakMap.get(date);
    const isCampfireMilestone = !isFuture && Boolean(streakInfo?.isCampfire);
    const streakCountAtDay = streakInfo?.streak || 0;

    cumulativeMonthMeters += evalDay.meters;
    if (evalDay.validated) monthValidatedDays++;
    if (evalDay.isVacation && !isFuture) monthVacationDays++;
    if (isCampfireMilestone) monthCampfires++;

    let kind: AlpineNodeKind = 'upcoming';
    let kindLabel = 'Etapă viitoare';

    if (evalDay.isVacation) {
      kind = 'vacation';
      kindLabel = 'Cort sub auroră · Concediu';
    } else if (evalDay.isRestPass && !evalDay.validated) {
      kind = 'rest_pass';
      kindLabel = 'Refugiu alpin · Rest Pass';
    } else if (isCampfireMilestone) {
      kind = 'campfire';
      kindLabel = `Foc de tabără · ${streakCountAtDay} zile streak!`;
    } else if (isFuture) {
      kind = 'upcoming';
      kindLabel = 'Etapă viitoare pe traseu';
    } else if (evalDay.validated && evalDay.score >= 82) {
      kind = 'summit_stride';
      kindLabel = 'Ascensiune de vârf';
    } else if (evalDay.validated) {
      kind = 'strong';
      kindLabel = 'Zi validată · Urci constant';
    } else if (evalDay.meters > 0) {
      kind = 'climb';
      kindLabel = 'Pas pornit pe potecă';
    } else {
      kind = 'trailhead';
      kindLabel = isToday ? 'Gata de plecare azi' : 'Popas fără urcare';
    }

    return {
      date,
      dayNumber,
      weekdayShort,
      labelRo,
      isToday,
      isActiveSelected,
      isFuture,
      isVacation: evalDay.isVacation,
      isRestPass: evalDay.isRestPass,
      isValidated: evalDay.validated,
      isCampfireMilestone,
      streakCountAtDay,
      altitudeGainM: evalDay.meters,
      cumulativeMonthMeters,
      score: evalDay.score,
      habitsDone: evalDay.habitsDone,
      habitsTotal: evalDay.habitsTotal,
      waterMl: evalDay.waterMl,
      mealsDone: evalDay.mealsDone,
      workMinutes: evalDay.workMinutes,
      hasWorkout: evalDay.hasWorkout,
      highlightDone: evalDay.highlightDone,
      kind,
      kindLabel,
      x,
      y,
    } satisfies AlpineTrailWaypoint;
  });

  // Fair monthly summit target: ~20 good days (~4,000 m scaled to peak elevation, adjusted for vacations)
  const effectiveTargetDays = Math.max(8, 20 - Math.min(12, monthVacationDays));
  const monthTargetMeters = Math.round(effectiveTargetDays * 210);
  const monthProgressPct = Math.min(
    100,
    Math.round((cumulativeMonthMeters / Math.max(1, monthTargetMeters)) * 100)
  );
  const monthConquered = monthProgressPct >= 100 || monthValidatedDays >= effectiveTargetDays;

  // Determine today / focus waypoint and hiker's live position on the trail!
  const focusWaypoint =
    rawWaypoints.find((w) => w.date === activeDate) ||
    rawWaypoints.find((w) => w.date === todayISO) ||
    rawWaypoints[rawWaypoints.length - 1] ||
    null;

  // Hiker smoothly climbs along the mountain according to month progress (minimum 6% so clearly visible at basecamp!)
  const hikerT = monthConquered
    ? 0.97
    : Math.max(0.05, Math.min(0.95, monthProgressPct / 100));
  const hikerPos = sampleAlpineTrailPoint(hikerT);

  let hikerMode: AlpineExpeditionData['hikerMode'] = 'camp_ready';
  if (focusWaypoint?.isVacation) {
    hikerMode = 'vacation_tent';
  } else if (focusWaypoint?.isRestPass && !focusWaypoint.isValidated) {
    hikerMode = 'rest_pass_cabin';
  } else if (monthConquered) {
    hikerMode = 'summit_reached';
  } else if (focusWaypoint && focusWaypoint.altitudeGainM > 0) {
    hikerMode = 'climbing';
  }

  // Compute all-time altitude & campfires across all recorded dates
  const allDatesSet = new Set<string>([
    ...Object.keys(state.dailyLogs),
    ...state.workouts.map((w) => w.date),
    ...state.deepWorkSessions.map((d) => d.date),
    ...state.readingSessions.map((r) => r.date),
  ]);
  const allPastDates = Array.from(allDatesSet).filter((d) => d && d <= todayISO);

  let totalAllTimeMeters = 0;
  const metersByMonth = new Map<string, number>();
  const validatedByMonth = new Map<string, number>();
  const vacationByMonth = new Map<string, number>();
  const restPassByMonth = new Map<string, number>();
  const campfiresByMonth = new Map<string, number>();

  for (const d of allPastDates) {
    const res = computeDayAltitudeGainM(state, d);
    const mk = d.slice(0, 7);
    totalAllTimeMeters += res.meters;
    metersByMonth.set(mk, (metersByMonth.get(mk) || 0) + res.meters);
    if (res.validated) validatedByMonth.set(mk, (validatedByMonth.get(mk) || 0) + 1);
    if (res.isVacation) vacationByMonth.set(mk, (vacationByMonth.get(mk) || 0) + 1);
    if (res.isRestPass && !res.validated) {
      restPassByMonth.set(mk, (restPassByMonth.get(mk) || 0) + 1);
    }
  }

  let totalCampfiresAllTime = 0;
  streakMap.forEach((info, d) => {
    if (info.isCampfire) {
      totalCampfiresAllTime++;
      const mk = d.slice(0, 7);
      campfiresByMonth.set(mk, (campfiresByMonth.get(mk) || 0) + 1);
    }
  });

  // Build 12 Monthly Peaks summary for `year`
  const currentMonthKey = todayISO.slice(0, 7);
  let totalYearMeters = 0;
  let conqueredPeaksCount = 0;

  const yearPeaks: MonthlyPeakSummary[] = MONTHLY_PEAKS_2027.map((cfg) => {
    const mk = `${year}-${String(cfg.monthIndex + 1).padStart(2, '0')}`;
    const climbed = metersByMonth.get(mk) || 0;
    const valDays = validatedByMonth.get(mk) || 0;
    const vacDays = vacationByMonth.get(mk) || 0;
    const rpDays = restPassByMonth.get(mk) || 0;
    const cf = campfiresByMonth.get(mk) || 0;
    const targetDays = Math.max(8, 20 - Math.min(12, vacDays));
    const targetM = Math.round(targetDays * 210);
    const pct = Math.min(100, Math.round((climbed / Math.max(1, targetM)) * 100));
    const conquered = pct >= 100 || valDays >= targetDays;
    totalYearMeters += climbed;
    if (conquered) conqueredPeaksCount++;

    return {
      monthKey: mk,
      year,
      config: cfg,
      climbedMeters: climbed,
      targetMeters: targetM,
      progressPct: pct,
      conquered,
      validatedDays: valDays,
      vacationDays: vacDays,
      restPassDays: rpDays,
      campfiresCount: cf,
      isCurrentMonth: mk === currentMonthKey,
      isFutureMonth: mk > currentMonthKey,
    };
  });

  // Real-world altitude benchmarks (based on all-time meters so progress always feels tangible)
  let currentBenchmark = ALTITUDE_BENCHMARKS[0];
  let nextBenchmark: AltitudeBenchmark | null = ALTITUDE_BENCHMARKS[1];
  for (let i = 0; i < ALTITUDE_BENCHMARKS.length; i++) {
    if (totalAllTimeMeters >= ALTITUDE_BENCHMARKS[i].meters) {
      currentBenchmark = ALTITUDE_BENCHMARKS[i];
      nextBenchmark = ALTITUDE_BENCHMARKS[i + 1] || null;
    }
  }
  const benchmarkProgressPct = nextBenchmark
    ? Math.min(
        100,
        Math.round(
          ((totalAllTimeMeters - currentBenchmark.meters) /
            Math.max(1, nextBenchmark.meters - currentBenchmark.meters)) *
            100
        )
      )
    : 100;
  const metersToNextBenchmark = nextBenchmark
    ? Math.max(0, nextBenchmark.meters - totalAllTimeMeters)
    : 0;

  return {
    monthKey: resolvedMonthKey,
    year,
    peak,
    waypoints: rawWaypoints,
    hikerX: hikerPos.x,
    hikerY: hikerPos.y,
    hikerMode,
    monthMeters: cumulativeMonthMeters,
    monthTargetMeters,
    monthProgressPct,
    monthValidatedDays,
    monthCampfires,
    monthConquered,
    todayWaypoint: focusWaypoint,
    todayGainM: focusWaypoint?.altitudeGainM || 0,
    totalYearMeters,
    totalAllTimeMeters,
    totalCampfiresAllTime,
    conqueredPeaksCount,
    currentBenchmark,
    nextBenchmark,
    benchmarkProgressPct,
    metersToNextBenchmark,
    yearPeaks,
  };
}

/**
 * Builds an inspiring non-destructive preview dataset (21-day climb with 2 campfires,
 * 1 aurora vacation tent & 1 stormy Rest Pass cabin) so the user can preview how a full
 * month on the mountain looks even during Test Mode!
 */
export function buildAlpinePreviewState(
  base: CronicaState,
  monthKey: string
): { state: CronicaState; previewTodayISO: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y || 2027, m || 1, 0)).getUTCDate();
  const previewDayCount = Math.min(22, daysInMonth);
  const previewTodayISO = `${monthKey}-${String(previewDayCount).padStart(2, '0')}`;

  const nextLogs: Record<string, DailyLog> = { ...base.dailyLogs };
  const nextWorkouts = [...base.workouts];

  for (let d = 1; d <= previewDayCount; d++) {
    const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
    if (d === 10 || d === 11) {
      // 2 peaceful Vacation days (tent under aurora!)
      nextLogs[iso] = {
        date: iso,
        planMode: 'A',
        habits: {},
        waterMl: 0,
        gregerItems: [],
        mealsCompleted: [],
        vacationMode: true,
        updatedAt: '',
      };
      continue;
    }
    if (d === 16) {
      // 1 Rest Pass day (warm alpine cabin shielding from storm!)
      nextLogs[iso] = {
        date: iso,
        planMode: 'A',
        habits: { water_morning: true },
        waterMl: 750,
        gregerItems: [],
        mealsCompleted: [],
        restPassUsed: true,
        updatedAt: '',
      };
      continue;
    }
    const strong = d % 3 !== 0;
    nextLogs[iso] = {
      date: iso,
      planMode: 'A',
      habits: {
        water_morning: true,
        back_routine: true,
        airplane_morning: true,
        menu_respected: true,
        no_junk: strong,
        water_full: true,
        workout_cardio: d % 2 === 1,
        deep_work: true,
        phone_away_evening: strong,
        evening_skincare: true,
        reading_15min: true,
      },
      waterMl: 2250,
      gregerItems: ['apa', 'ovaz', 'fructe'],
      mealsCompleted: ['nut_mic_dejun', 'nut_pranz', 'nut_gustare', 'nut_cina'],
      highlight: {
        title: `Etapa #${d} pe creastă`,
        reason: 'satisfaction',
        plannedMin: 60,
        done: strong,
        updatedAt: '',
      },
      updatedAt: '',
    };
    if (d % 2 === 1) {
      nextWorkouts.push({
        id: `alpine-preview-w-${d}`,
        date: iso,
        templateId: 'upper_a',
        title: 'Antrenament forță',
        durationMin: 45,
        totalVolumeKg: 2400,
        kneePainFree: true,
        exercises: [],
        createdAt: '',
        updatedAt: '',
      });
    }
  }

  return {
    state: {
      ...base,
      dailyLogs: nextLogs,
      workouts: nextWorkouts,
    },
    previewTodayISO,
  };
}
