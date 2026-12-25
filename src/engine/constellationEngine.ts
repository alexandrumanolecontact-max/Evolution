import type { CronicaState, DailyLog } from '../types/cronica';
import { addDaysISO, isDaySuccessful } from './cityEngine';
import { computeDailyRings } from './dailyRingsEngine';

export type SkyStarStage =
  | 'dormant'
  | 'spark'
  | 'glowing'
  | 'radiant'
  | 'supernova'
  | 'vacation'
  | 'rest_pass';

export type SkyStarDominant =
  | 'balanced'
  | 'fitness'
  | 'nutrition'
  | 'focus'
  | 'vacation'
  | 'quiet';

export type SkyStageLevel = 1 | 2 | 3 | 4 | 5;

export interface SkyMilestoneMeta {
  level: SkyStageLevel;
  id: 'dusk' | 'constellations' | 'moon' | 'aurora' | 'meteors';
  title: string;
  subtitle: string;
  minStars: number;
  accentHex: string;
}

export const SKY_MILESTONES: SkyMilestoneMeta[] = [
  {
    level: 1,
    id: 'dusk',
    title: 'Amurg Liniștit',
    subtitle: 'Cer senin peste munți, gata pentru primele stele',
    minStars: 0,
    accentHex: '#7FD3EE',
  },
  {
    level: 2,
    id: 'constellations',
    title: 'Primele Constelații',
    subtitle: 'Zilele legate prind fir luminos de stele',
    minStars: 3,
    accentHex: '#61CF93',
  },
  {
    level: 3,
    id: 'moon',
    title: 'Semiluna de Aur',
    subtitle: 'O semilună caldă răsare deasupra orizontului',
    minStars: 7,
    accentHex: '#FFD97A',
  },
  {
    level: 4,
    id: 'aurora',
    title: 'Aurora Boreală',
    subtitle: 'Valuri de lumină smarald și turcoaz pe boltă',
    minStars: 14,
    accentHex: '#5CC5A5',
  },
  {
    level: 5,
    id: 'meteors',
    title: 'Cerul Cronicarului',
    subtitle: 'Auroră deplină și stele căzătoare deasupra lacului',
    minStars: 25,
    accentHex: '#C4BCFA',
  },
];

export interface SkyStarNode {
  date: string;
  dayNumber: number;
  weekdayShort: string;
  labelRo: string;
  isToday: boolean;
  isActiveSelected: boolean;
  isFuture: boolean;
  isVacation: boolean;
  isRestPass: boolean;
  isLit: boolean; // counts as a lit star on the sky
  isValidated: boolean; // successful day (habits threshold)
  score: number; // 0..100 vitality score
  habitsDone: number;
  habitsTotal: number;
  waterMl: number;
  mealsDone: number;
  workMinutes: number;
  hasWorkout: boolean;
  stage: SkyStarStage;
  stageLabel: string;
  dominant: SkyStarDominant;
  dominantLabel: string;
  colorHex: string;
  glowHex: string;
  /** Normalized SVG coordinates inside 640x240 sky box */
  x: number;
  y: number;
  radius: number;
}

export interface ConstellationLink {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isVacationBridge: boolean;
}

export interface ConstellationSkyData {
  nodes: SkyStarNode[];
  links: ConstellationLink[];
  litCountInWindow: number;
  totalLitStarsAllTime: number;
  longestChainInWindow: number;
  activeStreakStars: number;
  todayNode: SkyStarNode | null;
  milestone: SkyMilestoneMeta;
  nextMilestone: SkyMilestoneMeta | null;
  progressToNextPct: number;
  starsRemainingToNext: number;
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

function hashDateSeed(iso: string): number {
  let h = 2166136261;
  for (let i = 0; i < iso.length; i++) {
    h ^= iso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295; // 0..1
}

function formatDateLabelRo(iso: string): {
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

function getStageMeta(stage: SkyStarStage): { label: string; baseRadius: number } {
  switch (stage) {
    case 'vacation':
      return { label: 'Semilună · Concediu', baseRadius: 5.5 };
    case 'rest_pass':
      return { label: 'Scut · Rest Pass', baseRadius: 5.4 };
    case 'supernova':
      return { label: 'Stea Polară', baseRadius: 6.4 };
    case 'radiant':
      return { label: 'Stea Strălucitoare', baseRadius: 5.2 };
    case 'glowing':
      return { label: 'Stea Vie', baseRadius: 4.1 };
    case 'spark':
      return { label: 'Scânteie', baseRadius: 3.1 };
    case 'dormant':
    default:
      return { label: 'Sămânță de lumină', baseRadius: 2.1 };
  }
}

function getDominantPalette(dominant: SkyStarDominant): {
  label: string;
  colorHex: string;
  glowHex: string;
} {
  switch (dominant) {
    case 'balanced':
      return { label: 'Echilibru complet', colorHex: '#73E8AD', glowHex: '#38A169' };
    case 'fitness':
      return { label: 'Mișcare & Sală', colorHex: '#FFA78D', glowHex: '#E06D53' };
    case 'nutrition':
      return { label: 'Apă & Nutriție', colorHex: '#7EE0FF', glowHex: '#2F95B8' };
    case 'focus':
      return { label: 'Focus & Rutină', colorHex: '#FFE08A', glowHex: '#E09132' };
    case 'vacation':
      return { label: 'Odihnă protejată', colorHex: '#CDC6FF', glowHex: '#7269C4' };
    case 'quiet':
    default:
      return { label: 'Așteaptă primul pas', colorHex: '#9EB6B0', glowHex: '#5A7870' };
  }
}

function evaluateDayStar(
  state: CronicaState,
  date: string,
  todayISO: string,
  activeDate: string
): Omit<SkyStarNode, 'x' | 'y'> {
  const log: DailyLog | undefined = state.dailyLogs[date];
  const rings = computeDailyRings(state, date);
  const { dayNumber, weekdayShort, labelRo } = formatDateLabelRo(date);

  const isVacation = Boolean(log?.vacationMode);
  const isRestPass = Boolean(log?.restPassUsed && !isVacation);
  const isFuture = date > todayISO;
  const isToday = date === todayISO;
  const isActiveSelected = date === activeDate;

  const waterMl = log?.waterMl || 0;
  const mealsDone = (log?.mealsCompleted || []).length;
  const workMinutes = state.deepWorkSessions
    .filter((s) => s.date === date)
    .reduce((sum, s) => sum + s.durationMin, 0);
  const hasWorkout =
    Boolean(log?.habits?.workout_cardio) ||
    Boolean(log?.habits?.back_routine) ||
    state.workouts.some((w) => w.date === date);

  const isValidated = isDaySuccessful(log);
  const score = rings.vitalityScore;

  // Determine star stage
  let stage: SkyStarStage = 'dormant';
  if (isVacation) {
    stage = 'vacation';
  } else if (isRestPass && !isValidated) {
    stage = 'rest_pass';
  } else if (score >= 85 || rings.habitsDone >= 9) {
    stage = 'supernova';
  } else if (isValidated || score >= 65) {
    stage = 'radiant';
  } else if (score >= 35 || rings.habitsDone >= 3) {
    stage = 'glowing';
  } else if (score > 0 || waterMl > 0 || mealsDone > 0 || workMinutes > 0 || hasWorkout) {
    stage = 'spark';
  }

  // Determine dominant color hue
  let dominant: SkyStarDominant = 'quiet';
  if (isVacation) {
    dominant = 'vacation';
  } else if (stage === 'rest_pass') {
    dominant = 'focus';
  } else if (stage !== 'dormant') {
    const moveScore = rings.move.clampedPercent;
    const nutrScore = rings.nutrition.clampedPercent;
    const mindScore = rings.mind.clampedPercent;
    const activePillars = [moveScore >= 50, nutrScore >= 50, mindScore >= 50].filter(Boolean).length;

    if (activePillars >= 2 && Math.abs(moveScore - nutrScore) <= 25 && moveScore >= 40) {
      dominant = 'balanced';
    } else if (moveScore >= nutrScore && moveScore >= mindScore && moveScore > 0) {
      dominant = 'fitness';
    } else if (nutrScore >= moveScore && nutrScore >= mindScore && nutrScore > 0) {
      dominant = 'nutrition';
    } else if (mindScore > 0) {
      dominant = 'focus';
    } else {
      dominant = 'balanced';
    }
  }

  const stageMeta = getStageMeta(stage);
  const palette = getDominantPalette(dominant);
  const isLit = stage !== 'dormant';

  return {
    date,
    dayNumber,
    weekdayShort,
    labelRo,
    isToday,
    isActiveSelected,
    isFuture,
    isVacation,
    isRestPass,
    isLit,
    isValidated,
    score,
    habitsDone: rings.habitsDone,
    habitsTotal: rings.habitsTotal,
    waterMl,
    mealsDone,
    workMinutes,
    hasWorkout,
    stage,
    stageLabel: stageMeta.label,
    dominant,
    dominantLabel: palette.label,
    colorHex: palette.colorHex,
    glowHex: palette.glowHex,
    radius: stageMeta.baseRadius,
  };
}

export function resolveSkyMilestone(totalLitStars: number): {
  milestone: SkyMilestoneMeta;
  nextMilestone: SkyMilestoneMeta | null;
  progressToNextPct: number;
  starsRemainingToNext: number;
} {
  let current = SKY_MILESTONES[0];
  let next: SkyMilestoneMeta | null = SKY_MILESTONES[1] || null;

  for (let i = 0; i < SKY_MILESTONES.length; i++) {
    if (totalLitStars >= SKY_MILESTONES[i].minStars) {
      current = SKY_MILESTONES[i];
      next = SKY_MILESTONES[i + 1] || null;
    }
  }

  if (!next) {
    return {
      milestone: current,
      nextMilestone: null,
      progressToNextPct: 100,
      starsRemainingToNext: 0,
    };
  }

  const span = Math.max(1, next.minStars - current.minStars);
  const doneInTier = Math.max(0, totalLitStars - current.minStars);
  return {
    milestone: current,
    nextMilestone: next,
    progressToNextPct: Math.min(100, Math.round((doneInTier / span) * 100)),
    starsRemainingToNext: Math.max(0, next.minStars - totalLitStars),
  };
}

/**
 * Computes all stars, constellation connections, and atmospheric evolution
 * for either a trailing N-day window (e.g. 14 or 30 days ending on endDateISO)
 * or a full calendar month (`monthKey: 'YYYY-MM'`).
 */
export function computeConstellationSky(
  state: CronicaState,
  todayISO: string,
  activeDate: string,
  options: {
    daysCount?: number;
    endDateISO?: string;
    monthKey?: string | null;
    height?: number;
  } = {}
): ConstellationSkyData {
  const height = options.height ?? 240;
  const dates: string[] = [];

  if (options.monthKey && /^\d{4}-\d{2}$/.test(options.monthKey)) {
    const [y, m] = options.monthKey.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= daysInMonth; d++) {
      dates.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  } else {
    const count = options.daysCount ?? 14;
    const endISO = options.endDateISO || todayISO;
    for (let i = count - 1; i >= 0; i--) {
      dates.push(addDaysISO(endISO, -i));
    }
  }

  const padX = 34;
  const usableW = 640 - padX * 2;
  const skyTop = height * 0.16;
  const skyBottom = height * 0.68;
  const skySpan = skyBottom - skyTop;

  const rawNodes = dates.map((d) => evaluateDayStar(state, d, todayISO, activeDate));

  // Position stars gracefully across the sky:
  // gentle natural constellation sine wave + deterministic seed + higher lift for brighter stars!
  const nodes: SkyStarNode[] = rawNodes.map((n, idx) => {
    const t = rawNodes.length > 1 ? idx / (rawNodes.length - 1) : 0.5;
    const seedA = hashDateSeed(n.date);
    const seedB = hashDateSeed(`${n.date}-y`);
    const jitterX = rawNodes.length > 20 ? (seedA - 0.5) * 6 : (seedA - 0.5) * 14;
    const x = Math.round((padX + t * usableW + jitterX) * 10) / 10;

    // Gentle arch + constellation undulation
    const wave = Math.sin(idx * 1.15 + 0.6) * 0.22 + Math.cos(idx * 0.45) * 0.14;
    const brightnessLift = n.isVacation
      ? 0.18
      : n.stage === 'supernova'
        ? 0.28
        : n.stage === 'radiant'
          ? 0.2
          : n.stage === 'glowing'
            ? 0.1
            : n.stage === 'spark'
              ? 0.02
              : -0.14;

    const normalizedY = Math.min(
      0.95,
      Math.max(0.06, 0.58 - brightnessLift - wave * 0.55 + (seedB - 0.5) * 0.22)
    );
    const y = Math.round((skyTop + normalizedY * skySpan) * 10) / 10;

    return { ...n, x, y };
  });

  // Connect consecutive lit/vacation stars into luminous constellations!
  const links: ConstellationLink[] = [];
  let currentChain = 0;
  let longestChainInWindow = 0;
  for (let i = 0; i < nodes.length; i++) {
    const cur = nodes[i];
    if (cur.isLit) {
      currentChain++;
      if (currentChain > longestChainInWindow) longestChainInWindow = currentChain;
    } else {
      currentChain = 0;
    }

    if (i > 0) {
      const prev = nodes[i - 1];
      if (prev.isLit && cur.isLit) {
        links.push({
          id: `${prev.date}_${cur.date}`,
          x1: prev.x,
          y1: prev.y,
          x2: cur.x,
          y2: cur.y,
          isVacationBridge: prev.isVacation || cur.isVacation || prev.isRestPass || cur.isRestPass,
        });
      }
    }
  }

  // Count all-time lit stars (non-vacation days with meaningful progress across entire state)
  const allDates = new Set<string>([
    ...Object.keys(state.dailyLogs),
    ...state.workouts.map((w) => w.date),
    ...state.deepWorkSessions.map((s) => s.date),
  ]);
  let totalLitStarsAllTime = 0;
  for (const d of allDates) {
    if (d > todayISO) continue;
    const log = state.dailyLogs[d];
    if (log?.vacationMode) continue;
    const rings = computeDailyRings(state, d);
    const hasActivity =
      rings.vitalityScore > 0 ||
      (log?.waterMl || 0) > 0 ||
      (log?.mealsCompleted || []).length > 0 ||
      isDaySuccessful(log);
    if (hasActivity) totalLitStarsAllTime++;
  }

  // Active streak of lit stars ending at today (or yesterday if today not started yet), bridging vacation days
  let activeStreakStars = 0;
  let cursor = todayISO;
  for (let step = 0; step < 365; step++) {
    const log = state.dailyLogs[cursor];
    if (log?.vacationMode || log?.restPassUsed) {
      cursor = addDaysISO(cursor, -1);
      continue;
    }
    const rings = computeDailyRings(state, cursor);
    const lit =
      rings.vitalityScore > 0 ||
      (log?.waterMl || 0) > 0 ||
      (log?.mealsCompleted || []).length > 0 ||
      isDaySuccessful(log);
    if (lit) {
      activeStreakStars++;
      cursor = addDaysISO(cursor, -1);
    } else if (step === 0) {
      // Allow today to still be unlit while keeping yesterday's active constellation alive
      cursor = addDaysISO(cursor, -1);
    } else {
      break;
    }
  }

  const litCountInWindow = nodes.filter((n) => n.isLit && !n.isVacation).length;
  const todayNode = nodes.find((n) => n.isToday) || null;
  const { milestone, nextMilestone, progressToNextPct, starsRemainingToNext } =
    resolveSkyMilestone(totalLitStarsAllTime);

  return {
    nodes,
    links,
    litCountInWindow,
    totalLitStarsAllTime,
    longestChainInWindow,
    activeStreakStars,
    todayNode,
    milestone,
    nextMilestone,
    progressToNextPct,
    starsRemainingToNext,
  };
}
