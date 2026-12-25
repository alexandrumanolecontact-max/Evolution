import type { CronicaState, DailyLog } from '../types/cronica';
import type { MonthlyWeatherEffect } from '../lib/monthlyThemes';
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

export type AlpineSeason = 'winter' | 'spring' | 'summer' | 'autumn';
export type AlpineCelestialMode = 'crescent_moon' | 'full_moon' | 'warm_sunset' | 'spring_moon';

export interface MonthlyPeakConfig {
  monthIndex: number; // 0..11
  monthShort: string;
  monthFull: string;
  peakName: string;
  tagline: string;
  season: AlpineSeason;
  weatherEmoji: string;
  weatherBadge: string;
  weatherEffect: MonthlyWeatherEffect;
  celestial: AlpineCelestialMode;
  /** Target summit elevation displayed for this monthly peak (meters) */
  summitElevationM: number;
  /** Seasonal Alto's Odyssey / Firewatch color & landmark palette */
  palette: {
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    auroraPrimary: string;
    auroraSecondary: string;
    auroraOpacity: number;
    ridgeFar: string;
    ridgeFarFacet: string;
    ridgeMid: string;
    ridgeMidFacet: string;
    ridgeNear: string;
    mistColor: string;
    lakeTop: string;
    lakeBottom: string;
    pineColor: string;
    treeAccentHex: string;
    trailGlow: string;
    accentHex: string;
    hasSnowCaps: boolean;
    hasSnowPines?: boolean;
    hasSakuraTrees?: boolean;
    hasAutumnTrees?: boolean;
    hasWatchtower?: boolean;
    hasWaterfall?: boolean;
    hasBirds?: boolean;
    hasFrozenLake?: boolean;
    hasCloudWisps?: boolean;
  };
}

export const MONTHLY_PEAKS_2027: MonthlyPeakConfig[] = [
  {
    monthIndex: 0,
    monthShort: 'Ian',
    monthFull: 'Ianuarie',
    peakName: 'Vârful Fundației',
    tagline: 'Aer rece de iarnă, creste glaciare și zăpadă proaspătă',
    season: 'winter',
    weatherEmoji: '❄️',
    weatherBadge: 'Ger & Zăpadă',
    weatherEffect: 'snow',
    celestial: 'crescent_moon',
    summitElevationM: 2100,
    palette: {
      skyTop: '#061121',
      skyMid: '#0E2844',
      skyHorizon: '#235270',
      auroraPrimary: '#52E6CA',
      auroraSecondary: '#66D0F7',
      auroraOpacity: 0.92,
      ridgeFar: '#163B59',
      ridgeFarFacet: '#24587E',
      ridgeMid: '#0F2C45',
      ridgeMidFacet: '#194366',
      ridgeNear: '#091C2E',
      mistColor: '#66C7E8',
      lakeTop: '#0B243A',
      lakeBottom: '#061321',
      pineColor: '#05121F',
      treeAccentHex: '#CBEFFF',
      trailGlow: '#7CE8D8',
      accentHex: '#59CCF0',
      hasSnowCaps: true,
      hasSnowPines: true,
      hasFrozenLake: true,
    },
  },
  {
    monthIndex: 1,
    monthShort: 'Feb',
    monthFull: 'Februarie',
    peakName: 'Creasta Răbdării',
    tagline: 'Crepuscul ametist, cristale de brumă și liniște pe creastă',
    season: 'winter',
    weatherEmoji: '🌨️',
    weatherBadge: 'Brumă & Ametist',
    weatherEffect: 'frost',
    celestial: 'full_moon',
    summitElevationM: 2450,
    palette: {
      skyTop: '#0A0D24',
      skyMid: '#1C1D48',
      skyHorizon: '#3F326C',
      auroraPrimary: '#B3A4FA',
      auroraSecondary: '#62E2CE',
      auroraOpacity: 0.88,
      ridgeFar: '#2A2557',
      ridgeFarFacet: '#42397A',
      ridgeMid: '#1C1A42',
      ridgeMidFacet: '#2E2A61',
      ridgeNear: '#11112B',
      mistColor: '#A99CF5',
      lakeTop: '#161638',
      lakeBottom: '#0A0B1D',
      pineColor: '#080919',
      treeAccentHex: '#DCD6FF',
      trailGlow: '#CEC6FF',
      accentHex: '#A89BF5',
      hasSnowCaps: true,
      hasSnowPines: true,
      hasFrozenLake: true,
    },
  },
  {
    monthIndex: 2,
    monthShort: 'Mar',
    monthFull: 'Martie',
    peakName: 'Colțul Primăverii',
    tagline: 'Dezgheț pe poteci, ploaie fină și cascade de primăvară',
    season: 'spring',
    weatherEmoji: '🌦️',
    weatherBadge: 'Dezgheț & Ploaie',
    weatherEffect: 'spring_rain',
    celestial: 'spring_moon',
    summitElevationM: 2700,
    palette: {
      skyTop: '#091724',
      skyMid: '#153245',
      skyHorizon: '#424756',
      auroraPrimary: '#5AE2AD',
      auroraSecondary: '#F59F84',
      auroraOpacity: 0.56,
      ridgeFar: '#224052',
      ridgeFarFacet: '#345B6E',
      ridgeMid: '#162F3F',
      ridgeMidFacet: '#23475B',
      ridgeNear: '#0D1E2B',
      mistColor: '#8ED6D0',
      lakeTop: '#102938',
      lakeBottom: '#081620',
      pineColor: '#07141C',
      treeAccentHex: '#7BE3BC',
      trailGlow: '#82ECC2',
      accentHex: '#52D1AA',
      hasSnowCaps: true,
      hasWaterfall: true,
      hasCloudWisps: true,
    },
  },
  {
    monthIndex: 3,
    monthShort: 'Apr',
    monthFull: 'Aprilie',
    peakName: 'Piatra Clarității',
    tagline: 'Petale de cireș în vânt, aer curat și verde viu de primăvară',
    season: 'spring',
    weatherEmoji: '🌸',
    weatherBadge: 'Ploaie de Cireși',
    weatherEffect: 'cherry_blossoms',
    celestial: 'spring_moon',
    summitElevationM: 2950,
    palette: {
      skyTop: '#121226',
      skyMid: '#2D2140',
      skyHorizon: '#63415A',
      auroraPrimary: '#F7A2C0',
      auroraSecondary: '#7AE8B8',
      auroraOpacity: 0.45,
      ridgeFar: '#322D4A',
      ridgeFarFacet: '#4C4166',
      ridgeMid: '#20263B',
      ridgeMidFacet: '#323A54',
      ridgeNear: '#131A29',
      mistColor: '#F5B5CB',
      lakeTop: '#1E2136',
      lakeBottom: '#0E1220',
      pineColor: '#0B131C',
      treeAccentHex: '#F9B2CB',
      trailGlow: '#FFC2D6',
      accentHex: '#F49AB8',
      hasSnowCaps: false,
      hasSakuraTrees: true,
      hasWaterfall: true,
      hasBirds: true,
    },
  },
  {
    monthIndex: 4,
    monthShort: 'Mai',
    monthFull: 'Mai',
    peakName: 'Vârful Curajului',
    tagline: 'Păduri smarald în floare și lumină caldă peste creste',
    season: 'spring',
    weatherEmoji: '🌿',
    weatherBadge: 'Grădină Vie',
    weatherEffect: 'spring_bloom',
    celestial: 'warm_sunset',
    summitElevationM: 3200,
    palette: {
      skyTop: '#0A1E1C',
      skyMid: '#184239',
      skyHorizon: '#5C694A',
      auroraPrimary: '#63E8A2',
      auroraSecondary: '#F8CE6E',
      auroraOpacity: 0.42,
      ridgeFar: '#1E4A3E',
      ridgeFarFacet: '#2F6855',
      ridgeMid: '#14352E',
      ridgeMidFacet: '#214E42',
      ridgeNear: '#0C211E',
      mistColor: '#98E8B8',
      lakeTop: '#112E28',
      lakeBottom: '#071714',
      pineColor: '#061411',
      treeAccentHex: '#78EB9F',
      trailGlow: '#9AF5B4',
      accentHex: '#5EE09A',
      hasSnowCaps: false,
      hasWaterfall: true,
      hasBirds: true,
    },
  },
  {
    monthIndex: 5,
    monthShort: 'Iun',
    monthFull: 'Iunie',
    peakName: 'Șaua Prezenței',
    tagline: 'Seri lungi de solstițiu, cer turcoaz și licurici în vale',
    season: 'summer',
    weatherEmoji: '✨',
    weatherBadge: 'Solstițiu & Licurici',
    weatherEffect: 'fireflies',
    celestial: 'crescent_moon',
    summitElevationM: 3500,
    palette: {
      skyTop: '#061629',
      skyMid: '#0F3654',
      skyHorizon: '#236275',
      auroraPrimary: '#5BE6D8',
      auroraSecondary: '#F7D272',
      auroraOpacity: 0.58,
      ridgeFar: '#16455E',
      ridgeFarFacet: '#24627E',
      ridgeMid: '#0E3147',
      ridgeMidFacet: '#194A66',
      ridgeNear: '#081E2E',
      mistColor: '#6CE0D4',
      lakeTop: '#0C2C40',
      lakeBottom: '#051522',
      pineColor: '#04121D',
      treeAccentHex: '#7EF0DC',
      trailGlow: '#8CF0E4',
      accentHex: '#5BD9D0',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 6,
    monthShort: 'Iul',
    monthFull: 'Iulie',
    peakName: 'Creasta Caracterului',
    tagline: 'Apus Firewatch arămiu, turn de veghe și cer cald de vară',
    season: 'summer',
    weatherEmoji: '☀️',
    weatherBadge: 'Apus Firewatch',
    weatherEffect: 'summer_sun',
    celestial: 'warm_sunset',
    summitElevationM: 3850,
    palette: {
      skyTop: '#1B1126',
      skyMid: '#4A2438',
      skyHorizon: '#B85A42',
      auroraPrimary: '#FFAA66',
      auroraSecondary: '#FFD680',
      auroraOpacity: 0.34,
      ridgeFar: '#5E2E3A',
      ridgeFarFacet: '#854248',
      ridgeMid: '#3B1E2E',
      ridgeMidFacet: '#572C3D',
      ridgeNear: '#21121E',
      mistColor: '#FFAC6E',
      lakeTop: '#331A26',
      lakeBottom: '#160B14',
      pineColor: '#120812',
      treeAccentHex: '#FFBA7A',
      trailGlow: '#FFC680',
      accentHex: '#FFA45B',
      hasSnowCaps: false,
      hasWatchtower: true,
      hasBirds: true,
    },
  },
  {
    monthIndex: 7,
    monthShort: 'Aug',
    monthFull: 'August',
    peakName: 'Culmea Echilibrului',
    tagline: 'Ploaie de perseide peste nopțile calde de august',
    season: 'summer',
    weatherEmoji: '🌠',
    weatherBadge: 'Nopți & Perseide',
    weatherEffect: 'perseids',
    celestial: 'crescent_moon',
    summitElevationM: 4150,
    palette: {
      skyTop: '#081224',
      skyMid: '#182C4A',
      skyHorizon: '#4D4754',
      auroraPrimary: '#F8CA6B',
      auroraSecondary: '#66C8F2',
      auroraOpacity: 0.54,
      ridgeFar: '#273952',
      ridgeFarFacet: '#3B5270',
      ridgeMid: '#19283D',
      ridgeMidFacet: '#273D59',
      ridgeNear: '#0E1928',
      mistColor: '#F5CB76',
      lakeTop: '#132236',
      lakeBottom: '#08111E',
      pineColor: '#060E18',
      treeAccentHex: '#F9D88C',
      trailGlow: '#FFE091',
      accentHex: '#F7C968',
      hasSnowCaps: false,
    },
  },
  {
    monthIndex: 8,
    monthShort: 'Sep',
    monthFull: 'Septembrie',
    peakName: 'Vârful Meșteșugului',
    tagline: 'Ceață aurie, păduri de chihlimbar și aer limpede de toamnă',
    season: 'autumn',
    weatherEmoji: '🍂',
    weatherBadge: 'Toamnă Aurie',
    weatherEffect: 'golden_leaves',
    celestial: 'warm_sunset',
    summitElevationM: 4450,
    palette: {
      skyTop: '#121521',
      skyMid: '#2D2C3F',
      skyHorizon: '#7A5944',
      auroraPrimary: '#F2B452',
      auroraSecondary: '#5ED4AC',
      auroraOpacity: 0.4,
      ridgeFar: '#3F3640',
      ridgeFarFacet: '#5C4D4F',
      ridgeMid: '#282532',
      ridgeMidFacet: '#3D3742',
      ridgeNear: '#171722',
      mistColor: '#F2BF6D',
      lakeTop: '#24212B',
      lakeBottom: '#101018',
      pineColor: '#0C0D14',
      treeAccentHex: '#F2BD5E',
      trailGlow: '#FBD27A',
      accentHex: '#EAB052',
      hasSnowCaps: false,
      hasAutumnTrees: true,
    },
  },
  {
    monthIndex: 9,
    monthShort: 'Oct',
    monthFull: 'Octombrie',
    peakName: 'Turnul Rezilienței',
    tagline: 'Frunze arămii, turn de veghe și amurg de prună pe creastă',
    season: 'autumn',
    weatherEmoji: '🍁',
    weatherBadge: 'Arțar & Amurg',
    weatherEffect: 'autumn_maple',
    celestial: 'warm_sunset',
    summitElevationM: 4800,
    palette: {
      skyTop: '#160E22',
      skyMid: '#381D3C',
      skyHorizon: '#853D4B',
      auroraPrimary: '#F28F72',
      auroraSecondary: '#B89BF5',
      auroraOpacity: 0.42,
      ridgeFar: '#462442',
      ridgeFarFacet: '#693454',
      ridgeMid: '#2B172F',
      ridgeMidFacet: '#422342',
      ridgeNear: '#190F20',
      mistColor: '#F0987C',
      lakeTop: '#281529',
      lakeBottom: '#120A16',
      pineColor: '#0C0812',
      treeAccentHex: '#F07E56',
      trailGlow: '#FFB094',
      accentHex: '#EE8B68',
      hasSnowCaps: true,
      hasAutumnTrees: true,
      hasWatchtower: true,
    },
  },
  {
    monthIndex: 10,
    monthShort: 'Nov',
    monthFull: 'Noiembrie',
    peakName: 'Pasul Profunzimii',
    tagline: 'Ceață argintie, ploaie liniștită și zăpadă pe crestele înalte',
    season: 'autumn',
    weatherEmoji: '🌧️',
    weatherBadge: 'Ceață & Ploaie',
    weatherEffect: 'autumn_rain',
    celestial: 'full_moon',
    summitElevationM: 5200,
    palette: {
      skyTop: '#08101C',
      skyMid: '#16273B',
      skyHorizon: '#2D485E',
      auroraPrimary: '#6DD4D6',
      auroraSecondary: '#A8A2EB',
      auroraOpacity: 0.62,
      ridgeFar: '#21394F',
      ridgeFarFacet: '#31526E',
      ridgeMid: '#15273B',
      ridgeMidFacet: '#213B54',
      ridgeNear: '#0B1726',
      mistColor: '#98C9D9',
      lakeTop: '#102233',
      lakeBottom: '#07111C',
      pineColor: '#060E17',
      treeAccentHex: '#9AC9D9',
      trailGlow: '#8CE6E2',
      accentHex: '#7CC0CF',
      hasSnowCaps: true,
      hasCloudWisps: true,
    },
  },
  {
    monthIndex: 11,
    monthShort: 'Dec',
    monthFull: 'Decembrie',
    peakName: 'Vârful Recoltei 2027',
    tagline: 'Auroră smarald-aurie și ninsoare blândă peste ultimul vârf',
    season: 'winter',
    weatherEmoji: '🎄',
    weatherBadge: 'Ninsori & Auroră',
    weatherEffect: 'winter_snow_glow',
    celestial: 'crescent_moon',
    summitElevationM: 5600,
    palette: {
      skyTop: '#06141C',
      skyMid: '#0F2E3B',
      skyHorizon: '#265359',
      auroraPrimary: '#5CEAB4',
      auroraSecondary: '#FFD573',
      auroraOpacity: 0.96,
      ridgeFar: '#163E4D',
      ridgeFarFacet: '#245B6B',
      ridgeMid: '#0E2C3A',
      ridgeMidFacet: '#194554',
      ridgeNear: '#081B26',
      mistColor: '#7CE8C4',
      lakeTop: '#0B2733',
      lakeBottom: '#05141C',
      pineColor: '#041017',
      treeAccentHex: '#E0F7EE',
      trailGlow: '#FFE28C',
      accentHex: '#FFD573',
      hasSnowCaps: true,
      hasSnowPines: true,
      hasFrozenLake: true,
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

export interface AlpineClimbContribution {
  id: string;
  label: string;
  meters: number;
}

export interface AlpineExpeditionData {
  monthKey: string;
  year: number;
  peak: MonthlyPeakConfig;
  /** Seasonal visual theme applied to the mountain panorama (synced with app monthly theme when overridden) */
  visualPeak: MonthlyPeakConfig;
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
  todayBreakdown: AlpineClimbContribution[];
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
  breakdown: AlpineClimbContribution[];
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
  const breakdown: AlpineClimbContribution[] = [];
  if (!isVacation) {
    if (rings.habitsDone > 0) {
      const m = rings.habitsDone * 12;
      meters += m;
      breakdown.push({ id: 'habits', label: `${rings.habitsDone} obiceiuri`, meters: m });
    }
    if (validated) {
      meters += 45;
      breakdown.push({ id: 'validated', label: 'Zi validată', meters: 45 });
    }
    if (hasWorkout) {
      meters += 55;
      breakdown.push({ id: 'workout', label: 'Sală', meters: 55 });
    }
    if (hasBack) {
      meters += 20;
      breakdown.push({ id: 'back', label: 'Spate', meters: 20 });
    }
    if (highlightDone) {
      meters += 40;
      breakdown.push({ id: 'highlight', label: 'Highlight', meters: 40 });
    }
    if (waterMl >= 2250) {
      meters += 20;
      breakdown.push({ id: 'water', label: 'Apă 2.25L', meters: 20 });
    } else if (waterMl >= 1000) {
      meters += 8;
      breakdown.push({ id: 'water', label: 'Apă 1L+', meters: 8 });
    }
    if (workMinutes > 0) {
      const m = Math.min(60, Math.round((workMinutes / 30) * 10));
      if (m > 0) {
        meters += m;
        breakdown.push({ id: 'work', label: 'Focus', meters: m });
      }
    }
    const hasReading =
      Boolean(log?.habits?.reading_15min) ||
      state.readingSessions.some((r) => r.date === date && r.pagesRead > 0);
    if (hasReading) {
      meters += 20;
      breakdown.push({ id: 'reading', label: 'Lectură', meters: 20 });
    }
  }

  return {
    meters: Math.round(meters),
    breakdown,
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
    /** Optional 1..12 month override to sync mountain scenery with the app's active Monthly Theme */
    visualMonthOverride?: number | null;
  }
): AlpineExpeditionData {
  const resolvedMonthKey = options?.monthKey || activeDate.slice(0, 7);
  const [mYear, mNum] = resolvedMonthKey.split('-').map(Number);
  const year = options?.year || mYear || Number(todayISO.slice(0, 4)) || 2027;
  const monthIdx = Math.max(0, Math.min(11, (mNum || 1) - 1));
  const peak = MONTHLY_PEAKS_2027[monthIdx] || MONTHLY_PEAKS_2027[0];
  const visualMonthIdx =
    options?.visualMonthOverride && options.visualMonthOverride >= 1 && options.visualMonthOverride <= 12
      ? options.visualMonthOverride - 1
      : monthIdx;
  const visualPeak = MONTHLY_PEAKS_2027[visualMonthIdx] || peak;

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
          breakdown: [] as AlpineClimbContribution[],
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

  const todayBreakdown =
    focusWaypoint && !focusWaypoint.isFuture
      ? computeDayAltitudeGainM(state, focusWaypoint.date).breakdown
      : [];

  return {
    monthKey: resolvedMonthKey,
    year,
    peak,
    visualPeak,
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
    todayBreakdown,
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
