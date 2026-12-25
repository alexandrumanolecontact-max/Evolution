import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Lock,
  Moon,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  computeConstellationSky,
  SKY_MILESTONES,
  type SkyStageLevel,
  type SkyStarNode,
} from '../../engine/constellationEngine';

interface ConstellationSkyCardProps {
  variant?: 'compact' | 'full';
  onOpenFullSky?: () => void;
  onJumpToDate?: (dateISO: string) => void;
}

const MONTHS_FULL_RO = [
  'Ianuarie',
  'Februarie',
  'Martie',
  'Aprilie',
  'Mai',
  'Iunie',
  'Iulie',
  'August',
  'Septembrie',
  'Octombrie',
  'Noiembrie',
  'Decembrie',
];

// Deterministic background ambient stars so the night sky always feels serene & alive
const AMBIENT_STARS = [
  { x: 24, y: 22, r: 0.9, d: 0.1 },
  { x: 66, y: 42, r: 1.1, d: 1.4 },
  { x: 108, y: 18, r: 0.8, d: 2.2 },
  { x: 146, y: 54, r: 1.0, d: 0.8 },
  { x: 192, y: 26, r: 1.2, d: 2.9 },
  { x: 235, y: 48, r: 0.8, d: 1.7 },
  { x: 274, y: 16, r: 1.1, d: 0.4 },
  { x: 318, y: 36, r: 0.9, d: 2.5 },
  { x: 362, y: 20, r: 1.2, d: 1.1 },
  { x: 404, y: 52, r: 0.8, d: 3.1 },
  { x: 446, y: 24, r: 1.0, d: 0.6 },
  { x: 488, y: 44, r: 1.3, d: 2.0 },
  { x: 530, y: 18, r: 0.9, d: 1.3 },
  { x: 572, y: 38, r: 1.1, d: 2.7 },
  { x: 612, y: 22, r: 0.9, d: 0.5 },
  { x: 48, y: 86, r: 0.7, d: 2.1 },
  { x: 126, y: 94, r: 0.8, d: 0.9 },
  { x: 214, y: 84, r: 0.7, d: 3.0 },
  { x: 296, y: 78, r: 0.9, d: 1.5 },
  { x: 382, y: 92, r: 0.8, d: 0.2 },
  { x: 468, y: 86, r: 0.7, d: 2.4 },
  { x: 552, y: 82, r: 0.9, d: 1.8 },
  { x: 604, y: 74, r: 0.7, d: 0.7 },
];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatMonthTitleRo(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTHS_FULL_RO[(m || 1) - 1] || ''} ${y}`;
}

function renderStarShape(node: SkyStarNode, isSelected: boolean) {
  const { x, y, radius, colorHex, glowHex, stage, isToday } = node;

  // Vacation day = serene lavender crescent moon
  if (stage === 'vacation') {
    return (
      <g>
        <circle cx={x} cy={y} r={radius + 6} fill={glowHex} opacity={isSelected ? 0.42 : 0.24} />
        <path
          d={`M ${x + 3.2} ${y - 4.4} A 5.2 5.2 0 1 0 ${x + 3.2} ${y + 4.4} A 3.9 3.9 0 1 1 ${x + 3.2} ${y - 4.4} Z`}
          fill={colorHex}
        />
      </g>
    );
  }

  // Rest Pass day = warm emerald-gold shield diamond star (keeps constellation connected!)
  if (stage === 'rest_pass') {
    return (
      <g>
        <circle cx={x} cy={y} r={radius + 6} fill="#52D1AA" opacity={isSelected ? 0.45 : 0.24} />
        <polygon
          points={`${x},${y - 5.8} ${x + 4.8},${y - 1.2} ${x + 3.4},${y + 4.8} ${x},${y + 6.4} ${x - 3.4},${y + 4.8} ${x - 4.8},${y - 1.2}`}
          fill="#FFE08A"
          stroke="#52D1AA"
          strokeWidth="1.2"
        />
      </g>
    );
  }

  // Dormant day = gentle seed point (today pulses warmly as invitation!)
  if (stage === 'dormant') {
    return (
      <g>
        {isToday && (
          <>
            <circle
              cx={x}
              cy={y}
              r={10}
              fill="none"
              stroke="#7EE0B5"
              strokeWidth="1.2"
              className="animate-beacon-pulse"
            />
            <circle cx={x} cy={y} r={6.5} fill="#7EE0B5" opacity="0.2" />
          </>
        )}
        <circle
          cx={x}
          cy={y}
          r={isToday ? 3.2 : 2}
          fill={isToday ? '#D8FAEA' : '#9CB4AE'}
          opacity={isToday ? 0.92 : node.isFuture ? 0.22 : 0.42}
        />
      </g>
    );
  }

  // Spark = warm glowing dot + tiny cross glint
  if (stage === 'spark') {
    return (
      <g>
        {isToday && (
          <circle
            cx={x}
            cy={y}
            r={10}
            fill="none"
            stroke={colorHex}
            strokeWidth="1.2"
            className="animate-beacon-pulse"
          />
        )}
        <circle cx={x} cy={y} r={radius + 5.5} fill={glowHex} opacity={isSelected ? 0.48 : 0.28} />
        <path
          d={`M ${x} ${y - 5.2} L ${x} ${y + 5.2} M ${x - 5.2} ${y} L ${x + 5.2} ${y}`}
          stroke={colorHex}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.8"
        />
        <circle cx={x} cy={y} r={radius} fill={colorHex} />
        <circle cx={x} cy={y} r={1.3} fill="#FFFFFF" />
      </g>
    );
  }

  // Glowing / Radiant / Supernova = sculpted 4-point or 8-point luminous star!
  const outerR = stage === 'supernova' ? 9.8 : stage === 'radiant' ? 7.8 : 6.2;
  const innerR = stage === 'supernova' ? 2.8 : stage === 'radiant' ? 2.2 : 1.8;
  const starPath = [
    `M ${x} ${y - outerR}`,
    `L ${x + innerR} ${y - innerR}`,
    `L ${x + outerR} ${y}`,
    `L ${x + innerR} ${y + innerR}`,
    `L ${x} ${y + outerR}`,
    `L ${x - innerR} ${y + innerR}`,
    `L ${x - outerR} ${y}`,
    `L ${x - innerR} ${y - innerR}`,
    'Z',
  ].join(' ');

  return (
    <g>
      {isToday && (
        <circle
          cx={x}
          cy={y}
          r={outerR + 4}
          fill="none"
          stroke={colorHex}
          strokeWidth="1.3"
          className="animate-beacon-pulse"
        />
      )}
      <circle
        cx={x}
        cy={y}
        r={outerR + (stage === 'supernova' ? 8 : 5)}
        fill={glowHex}
        opacity={isSelected ? 0.5 : 0.26}
      />
      {stage === 'supernova' && (
        <>
          <circle
            cx={x}
            cy={y}
            r={outerR + 2.6}
            fill="none"
            stroke={colorHex}
            strokeWidth="0.9"
            strokeDasharray="2 3"
            opacity="0.72"
          />
          <path
            d={`M ${x - 5.5} ${y - 5.5} L ${x + 5.5} ${y + 5.5} M ${x + 5.5} ${y - 5.5} L ${x - 5.5} ${y + 5.5}`}
            stroke={colorHex}
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      )}
      <path d={starPath} fill={colorHex} />
      <circle cx={x} cy={y} r={stage === 'supernova' ? 2.4 : 1.7} fill="#FFFFFF" />
    </g>
  );
}

export const ConstellationSkyCard: React.FC<ConstellationSkyCardProps> = ({
  variant = 'compact',
  onOpenFullSky,
  onJumpToDate,
}) => {
  const { state, todayISO, activeDate, setActiveDate } = useCronica();
  const isFull = variant === 'full';
  const svgHeight = isFull ? 236 : 168;

  // Full mode supports toggling between Trailing 30 Days and Monthly Sky browser
  const [rangeMode, setRangeMode] = useState<'rolling30' | 'month'>('rolling30');
  const [monthKey, setMonthKey] = useState<string>(() => todayISO.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string | null>(isFull ? activeDate : null);
  const [previewLevel, setPreviewLevel] = useState<SkyStageLevel | null>(null);

  const sky = useMemo(
    () =>
      computeConstellationSky(state, todayISO, activeDate, {
        daysCount: isFull ? 30 : 14,
        endDateISO: todayISO,
        monthKey: isFull && rangeMode === 'month' ? monthKey : null,
        height: svgHeight,
      }),
    [state, todayISO, activeDate, isFull, rangeMode, monthKey, svgHeight]
  );

  const effectiveStageLevel: SkyStageLevel = previewLevel ?? sky.milestone.level;
  const showMoon = effectiveStageLevel >= 3;
  const showFullAurora = effectiveStageLevel >= 4;
  const showShootingStar = effectiveStageLevel >= 5;

  const selectedNode = useMemo(() => {
    if (!selectedDate) return null;
    return sky.nodes.find((n) => n.date === selectedDate) || null;
  }, [sky.nodes, selectedDate]);

  const todayStar = sky.todayNode;

  const handleSelectDay = (dateISO: string) => {
    setSelectedDate((cur) => (cur === dateISO && !isFull ? null : dateISO));
  };

  const handleOpenDay = (dateISO: string) => {
    setActiveDate(dateISO);
    if (onJumpToDate) onJumpToDate(dateISO);
  };

  return (
    <section className="space-y-3">
      {/* Main Luminous Sky Sanctuary Card */}
      <div className="relative overflow-hidden rounded-[28px] border border-[#3B7A69]/25 bg-[#0C1D24] text-white shadow-[0_18px_42px_-16px_rgba(12,29,36,0.55)] dark:border-white/12">
        {/* Top Floating Header Overlay */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-3.5 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FFE08A]" />
              <span className="truncate font-display text-[13.5px] font-bold tracking-tight text-white">
                Constelația Ta
              </span>
              <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-[#A8EED0] backdrop-blur-xs">
                {previewLevel
                  ? SKY_MILESTONES.find((m) => m.level === previewLevel)?.title
                  : sky.milestone.title}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-white/65">
              {isFull
                ? `${sky.totalLitStarsAllTime} stele aprinse total · ${sky.activeStreakStars} zile legate acum`
                : todayStar?.isVacation
                  ? 'Azi: Semilună de Concediu · constelația rămâne protejată'
                  : todayStar?.isLit
                    ? `Steaua de azi: ${todayStar.stageLabel} (${todayStar.score}%) · ${sky.litCountInWindow}/14 zile`
                    : 'Bifează primul pas de azi ca să aprinzi steaua ta'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {previewLevel !== null && (
              <button
                type="button"
                onClick={() => setPreviewLevel(null)}
                className="inline-flex items-center gap-1 rounded-full bg-[#FFE08A]/20 px-2.5 py-1 text-[10.5px] font-bold text-[#FFE08A] transition hover:bg-[#FFE08A]/30"
              >
                <X className="h-3 w-3" /> Previzualizare
              </button>
            )}

            {!isFull && onOpenFullSky && (
              <button
                type="button"
                onClick={onOpenFullSky}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md transition hover:bg-white/20 active:scale-95"
              >
                Cerul complet
                <ChevronRight className="h-3 w-3" />
              </button>
            )}

            {isFull && (
              <div className="inline-flex rounded-full border border-white/12 bg-white/8 p-0.5 text-[10.5px] font-semibold backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setRangeMode('rolling30')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    rangeMode === 'rolling30'
                      ? 'bg-white text-[#10262D]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  30 zile
                </button>
                <button
                  type="button"
                  onClick={() => setRangeMode('month')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    rangeMode === 'month'
                      ? 'bg-white text-[#10262D]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Pe lună
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Month Switcher in Full Mode */}
        {isFull && rangeMode === 'month' && (
          <div className="relative z-20 mt-2 flex items-center justify-center gap-3 px-4">
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, -1))}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/85 transition hover:bg-white/20"
              aria-label="Luna anterioară"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] text-center text-xs font-bold text-white">
              {formatMonthTitleRo(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/85 transition hover:bg-white/20"
              aria-label="Luna următoare"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Interactive Panoramic SVG Night Sky */}
        <div className="relative -mt-1 w-full select-none">
          <svg
            viewBox={`0 0 640 ${svgHeight}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Constelația Ta — cerul animat al progresului zilnic"
          >
            <defs>
              <linearGradient id={`skyBg-${variant}`} x1="0" y1="0" x2="0.2" y2="1">
                <stop offset="0%" stopColor="#091720" />
                <stop offset="48%" stopColor="#122B36" />
                <stop offset="82%" stopColor="#183D42" />
                <stop offset="100%" stopColor="#122830" />
              </linearGradient>

              <linearGradient id={`auroraRibbonA-${variant}`} x1="0" y1="0" x2="1" y2="0.3">
                <stop offset="0%" stopColor="#5EE5A8" stopOpacity="0" />
                <stop offset="28%" stopColor="#5EE5A8" stopOpacity={showFullAurora ? 0.42 : 0.14} />
                <stop offset="56%" stopColor="#5CC3E3" stopOpacity={showFullAurora ? 0.46 : 0.12} />
                <stop offset="82%" stopColor="#A39CE8" stopOpacity={showFullAurora ? 0.34 : 0.08} />
                <stop offset="100%" stopColor="#A39CE8" stopOpacity="0" />
              </linearGradient>

              <linearGradient id={`auroraRibbonB-${variant}`} x1="1" y1="0" x2="0" y2="0.4">
                <stop offset="0%" stopColor="#61CF93" stopOpacity="0" />
                <stop offset="35%" stopColor="#6AD5F5" stopOpacity={showFullAurora ? 0.34 : 0.08} />
                <stop offset="70%" stopColor="#FFE08A" stopOpacity={showFullAurora ? 0.2 : 0.05} />
                <stop offset="100%" stopColor="#61CF93" stopOpacity="0" />
              </linearGradient>

              <linearGradient id={`constellationLine-${variant}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9BEAC5" stopOpacity="0.68" />
                <stop offset="50%" stopColor="#FFE08A" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#7EE0FF" stopOpacity="0.72" />
              </linearGradient>

              <linearGradient id={`mountainBack-${variant}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#16373B" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#0C2026" stopOpacity="0.98" />
              </linearGradient>

              <linearGradient id={`mountainFront-${variant}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0E252A" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#08161B" stopOpacity="1" />
              </linearGradient>

              <radialGradient id={`moonHalo-${variant}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFE7A6" stopOpacity="0.42" />
                <stop offset="60%" stopColor="#FFE7A6" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FFE7A6" stopOpacity="0" />
              </radialGradient>

              <linearGradient id={`meteorGrad-${variant}`} x1="0" y1="0" x2="1" y2="0.4">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="70%" stopColor="#C8F7E3" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>

              <filter id={`softBlur-${variant}`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
            </defs>

            {/* Night Sky Backdrop */}
            <rect width="640" height={svgHeight} fill={`url(#skyBg-${variant})`} />

            {/* Subtle Ambient Aurora Veil (Always soft; blooms into vivid Northern Lights at Stage 4+) */}
            <g filter={`url(#softBlur-${variant})`}>
              <path
                d={`M -20 ${svgHeight * 0.44} C 110 ${svgHeight * 0.14}, 250 ${svgHeight * 0.56}, 390 ${svgHeight * 0.24} C 495 ${svgHeight * 0.06}, 580 ${svgHeight * 0.34}, 660 ${svgHeight * 0.2} L 660 ${svgHeight * 0.62} C 540 ${svgHeight * 0.48}, 420 ${svgHeight * 0.58}, 290 ${svgHeight * 0.68} C 160 ${svgHeight * 0.52}, 60 ${svgHeight * 0.62}, -20 ${svgHeight * 0.64} Z`}
                fill={`url(#auroraRibbonA-${variant})`}
                className="animate-aurora-drift"
              />
              {showFullAurora && (
                <path
                  d={`M -10 ${svgHeight * 0.28} C 140 ${svgHeight * 0.46}, 270 ${svgHeight * 0.1}, 430 ${svgHeight * 0.38} C 520 ${svgHeight * 0.52}, 600 ${svgHeight * 0.2}, 660 ${svgHeight * 0.32} L 660 ${svgHeight * 0.54} C 520 ${svgHeight * 0.64}, 370 ${svgHeight * 0.36}, 210 ${svgHeight * 0.56} L -10 ${svgHeight * 0.48} Z`}
                  fill={`url(#auroraRibbonB-${variant})`}
                  className="animate-aurora-drift"
                  style={{ animationDelay: '-4.2s' }}
                />
              )}
            </g>

            {/* Ambient Twinkling Micro-Stars */}
            {AMBIENT_STARS.map((st, idx) => (
              <circle
                key={idx}
                cx={st.x}
                cy={Math.min(svgHeight * 0.66, st.y * (svgHeight / 220))}
                r={st.r}
                fill="#E8F9F2"
                className="animate-star-twinkle"
                style={{ animationDelay: `${st.d}s` }}
              />
            ))}

            {/* Golden Crescent Moon (Stage 3+ or Preview) */}
            {showMoon && (
              <g transform={`translate(76, ${isFull ? 44 : 36})`}>
                <circle cx="0" cy="0" r="30" fill={`url(#moonHalo-${variant})`} />
                <path
                  d="M 6 -12 A 13 13 0 1 0 6 12 A 10 10 0 1 1 6 -12 Z"
                  fill="#FFE7A6"
                />
              </g>
            )}

            {/* Animated Shooting Star (Stage 5 or Preview) */}
            {showShootingStar && (
              <g className="animate-shooting-star">
                <line
                  x1="360"
                  y1="22"
                  x2="438"
                  y2="52"
                  stroke={`url(#meteorGrad-${variant})`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <circle cx="438" cy="52" r="2.2" fill="#FFFFFF" />
              </g>
            )}

            {/* Constellation Filament Lines linking consecutive lit/vacation days */}
            {sky.links.map((link) => (
              <g key={link.id}>
                <line
                  x1={link.x1}
                  y1={link.y1}
                  x2={link.x2}
                  y2={link.y2}
                  stroke={link.isVacationBridge ? '#B8B0F8' : `url(#constellationLine-${variant})`}
                  strokeWidth={link.isVacationBridge ? 1.25 : 1.7}
                  strokeDasharray={link.isVacationBridge ? '3 4' : undefined}
                  strokeLinecap="round"
                  opacity={link.isVacationBridge ? 0.68 : 0.85}
                />
              </g>
            ))}

            {/* Distant Mountain Silhouettes & Serene Lake Horizon */}
            <path
              d={`M 0 ${svgHeight} L 0 ${svgHeight * 0.78} Q 75 ${svgHeight * 0.64} 155 ${svgHeight * 0.76} Q 250 ${svgHeight * 0.62} 348 ${svgHeight * 0.77} Q 448 ${svgHeight * 0.63} 540 ${svgHeight * 0.75} Q 600 ${svgHeight * 0.7} 640 ${svgHeight * 0.76} L 640 ${svgHeight} Z`}
              fill={`url(#mountainBack-${variant})`}
            />
            <path
              d={`M 0 ${svgHeight} L 0 ${svgHeight * 0.86} Q 105 ${svgHeight * 0.74} 225 ${svgHeight * 0.85} Q 340 ${svgHeight * 0.76} 465 ${svgHeight * 0.86} Q 565 ${svgHeight * 0.79} 640 ${svgHeight * 0.85} L 640 ${svgHeight} Z`}
              fill={`url(#mountainFront-${variant})`}
            />

            {/* Soft Lake Reflection Shimmer */}
            <line
              x1="60"
              y1={svgHeight - 8}
              x2="210"
              y2={svgHeight - 8}
              stroke="#7EE0B5"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.22"
            />
            <line
              x1="340"
              y1={svgHeight - 10}
              x2="510"
              y2={svgHeight - 10}
              stroke="#7EE0FF"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.2"
            />

            {/* Interactive Daily Star Nodes */}
            {sky.nodes.map((node) => {
              const isSelected = selectedDate === node.date;
              return (
                <g
                  key={node.date}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.labelRo}: ${node.stageLabel} (${node.score}%)`}
                  onClick={() => handleSelectDay(node.date)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectDay(node.date);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {/* Generous invisible hit area for effortless finger/mouse tapping */}
                  <circle cx={node.x} cy={node.y} r={isFull ? 11 : 15} fill="transparent" />

                  {isSelected && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={13}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.4"
                      strokeDasharray="3 2.5"
                      opacity="0.92"
                    />
                  )}

                  {renderStarShape(node, isSelected)}

                  {/* Subtle day number below Today or Selected star */}
                  {(node.isToday || isSelected) && (
                    <text
                      x={node.x}
                      y={Math.min(svgHeight - 14, node.y + 20)}
                      textAnchor="middle"
                      fill="#E8F9F2"
                      fontSize="9.5"
                      fontWeight="700"
                      opacity="0.9"
                    >
                      {node.isToday ? 'Azi' : node.dayNumber}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Star Interactive Detail Glass Drawer */}
        {selectedNode && (
          <div className="animate-ios-pop relative z-20 mx-3 mb-3 rounded-2xl border border-white/14 bg-white/[0.09] px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full shadow-xs"
                  style={{ backgroundColor: selectedNode.colorHex }}
                />
                <span className="truncate text-xs font-bold text-white">
                  {selectedNode.labelRo}
                  {selectedNode.isToday ? ' (Azi)' : ''}
                </span>
                <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                  {selectedNode.stageLabel}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!selectedNode.isFuture && (
                  <button
                    type="button"
                    onClick={() => handleOpenDay(selectedNode.date)}
                    className="inline-flex items-center gap-0.5 rounded-full bg-white/18 px-2.5 py-1 text-[10.5px] font-bold text-white transition hover:bg-white/28"
                  >
                    Vezi ziua
                    <ChevronRight className="h-3 w-3" />
                  </button>
                )}
                {!isFull && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(null)}
                    aria-label="Închide detalii stea"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {selectedNode.isVacation ? (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#CDC6FF]">
                <Moon className="h-3.5 w-3.5 shrink-0" />
                Zi de concediu — a păstrat linia constelației fără presiune.
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/80 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-[#FFE08A]" />
                  {selectedNode.habitsDone}/{selectedNode.habitsTotal} obiceiuri
                </span>
                <span className="inline-flex items-center gap-1">
                  <Droplets className="h-3 w-3 text-[#7EE0FF]" />
                  {(selectedNode.waterMl / 1000).toFixed(2)} L
                </span>
                <span className="inline-flex items-center gap-1">
                  <Utensils className="h-3 w-3 text-[#73E8AD]" />
                  {selectedNode.mealsDone}/4 mese
                </span>
                {selectedNode.hasWorkout && (
                  <span className="inline-flex items-center gap-1 text-[#FFA78D]">
                    <Dumbbell className="h-3 w-3" /> Mișcare ✓
                  </span>
                )}
                <span className="ml-auto text-[10px] font-semibold text-white/60">
                  {selectedNode.dominantLabel}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Bottom Quiet Horizon Progress Strip (Compact Mode) */}
        {!isFull && (
          <div className="relative z-20 flex items-center justify-between gap-3 border-t border-white/10 bg-black/20 px-4 py-2.5 text-[11px]">
            <div className="flex min-w-0 items-center gap-2 text-white/80">
              <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#FFE08A] tabular-nums">
                <Flame className="h-3.5 w-3.5 text-[#FFA78D]" />
                {sky.totalLitStarsAllTime} {sky.totalLitStarsAllTime === 1 ? 'stea' : 'stele'}
              </span>
              {sky.nextMilestone ? (
                <span className="truncate text-white/65">
                  · încă {sky.starsRemainingToNext} până la{' '}
                  <strong className="text-white/95">{sky.nextMilestone.title}</strong>
                </span>
              ) : (
                <span className="truncate text-[#A8EED0]">· Cerul complet deblocat ✨</span>
              )}
            </div>
            <span className="shrink-0 text-[10px] font-medium text-white/50">
              Apasă o stea
            </span>
          </div>
        )}
      </div>

      {/* FULL SANCTUARY EXTRA PANELS (ONLY ON PROGRES -> CERUL TĂU) */}
      {isFull && (
        <>
          {/* 1. 5-Stage Sky Evolution Strip (with Live Tap-to-Preview!) */}
          <div className="ios-card rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#1E2623] dark:text-white">
                  Evoluția Bolții Tale
                </h3>
                <p className="text-[11px] text-[#7D8984]">
                  {sky.nextMilestone
                    ? `Încă ${sky.starsRemainingToNext} stele aprinse pentru „${sky.nextMilestone.title}” · apasă orice etapă pentru previzualizare`
                    : 'Ai deblocat toate fenomenele cerești ale bolții tale!'}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#2E856E]/12 px-2.5 py-1 text-xs font-bold text-[#1D6B57] tabular-nums dark:bg-[#5CC5A5]/18 dark:text-[#7CD7BB]">
                {sky.milestone.level}/5
              </span>
            </div>

            {sky.nextMilestone && (
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className="animate-shimmer h-full rounded-full bg-gradient-to-r from-[#2E856E] via-[#38A169] to-[#2F95B8] transition-all duration-700"
                  style={{ width: `${Math.max(6, sky.progressToNextPct)}%` }}
                />
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
              {SKY_MILESTONES.map((m) => {
                const unlocked = sky.totalLitStarsAllTime >= m.minStars;
                const isPreviewing = previewLevel === m.level;
                const isCurrent = !previewLevel && sky.milestone.level === m.level;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setPreviewLevel((cur) => (cur === m.level ? null : m.level))
                    }
                    className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition-all active:scale-[0.98] sm:flex-col sm:items-start ${
                      isPreviewing
                        ? 'border-[#E09132] bg-[#FFF7EA] ring-1 ring-[#E09132]/40 dark:border-[#F0A94E] dark:bg-[#2A2318]'
                        : isCurrent
                          ? 'border-[#2E856E]/40 bg-[#EBF7F2] dark:border-[#5CC5A5]/40 dark:bg-[#192D26]'
                          : unlocked
                            ? 'border-black/[0.06] bg-white/80 hover:bg-white dark:border-white/10 dark:bg-[#1D2723]'
                            : 'border-dashed border-black/[0.09] bg-black/[0.02] opacity-80 hover:opacity-100 dark:border-white/10 dark:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 sm:w-full sm:justify-between">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: m.accentHex }}
                      />
                      <span className="text-[10px] font-bold text-[#7D8984] tabular-nums">
                        {m.minStars === 0 ? 'Start' : `${m.minStars}+ ★`}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px] font-bold text-[#1E2623] dark:text-white">
                        {m.title}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#7D8984]">
                        {m.subtitle}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-[#2E856E] dark:text-[#68CC96]">
                      {isPreviewing ? (
                        <Eye className="h-3.5 w-3.5 text-[#E09132]" />
                      ) : unlocked ? (
                        '✓'
                      ) : (
                        <Lock className="h-3 w-3 text-[#9CA6A1]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Legend of Star Hues & Stages */}
          <div className="ios-card rounded-[24px] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#7D8984]">
              Ce exprimă fiecare stea
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[
                { label: 'Echilibru complet', color: '#73E8AD' },
                { label: 'Mișcare & Sală', color: '#FFA78D' },
                { label: 'Apă & Nutriție', color: '#7EE0FF' },
                { label: 'Focus & Rutină', color: '#FFE08A' },
                { label: 'Concediu (Semilună)', color: '#CDC6FF' },
              ].map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-3 py-1 text-[11px] font-semibold text-[#3B4540] dark:bg-white/[0.06] dark:text-[#D9E0DC]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#7D8984]">
              Pe măsură ce bifezi acțiuni azi, steaua zilei evoluează live:{' '}
              <strong className="text-[#1E2623] dark:text-white">
                Sămânță → Scânteie → Stea Vie → Stea Strălucitoare → Stea Polară
              </strong>
              . Zilele consecutive se unesc în constelații, iar zilele de Concediu fac o punte
              liniștită care nu îți rupe ritmul.
            </p>
          </div>
        </>
      )}
    </section>
  );
};
