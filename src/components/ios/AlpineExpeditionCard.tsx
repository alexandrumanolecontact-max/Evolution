import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Droplets,
  Dumbbell,
  Eye,
  Flag,
  Flame,
  Home,
  Mountain,
  Sparkles,
  Tent,
  Utensils,
  X,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { useIosTheme } from '../../lib/theme';
import { useMonthlyWeatherTheme } from '../../lib/monthlyThemes';
import {
  ALTITUDE_BENCHMARKS,
  buildAlpinePreviewState,
  computeAlpineExpedition,
  sampleAlpineTrailPoint,
  type AlpineTrailWaypoint,
  type MonthlyPeakConfig,
} from '../../engine/alpineExpeditionEngine';

interface AlpineExpeditionCardProps {
  variant?: 'compact' | 'full';
  onOpenFullExpedition?: () => void;
  onJumpToDate?: (dateISO: string) => void;
}

const NIGHT_STARS = [
  { x: 34, y: 20, r: 0.9, d: 0.2 },
  { x: 76, y: 38, r: 1.15, d: 1.5 },
  { x: 118, y: 16, r: 0.85, d: 2.4 },
  { x: 164, y: 44, r: 1.0, d: 0.9 },
  { x: 208, y: 22, r: 1.25, d: 2.8 },
  { x: 254, y: 40, r: 0.85, d: 1.3 },
  { x: 298, y: 14, r: 1.15, d: 0.5 },
  { x: 344, y: 34, r: 0.95, d: 2.1 },
  { x: 390, y: 18, r: 1.2, d: 1.1 },
  { x: 434, y: 44, r: 0.8, d: 3.0 },
  { x: 476, y: 20, r: 1.1, d: 0.7 },
  { x: 520, y: 36, r: 1.3, d: 1.9 },
  { x: 562, y: 16, r: 0.9, d: 1.4 },
  { x: 608, y: 28, r: 1.1, d: 2.6 },
  { x: 92, y: 70, r: 0.75, d: 2.0 },
  { x: 186, y: 66, r: 0.8, d: 0.4 },
  { x: 278, y: 58, r: 0.85, d: 2.7 },
  { x: 370, y: 54, r: 0.75, d: 1.6 },
  { x: 456, y: 62, r: 0.8, d: 0.8 },
  { x: 544, y: 56, r: 0.75, d: 2.3 },
];

// Deterministic seasonal sky particles (light, balanced, strictly behind hero trail!)
const SKY_WEATHER_PARTICLES = [
  { x: 48, y: 22, r: 1.6, dur: 9.5, delay: 0.2 },
  { x: 102, y: 14, r: 2.0, dur: 11.4, delay: 2.1 },
  { x: 158, y: 28, r: 1.4, dur: 8.8, delay: 4.5 },
  { x: 214, y: 12, r: 1.8, dur: 12.2, delay: 1.3 },
  { x: 272, y: 24, r: 1.5, dur: 10.1, delay: 5.8 },
  { x: 326, y: 16, r: 2.1, dur: 11.8, delay: 3.2 },
  { x: 382, y: 26, r: 1.4, dur: 9.2, delay: 0.9 },
  { x: 438, y: 18, r: 1.9, dur: 12.6, delay: 4.1 },
  { x: 492, y: 14, r: 1.5, dur: 10.6, delay: 2.6 },
  { x: 548, y: 24, r: 1.8, dur: 9.8, delay: 6.1 },
  { x: 598, y: 16, r: 1.5, dur: 11.1, delay: 1.7 },
];

const VALLEY_FIREFLIES = [
  { x: 78, y: 196, r: 1.8, delay: 0.3 },
  { x: 138, y: 214, r: 1.5, delay: 1.6 },
  { x: 204, y: 188, r: 2.0, delay: 2.8 },
  { x: 286, y: 206, r: 1.6, delay: 0.9 },
  { x: 364, y: 192, r: 1.9, delay: 3.4 },
  { x: 446, y: 208, r: 1.5, delay: 2.1 },
  { x: 522, y: 184, r: 2.0, delay: 1.2 },
  { x: 574, y: 212, r: 1.6, delay: 3.9 },
];

// Framed conifer forest hugging left & right shores around the open mirror alpine lake
const SHORE_TREES: { x: number; y: number; s: number; accent?: boolean }[] = [
  { x: 12, y: 244, s: 1.12 },
  { x: 30, y: 247, s: 0.88, accent: true },
  { x: 50, y: 245, s: 1.2 },
  { x: 74, y: 249, s: 0.94 },
  { x: 96, y: 248, s: 0.82, accent: true },
  { x: 120, y: 250, s: 0.98 },
  { x: 144, y: 251, s: 0.72 },
  { x: 168, y: 252, s: 0.58, accent: true },
  // Open alpine mirror lake in center (x: 182..460) with subtle low shore accents
  { x: 468, y: 252, s: 0.62, accent: true },
  { x: 492, y: 250, s: 0.84 },
  { x: 516, y: 248, s: 1.04, accent: true },
  { x: 542, y: 246, s: 1.16 },
  { x: 568, y: 248, s: 0.92 },
  { x: 594, y: 245, s: 1.22, accent: true },
  { x: 618, y: 246, s: 1.05 },
  { x: 636, y: 248, s: 0.88 },
];

const MILESTONE_TICKS = [
  { t: 0.25, label: '25%' },
  { t: 0.5, label: '50%' },
  { t: 0.75, label: '75%' },
];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2027, (m || 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function buildTrailPathD(fromT: number, toT: number, steps = 38): string {
  if (toT <= fromT) return '';
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = fromT + ((toT - fromT) * i) / steps;
    const p = sampleAlpineTrailPoint(t);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`);
  }
  return pts.join(' ');
}

function renderSeasonalTree(
  tree: { x: number; y: number; s: number; accent?: boolean },
  palette: MonthlyPeakConfig['palette'],
  key: number
) {
  const { x, y, s, accent } = tree;
  const isSakura = Boolean(palette.hasSakuraTrees && accent);
  const isAutumn = Boolean(palette.hasAutumnTrees && accent);
  const isSnowPine = Boolean(palette.hasSnowPines);

  if (isSakura) {
    // Stylized Japanese mountain cherry tree silhouette with glowing pastel sakura canopy
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
        <rect x="-1.4" y="-8" width="2.8" height="16" fill={palette.pineColor} />
        <circle cx="-4.5" cy="-15" r="6.8" fill={palette.treeAccentHex} opacity="0.72" />
        <circle cx="4.8" cy="-14" r="6.2" fill={palette.treeAccentHex} opacity="0.64" />
        <circle cx="0" cy="-21" r="7.5" fill={palette.treeAccentHex} opacity="0.82" />
        <circle cx="1.5" cy="-22" r="4.2" fill="#FFE0EC" opacity="0.55" />
      </g>
    );
  }

  if (isAutumn) {
    // Stylized rounded golden birch / copper maple tree among the autumn pines
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
        <rect x="-1.4" y="-6" width="2.8" height="14" fill={palette.pineColor} />
        <ellipse cx="0" cy="-16" rx="8.8" ry="11.5" fill={palette.treeAccentHex} opacity="0.62" />
        <ellipse cx="-2.2" cy="-19" rx="5.2" ry="6.5" fill={palette.trailGlow} opacity="0.38" />
      </g>
    );
  }

  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
      <g fill={palette.pineColor}>
        <polygon points="0,-30 -7,-16 7,-16" />
        <polygon points="0,-22 -9.5,-8 9.5,-8" />
        <polygon points="0,-13 -12,2 12,2" />
        <rect x="-1.6" y="1" width="3.2" height="7" />
      </g>
      {isSnowPine && (
        <g fill={palette.treeAccentHex} opacity="0.45">
          <polygon points="0,-30 -4.2,-21 4.2,-21" />
          <polygon points="0,-22 -5.8,-15 5.8,-15" opacity="0.7" />
        </g>
      )}
    </g>
  );
}

function renderWatchtower(x: number, y: number, ridgeColor: string) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Crisp wooden Firewatch lookout stilts */}
      <line x1="-5" y1="3" x2="-3.5" y2="-11" stroke={ridgeColor} strokeWidth="1.2" />
      <line x1="5" y1="3" x2="3.5" y2="-11" stroke={ridgeColor} strokeWidth="1.2" />
      <line x1="-4.5" y1="-2" x2="4.5" y2="-8" stroke={ridgeColor} strokeWidth="0.7" opacity="0.8" />
      <line x1="4.5" y1="-2" x2="-4.5" y2="-8" stroke={ridgeColor} strokeWidth="0.7" opacity="0.8" />
      {/* Balcony deck */}
      <line x1="-7.5" y1="-11" x2="7.5" y2="-11" stroke={ridgeColor} strokeWidth="1.4" />
      {/* Cabin room */}
      <rect x="-5.2" y="-17" width="10.4" height="6" fill={ridgeColor} />
      {/* Glowing warm lookout beacon window */}
      <rect x="-3.4" y="-15.4" width="6.8" height="2.8" rx="0.5" fill="#FFE08C" opacity="0.92" />
      <circle cx="0" cy="-14" r="7.5" fill="#FFB85C" opacity="0.22" className="animate-lantern-breathe" />
      {/* Pitched Firewatch roof */}
      <polygon points="0,-21 -7.6,-16.8 7.6,-16.8" fill={ridgeColor} />
    </g>
  );
}

function renderCampfire(x: number, y: number, scale = 1, svgId = 'alp', key?: string) {
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${scale})`}>
      <circle cx="0" cy="-4" r="22" fill={`url(#${svgId}-campfireGlow)`} opacity="0.88" />
      <line x1="-6" y1="2.5" x2="6" y2="-0.5" stroke="#5A331C" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="-6" y1="-0.5" x2="6" y2="2.5" stroke="#7A4424" strokeWidth="2.2" strokeLinecap="round" />
      <g className="animate-campfire">
        <path
          d="M 0 -13.5 C 4.5 -8.5, 6 -3, 3.8 0.8 C 2.2 2, -2.2 2, -3.8 0.8 C -6 -3, -4.5 -8.5, 0 -13.5 Z"
          fill="#FF7E3B"
        />
        <path
          d="M 0 -9.8 C 2.6 -6, 3.2 -2.2, 1.8 0.4 C 0.8 1.2, -0.8 1.2, -1.8 0.4 C -3.2 -2.2, -2.6 -6, 0 -9.8 Z"
          fill="#FFE07A"
        />
      </g>
      <circle cx="-1.5" cy="-11" r="1.0" fill="#FFE07A" className="animate-ember" />
      <circle
        cx="2.2"
        cy="-9"
        r="0.85"
        fill="#FF9E57"
        className="animate-ember"
        style={{ animationDelay: '1.1s' }}
      />
    </g>
  );
}

function renderAuroraTent(x: number, y: number, scale = 1, svgId = 'alp', key?: string) {
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${scale})`}>
      <circle cx="0" cy="-4" r="20" fill={`url(#${svgId}-tentGlow)`} opacity="0.88" />
      <polygon
        points="0,-13.5 -11.5,2 11.5,2"
        fill="#2C7996"
        stroke="#A4EEFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon points="0,-11 -4.4,2 4.4,2" fill="#FFE29A" opacity="0.96" />
      <line x1="-13.5" y1="2" x2="13.5" y2="2" stroke="#7ED8F2" strokeWidth="1" opacity="0.7" />
    </g>
  );
}

function renderRefugeCabin(
  x: number,
  y: number,
  scale = 1,
  withStorm = false,
  svgId = 'alp',
  key?: string
) {
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${scale})`}>
      {withStorm && (
        <g stroke="#92D6F0" strokeWidth="1" strokeLinecap="round" opacity="0.55">
          <line x1="-18" y1="-22" x2="-26" y2="-10" className="animate-storm-streak" />
          <line
            x1="14"
            y1="-24"
            x2="6"
            y2="-12"
            className="animate-storm-streak"
            style={{ animationDelay: '0.45s' }}
          />
          <line
            x1="22"
            y1="-14"
            x2="14"
            y2="-2"
            className="animate-storm-streak"
            style={{ animationDelay: '0.9s' }}
          />
        </g>
      )}
      {/* Rising cozy chimney smoke puffs */}
      <circle cx="5.8" cy="-14.5" r="2.1" fill="#DCECF4" opacity="0.5" className="animate-chimney-smoke" />
      <circle
        cx="6.4"
        cy="-15.5"
        r="1.7"
        fill="#DCECF4"
        opacity="0.45"
        className="animate-chimney-smoke"
        style={{ animationDelay: '1.65s' }}
      />
      <circle cx="0" cy="-4" r="21" fill={`url(#${svgId}-cabinGlow)`} opacity="0.9" />
      <rect x="-8.5" y="-6.5" width="17" height="9.5" rx="1.2" fill="#5A3927" stroke="#E8B87D" strokeWidth="0.9" />
      <polygon
        points="0,-14 -11.5,-5.5 11.5,-5.5"
        fill="#2D6A5F"
        stroke="#9AF0D4"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <rect x="4.5" y="-12.5" width="2.6" height="5" fill="#472E20" />
      <rect x="-3.2" y="-4" width="6.4" height="5" rx="0.8" fill="#FFE28C" />
      <line x1="0" y1="-4" x2="0" y2="1" stroke="#6B4226" strokeWidth="0.7" />
      <line x1="-3.2" y1="-1.5" x2="3.2" y2="-1.5" stroke="#6B4226" strokeWidth="0.7" />
    </g>
  );
}

function renderHikerLantern(
  x: number,
  y: number,
  isSummit: boolean,
  svgId = 'alp',
  scarfColor = '#F58C73',
  altitudePillText?: string
) {
  // Position tiny live altitude pill neatly beside hiker without ever clipping edges
  const pillOnLeft = x > 445;
  const pillX = pillOnLeft ? -78 : 15;
  const pillY = -24;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle
        cx="5"
        cy="-11"
        r={isSummit ? 26 : 19}
        fill={`url(#${svgId}-lanternGlow)`}
        className="animate-lantern-breathe"
      />
      <ellipse cx="0" cy="2.2" rx="7.5" ry="2.2" fill="#FFE28C" opacity="0.38" />
      {/* Animated Alto's Odyssey fluttering scarf */}
      <path
        d="M -3.2 -14.2 Q -8.8 -15.2 -13.5 -12.4"
        fill="none"
        stroke={scarfColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        className="animate-scarf-flow"
      />
      <circle cx="-1" cy="-16.5" r="2.7" fill="#FFF7E2" />
      <path d="M -3.5 -13.5 L 1.8 -13.5 L 2.8 -5.5 L -4.2 -5.5 Z" fill="#172A36" stroke="#EBF6F2" strokeWidth="0.8" />
      <rect x="-6.4" y="-13" width="2.8" height="6.2" rx="1" fill="#F0AE4A" />
      <line x1="-2.2" y1="-5.5" x2="-4.6" y2="1.2" stroke="#FFF7E2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="1.2" y1="-5.5" x2="3.5" y2="1.2" stroke="#FFF7E2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="1.5" y1="-11.5" x2="5.8" y2="-10.2" stroke="#FFF7E2" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6.6" cy="-9.8" r="2.4" fill="#FFF2B3" stroke="#FFAE47" strokeWidth="0.8" />

      {/* Crisp floating live progress tag next to the hiker */}
      {altitudePillText && (
        <g transform={`translate(${pillX}, ${pillY})`}>
          <rect
            x="0"
            y="0"
            width="64"
            height="15.5"
            rx="7.75"
            fill="#07131E"
            fillOpacity="0.82"
            stroke="#FFE28C"
            strokeOpacity="0.52"
            strokeWidth="0.8"
          />
          <text
            x="32"
            y="10.4"
            textAnchor="middle"
            fill="#FFF5D6"
            fontSize="8.2"
            fontWeight="700"
          >
            {altitudePillText}
          </text>
        </g>
      )}
    </g>
  );
}

export const AlpineExpeditionCard: React.FC<AlpineExpeditionCardProps> = ({
  variant = 'compact',
  onOpenFullExpedition,
  onJumpToDate,
}) => {
  const { state, todayISO, activeDate, streakStatus, setActiveDate } = useCronica();
  const { isDark } = useIosTheme();
  const monthlyTheme = useMonthlyWeatherTheme(activeDate, isDark);

  const [viewedMonthKey, setViewedMonthKey] = useState<string>(() => activeDate.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [demoPreview, setDemoPreview] = useState(false);

  const effectiveMonthKey = variant === 'compact' ? activeDate.slice(0, 7) : viewedMonthKey;
  const effectiveYear = Number(effectiveMonthKey.slice(0, 4)) || Number(todayISO.slice(0, 4)) || 2027;

  // On Azi (`compact`), sync the mountain scenery with the app's Monthly Weather Theme!
  // On Progres (`full`), each of the 12 selected peaks displays its own calendar month's world.
  const visualMonthOverride = variant === 'compact' ? monthlyTheme.overrideMonth : null;

  const expedition = useMemo(() => {
    if (variant === 'full' && demoPreview) {
      const demo = buildAlpinePreviewState(state, effectiveMonthKey);
      return computeAlpineExpedition(demo.state, demo.previewTodayISO, demo.previewTodayISO, {
        monthKey: effectiveMonthKey,
        year: effectiveYear,
      });
    }
    return computeAlpineExpedition(state, todayISO, activeDate, {
      monthKey: effectiveMonthKey,
      year: effectiveYear,
      visualMonthOverride,
    });
  }, [state, todayISO, activeDate, effectiveMonthKey, effectiveYear, variant, demoPreview, visualMonthOverride]);

  const selectedWaypoint: AlpineTrailWaypoint | null = useMemo(() => {
    if (!selectedDate) return null;
    return expedition.waypoints.find((w) => w.date === selectedDate) || null;
  }, [selectedDate, expedition.waypoints]);

  const visualPeak = expedition.visualPeak;
  const { palette } = visualPeak;
  const isThemePreviewed = visualPeak.monthIndex !== expedition.peak.monthIndex;

  const fullTrailPath = useMemo(() => buildTrailPathD(0, 1, 44), []);
  const hikerT = useMemo(() => {
    if (expedition.monthConquered) return 0.97;
    return Math.max(0.05, Math.min(0.95, expedition.monthProgressPct / 100));
  }, [expedition.monthConquered, expedition.monthProgressPct]);
  const climbedTrailPath = useMemo(() => buildTrailPathD(0, hikerT, 34), [hikerT]);

  const summitPt = useMemo(() => sampleAlpineTrailPoint(1), []);
  const milestonePoints = useMemo(
    () =>
      MILESTONE_TICKS.map((m) => ({
        ...m,
        ...sampleAlpineTrailPoint(m.t),
        reached: expedition.monthProgressPct >= m.t * 100,
      })),
    [expedition.monthProgressPct]
  );

  // Build hero ascent slope polygon strictly under the trail, ending cleanly above the alpine lake (y=246)
  const nearSlopePolygon = useMemo(() => {
    const pts: string[] = ['0,248', '0,224'];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const p = sampleAlpineTrailPoint(t);
      pts.push(`${p.x},${Number((p.y + 4).toFixed(1))}`);
    }
    pts.push('640,86', '640,248');
    return pts.join(' ');
  }, []);

  const statusPill = useMemo(() => {
    switch (expedition.hikerMode) {
      case 'vacation_tent':
        return { label: 'Cort sub auroră · Concediu', icon: Tent, accent: '#7CD9F7' };
      case 'rest_pass_cabin':
        return { label: 'Refugiu alpin · Rest Pass', icon: Home, accent: '#86ECD0' };
      case 'summit_reached':
        return { label: 'Vârf cucerit!', icon: Flag, accent: '#FFE08A' };
      case 'climbing':
        return { label: `+${expedition.todayGainM} m urcați azi`, icon: Mountain, accent: '#7AF0B4' };
      default:
        return { label: 'Pregătit de ascensiune', icon: Compass, accent: '#C6DCE0' };
    }
  }, [expedition.hikerMode, expedition.todayGainM]);

  const StatusIcon = statusPill.icon;

  const hikerAltitudeTag = expedition.monthConquered
    ? 'Vârf ✓'
    : `${expedition.monthProgressPct}% · ${expedition.monthMeters}m`;

  const svgId = variant === 'compact' ? 'alpC' : 'alpF';
  const showWeatherParticles = monthlyTheme.effectsEnabled;
  const isWarmSunset = visualPeak.celestial === 'warm_sunset';

  const handleJumpDay = (dateISO: string) => {
    setActiveDate(dateISO);
    onJumpToDate?.(dateISO);
  };

  return (
    <section
      className="ios-card overflow-hidden rounded-[26px] text-white shadow-[0_18px_46px_-14px_rgba(4,12,20,0.78)]"
      style={{
        backgroundColor: palette.ridgeNear,
        borderColor: `${palette.accentHex}38`,
      }}
    >
      {/* HEADER BAR */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
        style={{
          background: `linear-gradient(110deg, ${palette.skyTop} 0%, ${palette.skyMid} 62%, ${palette.ridgeNear} 100%)`,
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl text-base shadow-sm ring-1 ring-white/20"
            style={{
              background: `linear-gradient(135deg, ${palette.auroraPrimary}38, ${palette.auroraSecondary}30)`,
            }}
            title={`${visualPeak.monthFull} · ${visualPeak.weatherBadge}`}
          >
            <span aria-hidden="true">{visualPeak.weatherEmoji}</span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate font-display text-[14px] font-bold tracking-tight text-white">
                {expedition.peak.peakName}
              </h3>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
                style={{
                  backgroundColor: `${palette.accentHex}24`,
                  color: palette.trailGlow,
                }}
              >
                {expedition.peak.monthShort} {expedition.year}
              </span>
              <span className="hidden shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-semibold text-white/85 sm:inline-flex">
                {isThemePreviewed
                  ? `Temă ${visualPeak.monthShort} · ${visualPeak.weatherBadge}`
                  : visualPeak.weatherBadge}
              </span>
            </div>
            <div className="truncate text-[11px] text-white/70 tabular-nums">
              {variant === 'compact'
                ? `${expedition.monthMeters.toLocaleString('ro-RO')} / ${expedition.monthTargetMeters.toLocaleString('ro-RO')} m · ${expedition.monthProgressPct}% spre vârf`
                : visualPeak.tagline}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {variant === 'compact' ? (
            <button
              type="button"
              onClick={onOpenFullExpedition}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white/90 transition hover:bg-white/20 active:scale-95"
            >
              <span>Harta 2027</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDemoPreview((v) => !v);
                  setSelectedDate(null);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                  demoPreview
                    ? 'bg-[#F0AE4A] text-[#17120A]'
                    : 'bg-white/12 text-white/90 hover:bg-white/20'
                }`}
              >
                <Eye className="h-3 w-3" />
                {demoPreview ? 'Înapoi la real' : 'Exemplu 21z'}
              </button>

              <div className="flex items-center rounded-full bg-white/12 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setViewedMonthKey((mk) => shiftMonthKey(mk, -1));
                    setSelectedDate(null);
                  }}
                  aria-label="Luna anterioară"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 text-[11px] font-bold text-white tabular-nums">
                  {expedition.peak.monthShort} {expedition.year}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setViewedMonthKey((mk) => shiftMonthKey(mk, 1));
                    setSelectedDate(null);
                  }}
                  aria-label="Luna următoare"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ALTO'S ODYSSEY / FIREWATCH SEASONAL PANORAMIC CANVAS */}
      <div className="relative select-none overflow-hidden">
        {/* Clean Floating HUD Badges (Max 2 pills so the mountain breathes!) */}
        <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07131E]/62 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-md">
            <StatusIcon className="h-3 w-3" style={{ color: statusPill.accent }} />
            <span>{statusPill.label}</span>
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#07131E]/62 px-2.5 py-1 text-[10.5px] font-bold text-[#FFE08A] backdrop-blur-md tabular-nums">
            <Flame className="h-3 w-3 text-[#FF8C42]" />
            {expedition.monthCampfires > 0
              ? `${expedition.monthCampfires} ${expedition.monthCampfires === 1 ? 'foc' : 'focuri'}`
              : `Foc la 7z (${streakStatus.cycleDaysDone}/7)`}
          </span>
        </div>

        <svg
          viewBox="0 0 640 264"
          preserveAspectRatio="xMidYMid slice"
          className={`block w-full ${
            variant === 'compact' ? 'h-[192px] sm:h-[218px]' : 'h-[248px] sm:h-[292px]'
          }`}
          role="img"
          aria-label={`Expediția Alpină — ${expedition.peak.peakName} (${visualPeak.weatherBadge}), progres ${expedition.monthProgressPct}%`}
        >
          <defs>
            {/* Seasonal 3-stop sky */}
            <linearGradient id={`${svgId}-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.skyTop} />
              <stop offset="56%" stopColor={palette.skyMid} />
              <stop offset="100%" stopColor={palette.skyHorizon} />
            </linearGradient>

            {/* Aurora ribbons */}
            <linearGradient id={`${svgId}-aur1`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraPrimary} stopOpacity="0" />
              <stop offset="28%" stopColor={palette.auroraPrimary} stopOpacity="0.48" />
              <stop offset="66%" stopColor={palette.auroraSecondary} stopOpacity="0.38" />
              <stop offset="100%" stopColor={palette.auroraSecondary} stopOpacity="0" />
            </linearGradient>

            <linearGradient id={`${svgId}-aur2`} x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraSecondary} stopOpacity="0" />
              <stop offset="40%" stopColor={palette.auroraSecondary} stopOpacity="0.34" />
              <stop offset="78%" stopColor={palette.auroraPrimary} stopOpacity="0.24" />
              <stop offset="100%" stopColor={palette.auroraPrimary} stopOpacity="0" />
            </linearGradient>

            {/* Atmospheric valley mist separator (keeps hero foreground trail crystal-clear!) */}
            <linearGradient id={`${svgId}-mist`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.mistColor} stopOpacity="0.34" />
              <stop offset="55%" stopColor={palette.skyHorizon} stopOpacity="0.16" />
              <stop offset="100%" stopColor={palette.ridgeNear} stopOpacity="0" />
            </linearGradient>

            {/* Mirror alpine lake gradient */}
            <linearGradient id={`${svgId}-lake`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.lakeTop} />
              <stop offset="100%" stopColor={palette.lakeBottom} />
            </linearGradient>

            {/* Luminous climbed trail gradient */}
            <linearGradient id={`${svgId}-trail`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraPrimary} />
              <stop offset="52%" stopColor={palette.trailGlow} />
              <stop offset="100%" stopColor="#FFE28C" />
            </linearGradient>

            {/* Celestial & fire halos */}
            <radialGradient id={`${svgId}-sunHalo`}>
              <stop offset="0%" stopColor="#FFF2BF" stopOpacity="0.92" />
              <stop offset="32%" stopColor={palette.auroraPrimary} stopOpacity="0.52" />
              <stop offset="70%" stopColor={palette.skyHorizon} stopOpacity="0.18" />
              <stop offset="100%" stopColor={palette.skyHorizon} stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-moonHalo`}>
              <stop offset="0%" stopColor="#FFF7DB" stopOpacity="0.48" />
              <stop offset="55%" stopColor={palette.auroraSecondary} stopOpacity="0.14" />
              <stop offset="100%" stopColor={palette.auroraSecondary} stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-campfireGlow`}>
              <stop offset="0%" stopColor="#FFB85C" stopOpacity="0.9" />
              <stop offset="45%" stopColor="#FF7E3B" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#FF7E3B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-lanternGlow`}>
              <stop offset="0%" stopColor="#FFF0A8" stopOpacity="0.94" />
              <stop offset="45%" stopColor="#F5B45B" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#F5B45B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-tentGlow`}>
              <stop offset="0%" stopColor="#7CD9F7" stopOpacity="0.84" />
              <stop offset="50%" stopColor="#A59BF5" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#7CD9F7" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-cabinGlow`}>
              <stop offset="0%" stopColor="#FFE28C" stopOpacity="0.86" />
              <stop offset="50%" stopColor="#52D1AA" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#52D1AA" stopOpacity="0" />
            </radialGradient>

            {/* Clip weather particles cleanly inside sky + valley */}
            <clipPath id={`${svgId}-sceneClip`}>
              <rect x="0" y="0" width="640" height="244" />
            </clipPath>
          </defs>

          {/* 1. SEASONAL SKY BACKDROP */}
          <rect width="640" height="264" fill={`url(#${svgId}-sky)`} />

          {/* Subtle Milky Way diagonal stardust band on clear night months */}
          {!isWarmSunset && (
            <path
              d="M 110 -10 Q 320 42 560 94"
              fill="none"
              stroke="#D8F0FF"
              strokeWidth="28"
              strokeLinecap="round"
              opacity="0.045"
            />
          )}

          {/* 2. TWINKLING STARS (softer in warm sunset months) */}
          <g opacity={isWarmSunset ? 0.36 : 0.92}>
            {NIGHT_STARS.map((st, idx) => (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill="#F2FAFF"
                className="animate-star-twinkle"
                style={{ animationDelay: `${st.d}s` }}
              />
            ))}
          </g>

          {/* 3. GLIDING SHOOTING STAR(S) — doubled in August Perseids */}
          <g className="animate-shooting-star">
            <line
              x1="154"
              y1="24"
              x2="194"
              y2="40"
              stroke="#FFF7D6"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <circle cx="194" cy="40" r="1.8" fill="#FFFFFF" />
          </g>
          {visualPeak.weatherEffect === 'perseids' && (
            <g className="animate-shooting-star" style={{ animationDelay: '3.6s' }}>
              <line
                x1="370"
                y1="16"
                x2="424"
                y2="38"
                stroke="#FFE7A6"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.92"
              />
              <circle cx="424" cy="38" r="2.1" fill="#FFFDF2" />
            </g>
          )}

          {/* 4. SEASONAL CELESTIAL BODY (Warm Firewatch Sun / Full Frost Moon / Crescent Moon) */}
          {isWarmSunset ? (
            <g transform="translate(134, 114)">
              <circle cx="0" cy="0" r="68" fill={`url(#${svgId}-sunHalo)`} />
              <circle cx="0" cy="0" r="34" fill={palette.auroraSecondary} opacity="0.22" />
              <circle cx="0" cy="0" r="17" fill="#FFF2C6" opacity="0.92" />
              {visualPeak.weatherEffect === 'summer_sun' && (
                <g opacity="0.11" fill="#FFE6A8">
                  <polygon points="0,0 130,-95 165,-75" />
                  <polygon points="0,0 190,-45 210,-20" />
                  <polygon points="0,0 -110,-85 -80,-98" />
                </g>
              )}
            </g>
          ) : visualPeak.celestial === 'full_moon' ? (
            <g transform="translate(110, 62)">
              <circle cx="0" cy="0" r="36" fill={`url(#${svgId}-moonHalo)`} />
              <circle cx="0" cy="0" r="11.5" fill="#F6FAFF" opacity="0.95" />
              <circle cx="-3.5" cy="-2" r="2.4" fill="#CBDCEB" opacity="0.38" />
              <circle cx="3.2" cy="3.2" r="1.8" fill="#CBDCEB" opacity="0.32" />
            </g>
          ) : (
            <g transform="translate(108, 62)">
              <circle cx="0" cy="0" r="30" fill={`url(#${svgId}-moonHalo)`} />
              <path
                d="M 5 -11 A 11.5 11.5 0 1 0 5 11 A 8.8 8.8 0 1 1 5 -11 Z"
                fill={visualPeak.celestial === 'spring_moon' ? '#FFEAF2' : '#FFF6D6'}
                opacity="0.95"
              />
            </g>
          )}

          {/* 5. SHIMMERING SEASONAL AURORA / TWILIGHT CURTAINS */}
          <g
            className="animate-aurora"
            style={{ mixBlendMode: 'screen' }}
            opacity={palette.auroraOpacity}
          >
            <path
              d="M -20 96 C 110 38, 225 104, 360 44 C 460 12, 545 58, 660 22 L 660 72 C 545 106, 460 56, 360 94 C 225 144, 110 82, -20 132 Z"
              fill={`url(#${svgId}-aur1)`}
            />
            <path
              d="M 60 66 C 195 20, 325 74, 470 30 C 555 8, 610 38, 660 26 L 660 54 C 600 68, 540 36, 470 58 C 325 102, 195 50, 60 92 Z"
              fill={`url(#${svgId}-aur2)`}
            />
          </g>

          {/* Soft alpine clouds in rainy/misty months (Mar, Nov) */}
          {palette.hasCloudWisps && (
            <g fill="#E6F4FA" opacity="0.12" className="animate-alpine-mist">
              <ellipse cx="220" cy="64" rx="58" ry="10" />
              <ellipse cx="250" cy="59" rx="34" ry="8" />
              <ellipse cx="455" cy="54" rx="64" ry="9" />
            </g>
          )}

          {/* 6. FAR JAGGED ALPINE MOUNTAIN RANGE + ALTO 2-TONE LIT FACETS */}
          <polygon
            points="0,248 0,160 66,114 124,144 196,88 268,134 334,82 408,126 486,68 544,94 592,48 640,84 640,248"
            fill={palette.ridgeFar}
          />
          {/* Crisp geometric illuminated right facets */}
          <g fill={palette.ridgeFarFacet} opacity="0.54">
            <polygon points="66,114 96,134 124,144 82,148" />
            <polygon points="196,88 236,124 268,134 212,144" />
            <polygon points="334,82 374,118 408,126 350,140" />
            <polygon points="486,68 522,95 544,94 504,128" />
            <polygon points="592,48 640,84 640,124 606,106" />
          </g>

          {/* Crisp snow caps on winter / early-spring / late-autumn peaks */}
          {palette.hasSnowCaps && (
            <g>
              <g fill="#EBF7FF" opacity="0.34">
                <polygon points="196,88 176,104 190,101 199,108 214,99" />
                <polygon points="334,82 312,99 328,95 339,103 353,94" />
                <polygon points="486,68 463,87 480,82 492,90 509,80" />
                <polygon points="592,48 571,66 587,60 598,69 613,60" />
              </g>
              <g fill="#FFFFFF" opacity="0.22">
                <polygon points="196,88 214,99 199,108" />
                <polygon points="334,82 353,94 339,103" />
                <polygon points="486,68 509,80 492,90" />
                <polygon points="592,48 613,60 598,69" />
              </g>
            </g>
          )}

          {/* Gliding distant alpine birds in spring & warm summer */}
          {palette.hasBirds && (
            <g
              stroke="#FFF4DF"
              strokeWidth="1.2"
              fill="none"
              strokeLinecap="round"
              opacity="0.62"
              className="animate-bird-glide"
            >
              <path d="M 272 78 Q 276 74 280 78 Q 284 74 288 78" />
              <path d="M 294 86 Q 297 83 300 86 Q 303 83 306 86" opacity="0.75" />
              <path d="M 256 89 Q 259 86 262 89 Q 265 86 268 89" opacity="0.65" />
            </g>
          )}

          {/* 7. MID-RANGE MOUNTAIN SILHOUETTE + FACETS + SEASONAL LANDMARKS */}
          <polygon
            points="0,248 0,184 84,148 162,172 248,130 326,160 418,114 498,136 564,92 640,116 640,248"
            fill={palette.ridgeMid}
          />
          <g fill={palette.ridgeMidFacet} opacity="0.48">
            <polygon points="84,148 124,166 162,172 104,182" />
            <polygon points="248,130 290,154 326,160 268,176" />
            <polygon points="418,114 462,132 498,136 438,158" />
            <polygon points="564,92 606,112 640,116 580,144" />
          </g>

          {/* Firewatch Wooden Lookout Tower on mid-peak (Jul & Oct) */}
          {palette.hasWatchtower && renderWatchtower(248, 130, palette.ridgeMid)}

          {/* Shimmering Spring Melt Waterfall (Mar, Apr, May) */}
          {palette.hasWaterfall && (
            <g opacity="0.62">
              <path
                d="M 326 160 C 324 176, 329 190, 325 208"
                fill="none"
                stroke="#B8F4FF"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.28"
              />
              <path
                d="M 326 160 C 324 176, 329 190, 325 208"
                fill="none"
                stroke="#E4FCFF"
                strokeWidth="1.5"
                strokeDasharray="5 5"
                strokeLinecap="round"
                className="animate-waterfall-flow"
              />
              <ellipse cx="325" cy="208" rx="9" ry="2.5" fill="#D8F8FF" opacity="0.3" />
            </g>
          )}

          {/* 8. DRIFTING VALLEY MIST SEPARATOR (Guarantees crystal-clear trail contrast!) */}
          <g className="animate-alpine-mist">
            <rect x="-24" y="114" width="688" height="82" fill={`url(#${svgId}-mist)`} />
          </g>

          {/* 9. IN-SCENE SEASONAL WEATHER PARTICLES (Subtle, behind hero progress trail) */}
          {showWeatherParticles && (
            <g clipPath={`url(#${svgId}-sceneClip)`} pointerEvents="none">
              {(visualPeak.weatherEffect === 'snow' ||
                visualPeak.weatherEffect === 'frost' ||
                visualPeak.weatherEffect === 'winter_snow_glow') &&
                SKY_WEATHER_PARTICLES.map((p, i) => (
                  <circle
                    key={`sn-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r={p.r}
                    fill={
                      visualPeak.weatherEffect === 'winter_snow_glow' && i % 3 === 0
                        ? '#FFE49E'
                        : '#EFF9FF'
                    }
                    className="animate-alpine-snow"
                    style={{
                      animationDuration: `${p.dur}s`,
                      animationDelay: `${p.delay}s`,
                    }}
                  />
                ))}

              {visualPeak.weatherEffect === 'cherry_blossoms' &&
                SKY_WEATHER_PARTICLES.map((p, i) => (
                  <ellipse
                    key={`sak-${i}`}
                    cx={p.x}
                    cy={p.y}
                    rx={p.r * 1.45}
                    ry={p.r * 0.78}
                    fill={i % 2 === 0 ? '#FFB8D2' : '#FFE0EC'}
                    className="animate-alpine-petal"
                    style={{
                      animationDuration: `${p.dur + 1.5}s`,
                      animationDelay: `${p.delay}s`,
                    }}
                  />
                ))}

              {(visualPeak.weatherEffect === 'spring_rain' ||
                visualPeak.weatherEffect === 'autumn_rain') &&
                SKY_WEATHER_PARTICLES.map((p, i) => (
                  <line
                    key={`rn-${i}`}
                    x1={p.x}
                    y1={p.y}
                    x2={p.x - 4.5}
                    y2={p.y + 13}
                    stroke="#B6E6F2"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    className="animate-alpine-rain"
                    style={{
                      animationDuration: `${1.15 + (i % 4) * 0.18}s`,
                      animationDelay: `${(i * 0.23) % 1.4}s`,
                    }}
                  />
                ))}

              {(visualPeak.weatherEffect === 'golden_leaves' ||
                visualPeak.weatherEffect === 'autumn_maple') &&
                SKY_WEATHER_PARTICLES.map((p, i) => (
                  <polygon
                    key={`lf-${i}`}
                    points={`${p.x},${p.y - 2.6} ${p.x + 2.4},${p.y} ${p.x},${p.y + 2.6} ${p.x - 2.4},${p.y}`}
                    fill={
                      visualPeak.weatherEffect === 'autumn_maple'
                        ? i % 2 === 0
                          ? '#F08056'
                          : '#F5BD62'
                        : i % 2 === 0
                          ? '#F5C45E'
                          : '#E69A4C'
                    }
                    className="animate-alpine-petal"
                    style={{
                      animationDuration: `${p.dur + 2}s`,
                      animationDelay: `${p.delay}s`,
                    }}
                  />
                ))}

              {visualPeak.weatherEffect === 'spring_bloom' &&
                VALLEY_FIREFLIES.map((f, i) => (
                  <circle
                    key={`bl-${i}`}
                    cx={f.x}
                    cy={f.y - 30}
                    r={f.r * 0.85}
                    fill={i % 2 === 0 ? '#A4F5C0' : '#FFF0A8'}
                    className="animate-alpine-firefly"
                    style={{ animationDelay: `${f.delay}s` }}
                  />
                ))}

              {visualPeak.weatherEffect === 'fireflies' &&
                VALLEY_FIREFLIES.map((f, i) => (
                  <g key={`ff-${i}`} className="animate-alpine-firefly" style={{ animationDelay: `${f.delay}s` }}>
                    <circle cx={f.x} cy={f.y} r={f.r * 2.6} fill="#FFE680" opacity="0.24" />
                    <circle cx={f.x} cy={f.y} r={f.r} fill="#FFF3A8" />
                  </g>
                ))}
            </g>
          )}

          {/* 10. HERO FOREGROUND ASCENT SLOPE (Deep dark contrast for crystal-clear progress!) */}
          <polygon points={nearSlopePolygon} fill={palette.ridgeNear} />

          {/* Subtle elevation milestone ticks along the trail (25%, 50%, 75%) */}
          <g pointerEvents="none">
            {milestonePoints.map((mp) => (
              <g key={mp.label} transform={`translate(${mp.x}, ${mp.y})`}>
                <line
                  x1="0"
                  y1="3"
                  x2="0"
                  y2="11"
                  stroke={mp.reached ? palette.trailGlow : '#A9C4CE'}
                  strokeWidth="1"
                  opacity={mp.reached ? 0.65 : 0.28}
                />
                <text
                  x="0"
                  y="20"
                  textAnchor="middle"
                  fill={mp.reached ? palette.trailGlow : '#A9C4CE'}
                  fontSize="7.8"
                  fontWeight="700"
                  opacity={mp.reached ? 0.78 : 0.36}
                >
                  {mp.label}
                </text>
              </g>
            ))}
          </g>

          {/* 11. SUMMIT BEACON & ANIMATED WAVING FLAG AT TOP RIGHT CREST */}
          <g transform={`translate(${summitPt.x}, ${summitPt.y})`}>
            {expedition.monthConquered && (
              <circle
                cx="0"
                cy="-14"
                r="24"
                fill={`url(#${svgId}-lanternGlow)`}
                className="animate-lantern-breathe"
              />
            )}
            <line
              x1="0"
              y1="2"
              x2="0"
              y2="-23"
              stroke={expedition.monthConquered ? '#FFE08A' : '#B8D1DB'}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <polygon
              points="0,-23 15,-17.5 0,-12"
              fill={expedition.monthConquered ? '#F5B45B' : palette.accentHex}
              opacity={expedition.monthConquered ? 1 : 0.85}
              className="animate-flag-wave"
            />
            <line
              x1="0"
              y1="3"
              x2="0"
              y2="11"
              stroke={expedition.monthConquered ? '#FFE08A' : '#B8D1DB'}
              strokeWidth="1"
              opacity={expedition.monthConquered ? 0.75 : 0.4}
            />
            <text
              x="12"
              y="21"
              textAnchor="end"
              fill={expedition.monthConquered ? '#FFE08A' : '#EEF8FC'}
              fontSize="8.8"
              fontWeight="700"
              opacity={expedition.monthConquered ? 0.96 : 0.88}
            >
              {expedition.monthTargetMeters.toLocaleString('ro-RO')} m
            </text>
          </g>

          {/* 12. CRYSTAL-CLEAR WINDING ALPINE ASCENT TRAIL */}
          {/* Upcoming mist path */}
          <path
            d={fullTrailPath}
            fill="none"
            stroke="#D6ECF5"
            strokeWidth="2"
            strokeDasharray="4 5"
            strokeLinecap="round"
            opacity="0.34"
          />
          {/* Climbed 3-layer luminous trail */}
          {climbedTrailPath && (
            <>
              <path
                d={climbedTrailPath}
                fill="none"
                stroke={palette.trailGlow}
                strokeWidth="7.5"
                strokeLinecap="round"
                opacity="0.2"
              />
              <path
                d={climbedTrailPath}
                fill="none"
                stroke={`url(#${svgId}-trail)`}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={climbedTrailPath}
                fill="none"
                stroke="#FFF9E6"
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.65"
              />
            </>
          )}

          {/* 13. SPECIAL WAYPOINTS: CAMPFIRES (7d), TENTS (VACATION), REFUGES (REST PASS) */}
          {expedition.waypoints.map((wp) => {
            const isSel = selectedDate === wp.date;
            if (wp.isCampfireMilestone) {
              return (
                <g
                  key={wp.date}
                  onClick={variant === 'full' ? () => setSelectedDate(isSel ? null : wp.date) : undefined}
                  className={variant === 'full' ? 'cursor-pointer' : undefined}
                >
                  {isSel && (
                    <circle cx={wp.x} cy={wp.y - 4} r="15" fill="none" stroke="#FFE08A" strokeWidth="1.5" />
                  )}
                  {renderCampfire(wp.x, wp.y - 2, variant === 'full' ? 1 : 0.86, svgId)}
                </g>
              );
            }

            if (wp.isVacation && !wp.isFuture) {
              return (
                <g
                  key={wp.date}
                  onClick={variant === 'full' ? () => setSelectedDate(isSel ? null : wp.date) : undefined}
                  className={variant === 'full' ? 'cursor-pointer' : undefined}
                >
                  {isSel && (
                    <circle cx={wp.x} cy={wp.y - 4} r="14" fill="none" stroke="#7CD9F7" strokeWidth="1.5" />
                  )}
                  {renderAuroraTent(wp.x, wp.y - 2, variant === 'full' ? 0.96 : 0.82, svgId)}
                </g>
              );
            }

            if (wp.isRestPass && !wp.isValidated && !wp.isFuture) {
              return (
                <g
                  key={wp.date}
                  onClick={variant === 'full' ? () => setSelectedDate(isSel ? null : wp.date) : undefined}
                  className={variant === 'full' ? 'cursor-pointer' : undefined}
                >
                  {isSel && (
                    <circle cx={wp.x} cy={wp.y - 4} r="14" fill="none" stroke="#86ECD0" strokeWidth="1.5" />
                  )}
                  {renderRefugeCabin(wp.x, wp.y - 2, variant === 'full' ? 0.96 : 0.82, true, svgId)}
                </g>
              );
            }

            if (variant === 'full') {
              const lit = wp.isValidated || wp.altitudeGainM > 0;
              return (
                <g
                  key={wp.date}
                  onClick={() => setSelectedDate(isSel ? null : wp.date)}
                  className="cursor-pointer"
                >
                  <circle cx={wp.x} cy={wp.y} r="9" fill="transparent" />
                  {isSel && (
                    <circle cx={wp.x} cy={wp.y} r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
                  )}
                  <circle
                    cx={wp.x}
                    cy={wp.y}
                    r={wp.isValidated ? 3.2 : lit ? 2.4 : 1.7}
                    fill={
                      wp.isValidated
                        ? '#FFE08A'
                        : lit
                          ? palette.trailGlow
                          : wp.isFuture
                            ? '#9CB8C4'
                            : '#6B8894'
                    }
                    opacity={wp.isFuture ? 0.35 : lit ? 0.95 : 0.55}
                  />
                </g>
              );
            }

            return null;
          })}

          {/* 14. LIVE HIKER / TENT / REFUGE AT CURRENT ASCENT POSITION */}
          {expedition.hikerMode === 'vacation_tent'
            ? renderAuroraTent(expedition.hikerX, expedition.hikerY - 2, 1.15, svgId)
            : expedition.hikerMode === 'rest_pass_cabin'
              ? renderRefugeCabin(expedition.hikerX, expedition.hikerY - 2, 1.15, true, svgId)
              : renderHikerLantern(
                  expedition.hikerX,
                  expedition.hikerY - 2,
                  expedition.hikerMode === 'summit_reached',
                  svgId,
                  palette.accentHex,
                  hikerAltitudeTag
                )}

          {/* 15. MIRROR ALPINE LAKE STRIP AT VALLEY FLOOR */}
          <g>
            <rect x="0" y="244" width="640" height="20" fill={`url(#${svgId}-lake)`} />
            {/* Shoreline frost or horizon shimmer */}
            <line
              x1="150"
              y1="244.5"
              x2="490"
              y2="244.5"
              stroke={palette.hasFrozenLake ? '#D6F4FF' : palette.trailGlow}
              strokeWidth="0.9"
              opacity={palette.hasFrozenLake ? 0.42 : 0.25}
            />
            {/* Shimmering water reflections of celestial body & hiker glow */}
            <g className="animate-lake-shimmer">
              <ellipse cx={isWarmSunset ? 235 : 220} cy="251" rx="28" ry="1.8" fill={palette.auroraSecondary} opacity="0.34" />
              <ellipse cx={isWarmSunset ? 245 : 228} cy="256" rx="18" ry="1.2" fill="#FFF3C4" opacity="0.3" />
              <ellipse
                cx={Math.max(195, Math.min(445, expedition.hikerX))}
                cy="252"
                rx="24"
                ry="1.6"
                fill="#FFE28C"
                opacity="0.32"
              />
              <ellipse cx="365" cy="257" rx="34" ry="1.3" fill={palette.auroraPrimary} opacity="0.24" />
            </g>
          </g>

          {/* 16. FOREGROUND SEASONAL SHORE TREES FRAMING THE LAKE */}
          <g>
            {SHORE_TREES.map((t, i) => renderSeasonalTree(t, palette, i))}
          </g>
        </svg>
      </div>

      {/* COMPACT FOOTER ON AZI */}
      {variant === 'compact' && (
        <div
          className="space-y-2.5 px-4 py-3"
          style={{
            background: `linear-gradient(110deg, ${palette.lakeBottom} 0%, ${palette.ridgeNear} 100%)`,
          }}
        >
          {/* 4-Milestone Elevation Progress Track */}
          <div className="relative">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  expedition.monthConquered ? 'animate-shimmer' : ''
                }`}
                style={{
                  width: `${Math.max(4, expedition.monthProgressPct)}%`,
                  background: `linear-gradient(90deg, ${palette.auroraPrimary}, ${palette.trailGlow}, #FFE08A)`,
                }}
              />
              {/* Crisp 25% / 50% / 75% hairline ticks */}
              <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/25" />
              <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/25" />
              <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/25" />
            </div>
          </div>

          {/* Compact Today's Climb Breakdown Pills (only when user earned altitude today!) */}
          {expedition.todayBreakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                Azi:
              </span>
              {expedition.todayBreakdown.slice(0, 5).map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.07] px-2 py-0.5 text-[10px] font-semibold text-white/90 tabular-nums"
                >
                  <span>{item.label}</span>
                  <span style={{ color: palette.trailGlow }}>+{item.meters}m</span>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
            <span className="font-semibold text-white/80">
              Altitudine 2027:{' '}
              <strong className="text-white">
                {expedition.totalAllTimeMeters.toLocaleString('ro-RO')} m
              </strong>
            </span>
            <span className="text-white/65">
              {expedition.nextBenchmark
                ? `Următor reper: ${expedition.nextBenchmark.name} (${expedition.nextBenchmark.meters.toLocaleString('ro-RO')} m)`
                : 'Toate reperele atinse ✓'}
            </span>
          </div>
        </div>
      )}

      {/* FULL INTERACTIVE EXPEDITION VIEW (IN PROGRES) */}
      {variant === 'full' && (
        <div
          className="space-y-4 p-4"
          style={{
            background: `linear-gradient(180deg, ${palette.lakeBottom} 0%, ${palette.ridgeNear} 100%)`,
          }}
        >
          {/* Interactive Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-white/70">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#FF8C42]" /> Foc de tabără (7z streak)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#7CD9F7]" /> Cort (Concediu)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#86ECD0]" /> Refugiu (Rest Pass)
              </span>
            </div>
            <span className="text-[10px] text-white/55">Apasă pe orice punct de pe potecă</span>
          </div>

          {/* Selected Day Waypoint Inspector */}
          {selectedWaypoint && (
            <div className="animate-ios-pop rounded-2xl border border-white/15 bg-black/35 p-3.5 text-xs backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-white">
                      {selectedWaypoint.labelRo}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: `${palette.accentHex}26`,
                        color: palette.trailGlow,
                      }}
                    >
                      {selectedWaypoint.kindLabel}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-white/75 tabular-nums">
                    Urcare în ziua asta:{' '}
                    <strong className="text-[#FFE08A]">+{selectedWaypoint.altitudeGainM} m</strong> ·
                    Total lună: {selectedWaypoint.cumulativeMonthMeters.toLocaleString('ro-RO')} m
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  aria-label="Închide detalii zi"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {!selectedWaypoint.isFuture && !selectedWaypoint.isVacation && (
                <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center text-[10.5px] tabular-nums">
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#7EE0FF]">
                      <Droplets className="h-3 w-3" />
                      {(selectedWaypoint.waterMl / 1000).toFixed(1)}L
                    </div>
                    <div className="text-[9.5px] text-white/60">Apă</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#7AF0B4]">
                      <Utensils className="h-3 w-3" />
                      {selectedWaypoint.mealsDone}/4
                    </div>
                    <div className="text-[9.5px] text-white/60">Mese</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#FFA78D]">
                      <Dumbbell className="h-3 w-3" />
                      {selectedWaypoint.hasWorkout ? 'Da' : '—'}
                    </div>
                    <div className="text-[9.5px] text-white/60">Sală</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#FFE08A]">
                      <Sparkles className="h-3 w-3" />
                      {selectedWaypoint.habitsDone}/{selectedWaypoint.habitsTotal}
                    </div>
                    <div className="text-[9.5px] text-white/60">Obiceiuri</div>
                  </div>
                </div>
              )}

              {!demoPreview && (
                <button
                  type="button"
                  onClick={() => handleJumpDay(selectedWaypoint.date)}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-[11px] font-bold text-white/95 transition hover:bg-white/22"
                >
                  Deschide ziua pe Azi →
                </button>
              )}
            </div>
          )}

          {/* 3 KEY EXPEDITION STATS */}
          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-white">
                {expedition.totalAllTimeMeters.toLocaleString('ro-RO')} m
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-white/65">
                Altitudine totală
              </div>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-[#FFE08A]">
                {expedition.conqueredPeaksCount}/12
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-white/65">
                Vârfuri {expedition.year}
              </div>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-[#FF9E68]">
                {expedition.totalCampfiresAllTime} 🔥
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-white/65">
                Focuri de tabără
              </div>
            </div>
          </div>

          {/* REAL-WORLD ALTITUDE BENCHMARK TRACKER */}
          <div className="space-y-2 rounded-2xl border border-white/12 bg-white/[0.05] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                Reper curent: {expedition.currentBenchmark.name}{' '}
                <span className="text-[11px] font-medium text-white/60">
                  ({expedition.currentBenchmark.region})
                </span>
              </span>
              {expedition.nextBenchmark && (
                <span className="text-[11px] font-bold tabular-nums" style={{ color: palette.trailGlow }}>
                  -{expedition.metersToNextBenchmark.toLocaleString('ro-RO')} m →{' '}
                  {expedition.nextBenchmark.name}
                </span>
              )}
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(4, expedition.benchmarkProgressPct)}%`,
                  background: `linear-gradient(90deg, ${palette.auroraPrimary}, ${palette.trailGlow}, #FFE08A)`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {ALTITUDE_BENCHMARKS.slice(1).map((b) => {
                const reached = expedition.totalAllTimeMeters >= b.meters;
                return (
                  <span
                    key={b.id}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold tabular-nums ${
                      reached
                        ? 'bg-[#52D1AA]/20 text-[#86ECD0] ring-1 ring-[#52D1AA]/35'
                        : 'bg-white/[0.06] text-white/60'
                    }`}
                  >
                    {reached ? '✓ ' : ''}
                    {b.name} · {b.meters.toLocaleString('ro-RO')}m
                  </span>
                );
              })}
            </div>
          </div>

          {/* 12 SEASONAL MONTHLY PEAKS RIDGE GRID (JAN -> DEC) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                Cele 12 Vârfuri Sezoniere · {expedition.year}
              </h4>
              <span className="text-[10.5px] text-white/55 tabular-nums">
                {expedition.totalYearMeters.toLocaleString('ro-RO')} m în {expedition.year}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {expedition.yearPeaks.map((mp) => {
                const active = mp.monthKey === effectiveMonthKey;
                const p = mp.config.palette;
                return (
                  <button
                    key={mp.monthKey}
                    type="button"
                    onClick={() => {
                      setViewedMonthKey(mp.monthKey);
                      setSelectedDate(null);
                    }}
                    className={`group relative overflow-hidden rounded-2xl border p-2.5 text-left transition hover:-translate-y-0.5 active:scale-95 ${
                      active
                        ? 'border-white/55 bg-white/[0.13] ring-1 ring-white/30'
                        : mp.conquered
                          ? 'border-[#FFE08A]/40 bg-white/[0.08] hover:border-[#FFE08A]/65'
                          : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    {/* Rich Mini Seasonal Mountain Illustration */}
                    <svg
                      viewBox="0 0 100 36"
                      preserveAspectRatio="none"
                      className="mb-2 h-8.5 w-full overflow-hidden rounded-lg"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`mp-${mp.monthKey}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor={p.skyTop} />
                          <stop offset="65%" stopColor={p.skyMid} />
                          <stop offset="100%" stopColor={p.skyHorizon} />
                        </linearGradient>
                      </defs>
                      <rect width="100" height="36" fill={`url(#mp-${mp.monthKey})`} />
                      {/* Mini sun / moon orb */}
                      <circle
                        cx={mp.config.celestial === 'warm_sunset' ? 24 : 20}
                        cy={mp.config.celestial === 'warm_sunset' ? 19 : 10}
                        r={mp.config.celestial === 'warm_sunset' ? 5.5 : 3}
                        fill={mp.config.celestial === 'warm_sunset' ? '#FFE8A6' : '#FFF7DC'}
                        opacity="0.85"
                      />
                      {/* Faceted distant peak */}
                      <polygon points="0,36 22,17 44,25 68,10 88,20 100,16 100,36" fill={p.ridgeFar} />
                      <polygon points="68,10 82,21 72,26" fill={p.ridgeFarFacet} opacity="0.65" />
                      {p.hasSnowCaps && (
                        <polygon points="68,10 61,16 68,15 74,16" fill="#EDF8FF" opacity="0.55" />
                      )}
                      {/* Foreground slope */}
                      <polygon points="0,36 16,24 38,28 62,18 84,25 100,22 100,36" fill={p.ridgeNear} />
                      {mp.conquered && (
                        <>
                          <line x1="68" y1="10" x2="68" y2="3.5" stroke="#FFE08A" strokeWidth="1.2" />
                          <polygon points="68,3.5 75,6 68,8.5" fill="#FFE08A" />
                        </>
                      )}
                    </svg>

                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-white">
                        <span className="text-[11px]" aria-hidden="true">
                          {mp.config.weatherEmoji}
                        </span>
                        {mp.config.monthShort}
                      </span>
                      {mp.conquered ? (
                        <span className="text-[9.5px] font-bold text-[#FFE08A]">🚩 100%</span>
                      ) : mp.progressPct > 0 ? (
                        <span className="text-[9.5px] font-bold tabular-nums" style={{ color: p.trailGlow }}>
                          {mp.progressPct}%
                        </span>
                      ) : (
                        <span className="text-[9px] text-white/55 tabular-nums">
                          {mp.targetMeters.toLocaleString('ro-RO')}m
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 truncate text-[9.5px] text-white/70">
                      {mp.config.peakName}
                    </div>

                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${mp.progressPct > 0 ? Math.max(8, mp.progressPct) : 0}%`,
                          backgroundColor: mp.conquered ? '#FFE08A' : p.auroraPrimary,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
