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
import {
  ALTITUDE_BENCHMARKS,
  buildAlpinePreviewState,
  computeAlpineExpedition,
  sampleAlpineTrailPoint,
  type AlpineTrailWaypoint,
} from '../../engine/alpineExpeditionEngine';

interface AlpineExpeditionCardProps {
  variant?: 'compact' | 'full';
  onOpenFullExpedition?: () => void;
  onJumpToDate?: (dateISO: string) => void;
}

const NIGHT_STARS = [
  { x: 34, y: 22, r: 0.9, d: 0.2 },
  { x: 76, y: 40, r: 1.1, d: 1.5 },
  { x: 118, y: 18, r: 0.85, d: 2.4 },
  { x: 162, y: 48, r: 1.0, d: 0.9 },
  { x: 206, y: 24, r: 1.25, d: 2.8 },
  { x: 252, y: 42, r: 0.8, d: 1.3 },
  { x: 298, y: 16, r: 1.1, d: 0.5 },
  { x: 342, y: 36, r: 0.95, d: 2.1 },
  { x: 388, y: 20, r: 1.2, d: 1.1 },
  { x: 432, y: 46, r: 0.8, d: 3.0 },
  { x: 474, y: 22, r: 1.05, d: 0.7 },
  { x: 518, y: 38, r: 1.3, d: 1.9 },
  { x: 560, y: 18, r: 0.9, d: 1.4 },
  { x: 606, y: 30, r: 1.1, d: 2.6 },
  { x: 90, y: 74, r: 0.75, d: 2.0 },
  { x: 184, y: 68, r: 0.8, d: 0.4 },
  { x: 276, y: 62, r: 0.85, d: 2.7 },
  { x: 368, y: 58, r: 0.75, d: 1.6 },
  { x: 454, y: 66, r: 0.8, d: 0.8 },
];

// Layered conifer pine clusters across the bottom valley (classic Firewatch silhouette)
const PINE_TREES = [
  { x: 14, y: 242, s: 1.05 },
  { x: 30, y: 245, s: 0.82 },
  { x: 52, y: 244, s: 1.15 },
  { x: 74, y: 248, s: 0.9 },
  { x: 96, y: 246, s: 0.78 },
  { x: 122, y: 248, s: 1.02 },
  { x: 148, y: 245, s: 0.72 },
  { x: 176, y: 247, s: 0.95 },
  { x: 204, y: 249, s: 0.8 },
  { x: 236, y: 248, s: 0.68 },
  { x: 268, y: 249, s: 0.86 },
  { x: 302, y: 247, s: 0.74 },
  { x: 338, y: 248, s: 0.94 },
  { x: 372, y: 249, s: 0.78 },
  { x: 408, y: 247, s: 0.88 },
  { x: 444, y: 246, s: 1.04 },
  { x: 478, y: 248, s: 0.82 },
  { x: 512, y: 246, s: 0.98 },
  { x: 544, y: 244, s: 1.12 },
  { x: 576, y: 246, s: 0.9 },
  { x: 604, y: 243, s: 1.18 },
  { x: 628, y: 245, s: 0.95 },
];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2027, (m || 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function buildTrailPathD(fromT: number, toT: number, steps = 36): string {
  if (toT <= fromT) return '';
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = fromT + ((toT - fromT) * i) / steps;
    const p = sampleAlpineTrailPoint(t);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`);
  }
  return pts.join(' ');
}

function renderPine(x: number, y: number, s: number, fill: string, key: number) {
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${s})`} fill={fill}>
      <polygon points="0,-30 -7,-16 7,-16" />
      <polygon points="0,-22 -9.5,-8 9.5,-8" />
      <polygon points="0,-13 -12,2 12,2" />
      <rect x="-1.6" y="1" width="3.2" height="7" />
    </g>
  );
}

function renderCampfire(x: number, y: number, scale = 1, svgId = 'alp', key?: string) {
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Warm firelight radial glow on mountain */}
      <circle cx="0" cy="-4" r="22" fill={`url(#${svgId}-campfireGlow)`} opacity="0.88" />
      {/* Crossed logs */}
      <line x1="-6" y1="2.5" x2="6" y2="-0.5" stroke="#5A331C" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="-6" y1="-0.5" x2="6" y2="2.5" stroke="#7A4424" strokeWidth="2.2" strokeLinecap="round" />
      {/* Flickering outer & inner flames */}
      <g className="animate-campfire">
        <path
          d="M 0 -13 C 4.5 -8, 6 -3, 3.8 0.8 C 2.2 2, -2.2 2, -3.8 0.8 C -6 -3, -4.5 -8, 0 -13 Z"
          fill="#FF7E3B"
        />
        <path
          d="M 0 -9.5 C 2.6 -6, 3.2 -2.2, 1.8 0.4 C 0.8 1.2, -0.8 1.2, -1.8 0.4 C -3.2 -2.2, -2.6 -6, 0 -9.5 Z"
          fill="#FFE07A"
        />
      </g>
      {/* Rising animated embers */}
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
      {/* Tranquil turquoise-gold halo under the aurora */}
      <circle cx="0" cy="-4" r="20" fill={`url(#${svgId}-tentGlow)`} opacity="0.85" />
      {/* A-frame glowing alpine tent */}
      <polygon
        points="0,-13 -11,2 11,2"
        fill="#2C7996"
        stroke="#A4EEFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Warmly lit tent entrance */}
      <polygon points="0,-11 -4.2,2 4.2,2" fill="#FFE29A" opacity="0.95" />
      {/* Subtle ridge line & stake */}
      <line x1="-13" y1="2" x2="13" y2="2" stroke="#7ED8F2" strokeWidth="1" opacity="0.7" />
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
      {/* Diagonal storm wind/rain streaks deflected around the cabin */}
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
      {/* Warm golden refuge aura */}
      <circle cx="0" cy="-4" r="21" fill={`url(#${svgId}-cabinGlow)`} opacity="0.9" />
      {/* Wooden alpine cabin body */}
      <rect x="-8.5" y="-6.5" width="17" height="9.5" rx="1.2" fill="#5A3927" stroke="#E8B87D" strokeWidth="0.9" />
      {/* Pitched alpine snow roof */}
      <polygon
        points="0,-14 -11.5,-5.5 11.5,-5.5"
        fill="#2D6A5F"
        stroke="#9AF0D4"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Chimney */}
      <rect x="4.5" y="-12.5" width="2.6" height="5" fill="#472E20" />
      {/* Cozy glowing window */}
      <rect x="-3.2" y="-4" width="6.4" height="5" rx="0.8" fill="#FFE28C" />
      <line x1="0" y1="-4" x2="0" y2="1" stroke="#6B4226" strokeWidth="0.7" />
      <line x1="-3.2" y1="-1.5" x2="3.2" y2="-1.5" stroke="#6B4226" strokeWidth="0.7" />
    </g>
  );
}

function renderHikerLantern(x: number, y: number, isSummit: boolean, svgId = 'alp') {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Pulsing lantern halo */}
      <circle
        cx="5"
        cy="-11"
        r={isSummit ? 24 : 18}
        fill={`url(#${svgId}-lanternGlow)`}
        className="animate-lantern-breathe"
      />
      {/* Subtle ground ring */}
      <ellipse cx="0" cy="2" rx="7" ry="2.2" fill="#FFE28C" opacity="0.35" />
      {/* Hiker silhouette (Alto's Odyssey scarf / cloak feel) */}
      <circle cx="-1" cy="-16.5" r="2.7" fill="#FFF7E2" />
      {/* Flowing scarf tail */}
      <path
        d="M -3.2 -14.2 Q -8.5 -14.8 -12.5 -12.5"
        fill="none"
        stroke="#F58C73"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Torso + backpack */}
      <path d="M -3.5 -13.5 L 1.8 -13.5 L 2.8 -5.5 L -4.2 -5.5 Z" fill="#172A36" stroke="#EBF6F2" strokeWidth="0.8" />
      <rect x="-6.4" y="-13" width="2.8" height="6.2" rx="1" fill="#F0AE4A" />
      {/* Striding legs */}
      <line x1="-2.2" y1="-5.5" x2="-4.6" y2="1.2" stroke="#FFF7E2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="1.2" y1="-5.5" x2="3.5" y2="1.2" stroke="#FFF7E2" strokeWidth="1.8" strokeLinecap="round" />
      {/* Forward arm holding glowing lantern */}
      <line x1="1.5" y1="-11.5" x2="5.8" y2="-10.2" stroke="#FFF7E2" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6.6" cy="-9.8" r="2.4" fill="#FFF2B3" stroke="#FFAE47" strokeWidth="0.8" />
    </g>
  );
}

export const AlpineExpeditionCard: React.FC<AlpineExpeditionCardProps> = ({
  variant = 'compact',
  onOpenFullExpedition,
  onJumpToDate,
}) => {
  const { state, todayISO, activeDate, streakStatus, setActiveDate } = useCronica();

  const [viewedMonthKey, setViewedMonthKey] = useState<string>(() => activeDate.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [demoPreview, setDemoPreview] = useState(false);

  const effectiveMonthKey = variant === 'compact' ? activeDate.slice(0, 7) : viewedMonthKey;
  const effectiveYear = Number(effectiveMonthKey.slice(0, 4)) || Number(todayISO.slice(0, 4)) || 2027;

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
    });
  }, [state, todayISO, activeDate, effectiveMonthKey, effectiveYear, variant, demoPreview]);

  const selectedWaypoint: AlpineTrailWaypoint | null = useMemo(() => {
    if (!selectedDate) return null;
    return expedition.waypoints.find((w) => w.date === selectedDate) || null;
  }, [selectedDate, expedition.waypoints]);

  const { palette } = expedition.peak;

  const fullTrailPath = useMemo(() => buildTrailPathD(0, 1, 44), []);
  const hikerT = useMemo(() => {
    if (expedition.monthConquered) return 0.97;
    return Math.max(0.05, Math.min(0.95, expedition.monthProgressPct / 100));
  }, [expedition.monthConquered, expedition.monthProgressPct]);
  const climbedTrailPath = useMemo(() => buildTrailPathD(0, hikerT, 32), [hikerT]);

  const summitPt = useMemo(() => sampleAlpineTrailPoint(1), []);

  // Build mountain slope polygon strictly under the trail so the trail hugs the ridge!
  const nearSlopePolygon = useMemo(() => {
    const pts: string[] = ['0,260', '0,224'];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const p = sampleAlpineTrailPoint(t);
      pts.push(`${p.x},${Number((p.y + 4).toFixed(1))}`);
    }
    pts.push('640,86', '640,260');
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

  // Compact unique gradient prefix so compact + full never collide in DOM
  const svgId = variant === 'compact' ? 'alpC' : 'alpF';

  const handleJumpDay = (dateISO: string) => {
    setActiveDate(dateISO);
    onJumpToDate?.(dateISO);
  };

  return (
    <section className="ios-card overflow-hidden rounded-[26px] border-[#52D1AA]/22 bg-[#0B1824] text-white shadow-[0_18px_42px_-16px_rgba(4,12,20,0.75)]">
      {/* HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#0B1A28] via-[#102233] to-[#0D1E2E] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${palette.auroraPrimary}, ${palette.auroraSecondary})`,
            }}
          >
            <Mountain className="h-4.5 w-4.5 text-[#081622]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-display text-[14px] font-bold tracking-tight text-white">
                {expedition.peak.peakName}
              </h3>
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#9BEAD0] tabular-nums">
                {expedition.peak.monthShort} {expedition.year}
              </span>
            </div>
            <div className="truncate text-[11px] text-[#98B4BE] tabular-nums">
              {variant === 'compact'
                ? `${expedition.monthMeters.toLocaleString('ro-RO')} / ${expedition.monthTargetMeters.toLocaleString('ro-RO')} m · ${expedition.monthProgressPct}% spre vârf`
                : expedition.peak.tagline}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {variant === 'compact' ? (
            <button
              type="button"
              onClick={onOpenFullExpedition}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-[#C8EFE2] transition hover:bg-white/18 active:scale-95"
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
                    : 'bg-white/10 text-[#C8EFE2] hover:bg-white/18'
                }`}
              >
                <Eye className="h-3 w-3" />
                {demoPreview ? 'Înapoi la real' : 'Exemplu 21z'}
              </button>

              <div className="flex items-center rounded-full bg-white/10 p-0.5">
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

      {/* ALTO'S ODYSSEY / FIREWATCH PANORAMIC ALPINE CANVAS */}
      <div className="relative select-none overflow-hidden">
        {/* Subtle floating top-left & top-right badges inside the night sky */}
        <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#07131E]/65 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-md">
            <StatusIcon className="h-3 w-3" style={{ color: statusPill.accent }} />
            <span>{statusPill.label}</span>
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#07131E]/65 px-2.5 py-1 text-[10.5px] font-bold text-[#FFE08A] backdrop-blur-md tabular-nums">
            <Flame className="h-3 w-3 text-[#FF8C42]" />
            {expedition.monthCampfires > 0
              ? `${expedition.monthCampfires} ${expedition.monthCampfires === 1 ? 'foc' : 'focuri'}`
              : `Foc la 7z (${streakStatus.cycleDaysDone}/7)`}
          </span>
        </div>

        <svg
          viewBox="0 0 640 250"
          preserveAspectRatio="xMidYMid slice"
          className={`block w-full ${
            variant === 'compact' ? 'h-[178px] sm:h-[202px]' : 'h-[235px] sm:h-[275px]'
          }`}
          role="img"
          aria-label={`Expediția Alpină — ${expedition.peak.peakName}, progres ${expedition.monthProgressPct}%`}
        >
          <defs>
            {/* 3-stop Firewatch / Alto seasonal sky */}
            <linearGradient id={`${svgId}-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.skyTop} />
              <stop offset="56%" stopColor={palette.skyMid} />
              <stop offset="100%" stopColor={palette.skyHorizon} />
            </linearGradient>

            {/* Aurora ribbons */}
            <linearGradient id={`${svgId}-aur1`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraPrimary} stopOpacity="0" />
              <stop offset="28%" stopColor={palette.auroraPrimary} stopOpacity="0.46" />
              <stop offset="66%" stopColor={palette.auroraSecondary} stopOpacity="0.38" />
              <stop offset="100%" stopColor={palette.auroraSecondary} stopOpacity="0" />
            </linearGradient>

            <linearGradient id={`${svgId}-aur2`} x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraSecondary} stopOpacity="0" />
              <stop offset="40%" stopColor={palette.auroraSecondary} stopOpacity="0.32" />
              <stop offset="78%" stopColor={palette.auroraPrimary} stopOpacity="0.24" />
              <stop offset="100%" stopColor={palette.auroraPrimary} stopOpacity="0" />
            </linearGradient>

            {/* Atmospheric mountain haze (creates true Alto's Odyssey depth!) */}
            <linearGradient id={`${svgId}-mist`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.skyHorizon} stopOpacity="0.32" />
              <stop offset="100%" stopColor={palette.ridgeNear} stopOpacity="0" />
            </linearGradient>

            {/* Climbed luminous trail gradient */}
            <linearGradient id={`${svgId}-trail`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.auroraPrimary} />
              <stop offset="55%" stopColor={palette.trailGlow} />
              <stop offset="100%" stopColor="#FFE28C" />
            </linearGradient>

            {/* Warm & serene light halos */}
            <radialGradient id={`${svgId}-campfireGlow`}>
              <stop offset="0%" stopColor="#FFB85C" stopOpacity="0.88" />
              <stop offset="45%" stopColor="#FF7E3B" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FF7E3B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-lanternGlow`}>
              <stop offset="0%" stopColor="#FFF0A8" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#F5B45B" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#F5B45B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-tentGlow`}>
              <stop offset="0%" stopColor="#7CD9F7" stopOpacity="0.82" />
              <stop offset="50%" stopColor="#A59BF5" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#7CD9F7" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-cabinGlow`}>
              <stop offset="0%" stopColor="#FFE28C" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#52D1AA" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#52D1AA" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${svgId}-moonHalo`}>
              <stop offset="0%" stopColor="#FFF7DB" stopOpacity="0.45" />
              <stop offset="55%" stopColor={palette.auroraSecondary} stopOpacity="0.12" />
              <stop offset="100%" stopColor={palette.auroraSecondary} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 1. SKY BACKDROP */}
          <rect width="640" height="250" fill={`url(#${svgId}-sky)`} />

          {/* 2. TWINKLING ALPINE STARS */}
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

          {/* 3. GLIDING SHOOTING STAR */}
          <g className="animate-shooting-star">
            <line
              x1="150"
              y1="26"
              x2="188"
              y2="41"
              stroke="#FFF7D6"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <circle cx="188" cy="41" r="1.8" fill="#FFFFFF" />
          </g>

          {/* 4. CRESCENT MOON */}
          <g transform="translate(106, 62)">
            <circle cx="0" cy="0" r="28" fill={`url(#${svgId}-moonHalo)`} />
            <path
              d="M 5 -11 A 11.5 11.5 0 1 0 5 11 A 8.8 8.8 0 1 1 5 -11 Z"
              fill="#FFF6D6"
              opacity="0.95"
            />
          </g>

          {/* 5. SHIMMERING AURORA BOREALIS CURTAINS */}
          <g className="animate-aurora" style={{ mixBlendMode: 'screen' }}>
            <path
              d="M -20 96 C 110 38, 225 104, 360 44 C 460 12, 545 58, 660 22 L 660 72 C 545 106, 460 56, 360 94 C 225 144, 110 82, -20 132 Z"
              fill={`url(#${svgId}-aur1)`}
            />
            <path
              d="M 60 66 C 195 20, 325 74, 470 30 C 555 8, 610 38, 660 26 L 660 54 C 600 68, 540 36, 470 58 C 325 102, 195 50, 60 92 Z"
              fill={`url(#${svgId}-aur2)`}
            />
          </g>

          {/* 6. FAR JAGGED ALPINE MOUNTAIN RANGE */}
          <polygon
            points="0,250 0,162 66,118 124,146 196,94 268,136 334,88 408,128 486,74 544,96 592,52 640,86 640,250"
            fill={palette.ridgeFar}
          />

          {/* Crisp snow caps on winter/late-autumn peaks */}
          {palette.hasSnowCaps && (
            <g fill="#E4F4FF" opacity="0.24">
              <polygon points="196,94 176,109 190,106 199,113 213,104" />
              <polygon points="334,88 312,104 328,101 339,108 352,99" />
              <polygon points="486,74 464,92 480,87 492,95 508,85" />
              <polygon points="592,52 572,69 587,64 598,72 612,64" />
            </g>
          )}

          {/* Atmospheric valley mist between far and mid ridges */}
          <rect x="0" y="108" width="640" height="72" fill={`url(#${svgId}-mist)`} />

          {/* 7. MID-RANGE MOUNTAIN SILHOUETTE */}
          <polygon
            points="0,250 0,186 84,152 162,174 248,134 326,162 418,118 498,138 564,96 640,118 640,250"
            fill={palette.ridgeMid}
          />

          {/* 8. FOREGROUND ASCENT SLOPE (HUGGING THE TRAIL) */}
          <polygon points={nearSlopePolygon} fill={palette.ridgeNear} />

          {/* 9. SUMMIT BEACON & FLAG AT TOP RIGHT CREST */}
          <g transform={`translate(${summitPt.x}, ${summitPt.y})`}>
            {expedition.monthConquered && (
              <circle
                cx="0"
                cy="-14"
                r="22"
                fill={`url(#${svgId}-lanternGlow)`}
                className="animate-lantern-breathe"
              />
            )}
            <line
              x1="0"
              y1="2"
              x2="0"
              y2="-22"
              stroke={expedition.monthConquered ? '#FFE08A' : '#A9C4CE'}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <polygon
              points="0,-22 14,-17 0,-12"
              fill={expedition.monthConquered ? '#F5B45B' : palette.accentHex}
              opacity={expedition.monthConquered ? 1 : 0.78}
            />
            <text
              x="-8"
              y="-14"
              textAnchor="end"
              fill="#E5F4FA"
              fontSize="9.5"
              fontWeight="700"
              opacity="0.88"
            >
              {expedition.monthTargetMeters.toLocaleString('ro-RO')} m
            </text>
          </g>

          {/* 10. WINDING ALPINE ASCENT TRAIL */}
          {/* Upcoming mist path */}
          <path
            d={fullTrailPath}
            fill="none"
            stroke="#CFE7F0"
            strokeWidth="2"
            strokeDasharray="4 5"
            strokeLinecap="round"
            opacity="0.32"
          />
          {/* Climbed luminous trail */}
          {climbedTrailPath && (
            <>
              <path
                d={climbedTrailPath}
                fill="none"
                stroke={palette.trailGlow}
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.22"
              />
              <path
                d={climbedTrailPath}
                fill="none"
                stroke={`url(#${svgId}-trail)`}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </>
          )}

          {/* 11. WAYPOINT MARKERS, CAMPFIRES (7d), TENTS (VACATION) & REFUGES (REST PASS) */}
          {expedition.waypoints.map((wp) => {
            const isSel = selectedDate === wp.date;
            // Campfire (7-day streak), Vacation Tent, and Rest Pass Cabin always render visibly!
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
                  {renderCampfire(wp.x, wp.y - 2, variant === 'full' ? 1 : 0.85, svgId)}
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
                  {renderAuroraTent(wp.x, wp.y - 2, variant === 'full' ? 0.95 : 0.8, svgId)}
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
                  {renderRefugeCabin(wp.x, wp.y - 2, variant === 'full' ? 0.95 : 0.8, true, svgId)}
                </g>
              );
            }

            // In full view, every day on the trail is a clickable alpine waypoint stone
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

          {/* 12. LIVE HIKER / TENT / REFUGE AT CURRENT ASCENT POSITION */}
          {expedition.hikerMode === 'vacation_tent'
            ? renderAuroraTent(expedition.hikerX, expedition.hikerY - 2, 1.15, svgId)
            : expedition.hikerMode === 'rest_pass_cabin'
              ? renderRefugeCabin(expedition.hikerX, expedition.hikerY - 2, 1.15, true, svgId)
              : renderHikerLantern(
                  expedition.hikerX,
                  expedition.hikerY - 2,
                  expedition.hikerMode === 'summit_reached',
                  svgId
                )}

          {/* 13. FOREGROUND PINE TREE FOREST SILHOUETTES */}
          <g>
            {PINE_TREES.map((p, i) => renderPine(p.x, p.y, p.s, palette.pineColor, i))}
          </g>
          {/* Solid pine-dark bottom base strip so tree trunks anchor cleanly */}
          <rect x="0" y="244" width="640" height="8" fill={palette.pineColor} />
        </svg>
      </div>

      {/* COMPACT FOOTER ON AZI */}
      {variant === 'compact' && (
        <div className="space-y-2 bg-gradient-to-r from-[#091520] via-[#0D1E2C] to-[#0B1926] px-4 py-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.max(4, expedition.monthProgressPct)}%`,
                background: `linear-gradient(90deg, ${palette.auroraPrimary}, ${palette.trailGlow}, #FFE08A)`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
            <span className="font-semibold text-[#C5DFE6]">
              Altitudine 2027:{' '}
              <strong className="text-white">
                {expedition.totalAllTimeMeters.toLocaleString('ro-RO')} m
              </strong>
            </span>
            <span className="text-[#8EB0BA]">
              {expedition.nextBenchmark
                ? `Următor reper: ${expedition.nextBenchmark.name} (${expedition.nextBenchmark.meters.toLocaleString('ro-RO')} m)`
                : 'Toate reperele atinse ✓'}
            </span>
          </div>
        </div>
      )}

      {/* FULL INTERACTIVE EXPEDITION VIEW (IN PROGRES) */}
      {variant === 'full' && (
        <div className="space-y-4 bg-gradient-to-b from-[#0A1723] to-[#0D1C29] p-4">
          {/* Interactive Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#9BB7C1]">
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
            <span className="text-[10px] text-[#7D9CA6]">Apasă pe orice punct de pe potecă</span>
          </div>

          {/* Selected Day Waypoint Inspector */}
          {selectedWaypoint && (
            <div className="animate-ios-pop rounded-2xl border border-white/12 bg-[#122636]/95 p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-white">
                      {selectedWaypoint.labelRo}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#9BEAD0]">
                      {selectedWaypoint.kindLabel}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#9BB7C1] tabular-nums">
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
                    <div className="text-[9.5px] text-[#8DAAB5]">Apă</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#7AF0B4]">
                      <Utensils className="h-3 w-3" />
                      {selectedWaypoint.mealsDone}/4
                    </div>
                    <div className="text-[9.5px] text-[#8DAAB5]">Mese</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#FFA78D]">
                      <Dumbbell className="h-3 w-3" />
                      {selectedWaypoint.hasWorkout ? 'Da' : '—'}
                    </div>
                    <div className="text-[9.5px] text-[#8DAAB5]">Sală</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] px-2 py-1.5">
                    <div className="inline-flex items-center gap-1 font-bold text-[#FFE08A]">
                      <Sparkles className="h-3 w-3" />
                      {selectedWaypoint.habitsDone}/{selectedWaypoint.habitsTotal}
                    </div>
                    <div className="text-[9.5px] text-[#8DAAB5]">Obiceiuri</div>
                  </div>
                </div>
              )}

              {!demoPreview && (
                <button
                  type="button"
                  onClick={() => handleJumpDay(selectedWaypoint.date)}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-[11px] font-bold text-[#9BEAD0] transition hover:bg-white/20"
                >
                  Deschide ziua pe Azi →
                </button>
              )}
            </div>
          )}

          {/* 3 KEY EXPEDITION STATS */}
          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-white">
                {expedition.totalAllTimeMeters.toLocaleString('ro-RO')} m
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-[#8EB0BA]">
                Altitudine totală
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-[#FFE08A]">
                {expedition.conqueredPeaksCount}/12
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-[#8EB0BA]">
                Vârfuri {expedition.year}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-2.5 py-2.5">
              <div className="font-display text-base font-extrabold text-[#FF9E68]">
                {expedition.totalCampfiresAllTime} 🔥
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-[#8EB0BA]">
                Focuri de tabără
              </div>
            </div>
          </div>

          {/* REAL-WORLD ALTITUDE BENCHMARK TRACKER (TOACA -> MOLDOVEANU -> MONT BLANC -> EVEREST) */}
          <div className="space-y-2 rounded-2xl border border-white/10 bg-[#102232]/85 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                Reper curent: {expedition.currentBenchmark.name}{' '}
                <span className="text-[11px] font-medium text-[#8EB0BA]">
                  ({expedition.currentBenchmark.region})
                </span>
              </span>
              {expedition.nextBenchmark && (
                <span className="text-[11px] font-bold text-[#7CE8C4] tabular-nums">
                  -{expedition.metersToNextBenchmark.toLocaleString('ro-RO')} m →{' '}
                  {expedition.nextBenchmark.name}
                </span>
              )}
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#52D1AA] via-[#59CCF0] to-[#FFE08A] transition-all duration-700"
                style={{ width: `${Math.max(4, expedition.benchmarkProgressPct)}%` }}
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
                        : 'bg-white/[0.05] text-[#83A1AC]'
                    }`}
                  >
                    {reached ? '✓ ' : ''}
                    {b.name} · {b.meters.toLocaleString('ro-RO')}m
                  </span>
                );
              })}
            </div>
          </div>

          {/* 12 MONTHLY PEAKS RIDGE GRID (JAN -> DEC) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#95B3BE]">
                Cele 12 Vârfuri ale Anului {expedition.year}
              </h4>
              <span className="text-[10.5px] text-[#7D9CA6] tabular-nums">
                {expedition.totalYearMeters.toLocaleString('ro-RO')} m în {expedition.year}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {expedition.yearPeaks.map((mp) => {
                const active = mp.monthKey === effectiveMonthKey;
                return (
                  <button
                    key={mp.monthKey}
                    type="button"
                    onClick={() => {
                      setViewedMonthKey(mp.monthKey);
                      setSelectedDate(null);
                    }}
                    className={`group relative overflow-hidden rounded-2xl border p-2.5 text-left transition active:scale-95 ${
                      active
                        ? 'border-[#7CE8C4]/65 bg-[#152E40] ring-1 ring-[#7CE8C4]/40'
                        : mp.conquered
                          ? 'border-[#FFE08A]/35 bg-[#152836]/90 hover:border-[#FFE08A]/60'
                          : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    {/* Mini Seasonal Mountain Silhouette Banner */}
                    <svg
                      viewBox="0 0 100 34"
                      preserveAspectRatio="none"
                      className="mb-2 h-8 w-full overflow-hidden rounded-lg"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`mp-${mp.monthKey}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor={mp.config.palette.skyTop} />
                          <stop offset="100%" stopColor={mp.config.palette.skyHorizon} />
                        </linearGradient>
                      </defs>
                      <rect width="100" height="34" fill={`url(#mp-${mp.monthKey})`} />
                      <polygon
                        points="0,34 22,17 44,25 68,11 88,20 100,16 100,34"
                        fill={mp.config.palette.ridgeFar}
                      />
                      <polygon
                        points="0,34 16,24 38,28 62,17 84,24 100,21 100,34"
                        fill={mp.config.palette.ridgeNear}
                      />
                      {mp.conquered && (
                        <>
                          <line x1="68" y1="11" x2="68" y2="4.5" stroke="#FFE08A" strokeWidth="1.2" />
                          <polygon points="68,4.5 75,7 68,9.5" fill="#FFE08A" />
                        </>
                      )}
                    </svg>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-extrabold text-white">
                        {mp.config.monthShort}
                      </span>
                      {mp.conquered ? (
                        <span className="text-[9.5px] font-bold text-[#FFE08A]">🚩 100%</span>
                      ) : mp.progressPct > 0 ? (
                        <span className="text-[9.5px] font-bold text-[#7CE8C4] tabular-nums">
                          {mp.progressPct}%
                        </span>
                      ) : (
                        <span className="text-[9px] text-[#7D9CA6] tabular-nums">
                          {mp.targetMeters.toLocaleString('ro-RO')}m
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 truncate text-[9.5px] text-[#9BB7C1]">
                      {mp.config.peakName}
                    </div>

                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${mp.progressPct > 0 ? Math.max(8, mp.progressPct) : 0}%`,
                          backgroundColor: mp.conquered
                            ? '#FFE08A'
                            : mp.config.palette.auroraPrimary,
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
