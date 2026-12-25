import React from 'react';
import {
  Clock,
  Droplets,
  Eye,
  Flame,
  Palmtree,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NavFitnessIcon, NavNutritionIcon } from './CronicaIcons';

interface DailyHeroCardProps {
  habitsDone: number;
  habitsTotal: number;
  vitalityScore: number;
  isDaySuccessful: boolean;
  isVacation: boolean;
  isRestPass?: boolean;
  availableRestPasses?: number;
  isFuture?: boolean;
  daysAhead?: number;
  planMode: 'A' | 'B';
  streak: number;
  moveDone: number; // 0..3
  mealsDone: number; // 0..4
  waterMl: number;
  workMinutes: number;
  highlightTitle?: string;
  highlightDone?: boolean;
  onSelectPlanMode: (mode: 'A' | 'B') => void;
  onActivateVacation: () => void;
  onToggleFutureVacation?: () => void;
}

function fmtWorkShort(min: number): string {
  if (min <= 0) return '0h';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const DailyHeroCard: React.FC<DailyHeroCardProps> = ({
  habitsDone,
  habitsTotal,
  vitalityScore,
  isDaySuccessful,
  isVacation,
  isRestPass = false,
  availableRestPasses = 0,
  isFuture = false,
  daysAhead = 0,
  planMode,
  streak,
  moveDone,
  mealsDone,
  waterMl,
  workMinutes,
  highlightTitle,
  highlightDone = false,
  onSelectPlanMode,
  onActivateVacation,
  onToggleFutureVacation,
}) => {
  const size = 88;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const displayPct =
    isVacation || isRestPass || isFuture ? 100 : Math.min(100, Math.max(0, vitalityScore));
  const dashOffset = circ * (1 - displayPct / 100);
  // Orbital glowing tip dot tracking the circular vitality progress ring
  const tipAngleRad = (displayPct / 100) * Math.PI * 2;
  const tipX = Number((size / 2 + r * Math.cos(tipAngleRad)).toFixed(2));
  const tipY = Number((size / 2 + r * Math.sin(tipAngleRad)).toFixed(2));
  const showOrbitalTip = !isFuture && !isVacation && !isRestPass && displayPct > 4 && displayPct < 100;

  const workTarget = planMode === 'B' ? 45 : 180;
  const movePct = isFuture ? 100 : Math.min(100, Math.round((moveDone / 3) * 100));
  const mealsPct = isFuture ? 100 : Math.min(100, Math.round((mealsDone / 4) * 100));
  const waterPct = isFuture ? 100 : Math.min(100, Math.round((waterMl / 2250) * 100));
  const workPct = isFuture ? 100 : Math.min(100, Math.round((workMinutes / workTarget) * 100));

  const moodLabel = isVacation
    ? 'Pauză protejată'
    : isRestPass
      ? 'Rest Pass · Streak salvat'
      : isFuture
        ? 'Previzualizare · Doar citire'
        : vitalityScore >= 85
          ? 'Zi excelentă'
          : isDaySuccessful
            ? 'Zi validată ✓'
            : vitalityScore >= 35
              ? 'Ești în ritm'
              : 'Un pas pe rând';

  const pillars = [
    {
      id: 'move',
      label: 'Mișcare',
      value: isFuture ? 'Plan' : `${moveDone}/3`,
      pct: movePct,
      icon: NavFitnessIcon,
      tileClass:
        'border-[#E06D53]/22 bg-[#FCEFE9]/88 dark:border-[#F58C73]/25 dark:bg-[#311E24]/82',
      iconBg: 'bg-[#E06D53]/18 text-[#C85339] dark:bg-[#F58C73]/22 dark:text-[#FF9E86]',
      barClass: 'from-[#E06D53] to-[#F5A382]',
    },
    {
      id: 'meals',
      label: 'Mâncare',
      value: isFuture ? '4 mese' : `${mealsDone}/4`,
      pct: mealsPct,
      icon: NavNutritionIcon,
      tileClass:
        'border-[#38A169]/22 bg-[#EAF7F0]/88 dark:border-[#5EE09A]/25 dark:bg-[#14302A]/82',
      iconBg: 'bg-[#38A169]/18 text-[#22764A] dark:bg-[#5EE09A]/22 dark:text-[#78ECA9]',
      barClass: 'from-[#28966C] to-[#63D999]',
    },
    {
      id: 'water',
      label: 'Apă',
      value: isFuture
        ? '2.25L'
        : waterMl % 100 === 0
          ? `${(waterMl / 1000).toFixed(1)}L`
          : `${(waterMl / 1000).toFixed(2)}L`,
      pct: waterPct,
      icon: Droplets,
      tileClass:
        'border-[#2F95B8]/22 bg-[#E8F4FA]/88 dark:border-[#59CCF0]/25 dark:bg-[#122D3C]/82',
      iconBg: 'bg-[#2F95B8]/18 text-[#1C6E8C] dark:bg-[#59CCF0]/22 dark:text-[#7CD9F7]',
      barClass: 'from-[#2693BA] to-[#6ED3F2]',
    },
    {
      id: 'work',
      label: 'Lucru',
      value: isFuture ? '3h' : fmtWorkShort(workMinutes),
      pct: workPct,
      icon: Clock,
      tileClass:
        'border-[#E09132]/22 bg-[#FBF2E2]/88 dark:border-[#F7B259]/25 dark:bg-[#30251A]/82',
      iconBg: 'bg-[#E09132]/18 text-[#A86515] dark:bg-[#F7B259]/22 dark:text-[#FFC373]',
      barClass: 'from-[#E09132] to-[#F9C66A]',
    },
  ];

  return (
    <section
      className={`ios-card relative overflow-hidden rounded-[28px] p-4 sm:p-5 ${
        isVacation
          ? 'bg-gradient-to-br from-[#E2F3FA] via-[#F2F7F8] to-[#EAEFF9] dark:border-[#59CCF0]/28 dark:from-[#113140]/92 dark:via-[#142736]/90 dark:to-[#1F213D]/90'
          : isFuture
            ? 'bg-gradient-to-br from-[#E5F2FA] via-[#F4F2F8] to-[#ECEAF9] dark:border-[#7CD9F7]/25 dark:from-[#122C3D]/92 dark:via-[#172636]/90 dark:to-[#241E42]/90'
            : 'month-hero-surface'
      }`}
    >
      {/* Crisp glass specular top-edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/25"
      />
      {/* Rich decorative ambient aurora glow orbs */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full blur-3xl ${
          isVacation
            ? 'bg-[#2F95B8]/28 dark:bg-[#59CCF0]/26'
            : 'bg-[#38A169]/22 dark:bg-[#3CE0A8]/24'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-[#E09132]/18 blur-2xl dark:bg-[#9C8DF5]/24"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-14 bottom-2 h-24 w-24 rounded-full bg-[#E06D53]/10 blur-2xl dark:bg-[#F59B62]/14"
      />

      {/* Top Row: Animated Ring + Headlines + Streak Badge */}
      <div className="relative flex items-center gap-4">
        <div className="relative shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90 drop-shadow-[0_4px_12px_rgba(46,133,110,0.18)]"
          >
            <defs>
              <linearGradient id="heroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isVacation ? '#2F95B8' : isFuture ? '#2F95B8' : '#2E856E'} />
                <stop offset="55%" stopColor={isVacation ? '#5CC3E3' : isFuture ? '#7269C4' : '#38A169'} />
                <stop offset="100%" stopColor={isVacation ? '#7BCFE8' : isFuture ? '#5CC3E3' : '#2F95B8'} />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              className="text-black/[0.06] dark:text-white/[0.09]"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="url(#heroRingGrad)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
            {showOrbitalTip && (
              <g className="animate-hero-spark">
                <circle cx={tipX} cy={tipY} r={stroke * 0.72} fill="#66E6B2" opacity="0.32" />
                <circle cx={tipX} cy={tipY} r={stroke * 0.34} fill="#FFFFFF" opacity="0.95" />
              </g>
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {isVacation ? (
              <Palmtree className="animate-gentle-float h-6 w-6 text-[#2F95B8] dark:text-[#5CC3E3]" />
            ) : isRestPass ? (
              <ShieldCheck className="animate-gentle-float h-6 w-6 text-[#2E856E] dark:text-[#6EE8B8]" />
            ) : isFuture ? (
              <>
                <Eye className="h-5 w-5 text-[#2F95B8] dark:text-[#7FD3EE]" />
                <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-[#7269C4] dark:text-[#A39CE8]">
                  plan
                </span>
              </>
            ) : (
              <>
                <span className="font-display text-[18px] font-extrabold leading-none text-[#18221F] tabular-nums dark:text-white">
                  {vitalityScore}%
                </span>
                <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#7D8984]">
                  azi
                </span>
              </>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                isVacation
                  ? 'bg-[#2F95B8]/15 text-[#227694] dark:bg-[#5CC3E3]/20 dark:text-[#5CC3E3]'
                  : isFuture
                    ? 'bg-[#2F95B8]/14 text-[#1D6E8A] dark:bg-[#5CC3E3]/20 dark:text-[#7FD3EE]'
                    : isDaySuccessful
                      ? 'bg-[#38A169]/15 text-[#277D50] dark:bg-[#61CF93]/20 dark:text-[#61CF93]'
                      : 'bg-[#2E856E]/12 text-[#2E856E] dark:bg-[#52BFA0]/18 dark:text-[#52BFA0]'
              }`}
            >
              {isFuture ? <Eye className="h-2.5 w-2.5" /> : <Sparkles className="h-2.5 w-2.5" />}
              {moodLabel}
            </span>

            {!isFuture && streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#E09132]/18 to-[#E06D53]/18 px-2.5 py-0.5 text-[10.5px] font-bold text-[#B06C19] tabular-nums dark:text-[#F2B05C]">
                <Flame className="h-3 w-3 text-[#E06D53]" />
                {streak}z
              </span>
            )}

            {!isFuture && availableRestPasses > 0 && (
              <span
                title={`${availableRestPasses} Rest Pass disponibil`}
                className="inline-flex items-center gap-1 rounded-full bg-[#2E856E]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#1E6C57] tabular-nums dark:bg-[#52D1AA]/20 dark:text-[#86ECD0]"
              >
                <Shield className="h-2.5 w-2.5 fill-current" />
                {availableRestPasses}
              </span>
            )}

            {!isFuture && !isVacation && highlightTitle && (
              <span
                title={highlightTitle}
                className={`inline-flex max-w-[155px] items-center gap-1 truncate rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  highlightDone
                    ? 'bg-[#38A169]/18 text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]'
                    : 'bg-[#E09132]/18 text-[#A86515] dark:bg-[#F7B259]/22 dark:text-[#FFC878]'
                }`}
              >
                <span>★</span>
                <span className="truncate">{highlightDone ? 'Highlight ✓' : 'Highlight activ'}</span>
              </span>
            )}
          </div>

          <div className="mt-1.5 font-display text-[22px] font-extrabold leading-tight tracking-tight text-[#18221F] tabular-nums dark:text-white">
            {isVacation ? (
              'Mod Concediu'
            ) : isFuture ? (
              'Planul zilei'
            ) : (
              <>
                {habitsDone}
                <span className="text-base font-semibold text-[#7D8984]">/{habitsTotal}</span>{' '}
                <span className="text-sm font-semibold text-[#56635E] dark:text-[#9AA7A1]">
                  obiceiuri
                </span>
              </>
            )}
          </div>

          <p className="mt-0.5 truncate text-xs text-[#7D8984] dark:text-[#9AA7A1]">
            {isVacation
              ? isFuture
                ? 'Zi viitoare planificată ca pauză protejată'
                : 'Streak și statistici protejate'
              : isFuture
                ? daysAhead === 1
                  ? 'Mâine — poți vedea mesele, antrenamentul și orarul'
                  : `Peste ${daysAhead} zile — poți vedea mesele, exercițiile și orarul`
                : planMode === 'B'
                  ? 'Mod Zi grea · țintă relaxată (min. 3)'
                  : 'Toată ziua într-un singur loc'}
          </p>
        </div>
      </div>

      {/* 4 Colorful Mini Pillar Tiles */}
      {!isVacation && (
        <div className="relative mt-4 grid grid-cols-4 gap-2">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${p.tileClass}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-xl transition-transform duration-200 ${p.iconBg}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[11px] font-extrabold text-[#18221F] tabular-nums dark:text-white">
                    {p.value}
                  </span>
                </div>
                <div className="mt-1.5 text-[10px] font-semibold text-[#5E706A] dark:text-[#A4C0B9]">{p.label}</div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${p.barClass} transition-all duration-700 ease-out ${
                      !isFuture && p.pct >= 100 ? 'animate-shimmer' : ''
                    }`}
                    style={{ width: `${Math.max(p.pct > 0 ? 10 : 0, p.pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sleek Mode Selector (or Future Vacation Pre-Planner) */}
      {isFuture ? (
        <div className="ios-segmented relative mt-3.5 grid grid-cols-2 gap-1 rounded-full p-1 text-[11.5px] font-semibold">
          <button
            type="button"
            onClick={() => {
              if (isVacation) onToggleFutureVacation?.();
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 transition-all duration-200 ${
              !isVacation
                ? 'bg-[#FCF9F2] text-[#1D6E8A] shadow-sm dark:bg-[#1E3F4D] dark:text-[#7FD3EE] dark:ring-1 dark:ring-[#59CCF0]/25'
                : 'text-[#56635E] hover:text-[#18221F] dark:text-[#9CB8B1]'
            }`}
          >
            <Eye className="h-3 w-3" />
            Previzualizare plan
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isVacation) onActivateVacation();
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 transition-all duration-200 ${
              isVacation
                ? 'bg-gradient-to-r from-[#2F95B8] to-[#3DA7CA] text-white shadow-sm'
                : 'text-[#56635E] hover:text-[#18221F] dark:text-[#9AA7A1]'
            }`}
          >
            <Palmtree className="h-3 w-3" />
            Planifică Concediu
          </button>
        </div>
      ) : (
        <div className="ios-segmented relative mt-3.5 grid grid-cols-3 gap-1 rounded-full p-1 text-[11.5px] font-semibold">
          <button
            type="button"
            onClick={() => onSelectPlanMode('A')}
            className={`rounded-full py-1.5 transition-all duration-200 ${
              !isVacation && planMode === 'A'
                ? 'bg-[#FCF9F2] text-[#18221F] shadow-sm dark:bg-[#1F4247] dark:text-white dark:ring-1 dark:ring-[#52D1AA]/25'
                : 'text-[#56635E] hover:text-[#18221F] dark:text-[#9CB8B1]'
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => onSelectPlanMode('B')}
            className={`rounded-full py-1.5 transition-all duration-200 ${
              !isVacation && planMode === 'B'
                ? 'bg-[#FCF9F2] text-[#B06C19] shadow-sm dark:bg-[#3A2D1E] dark:text-[#FFC373] dark:ring-1 dark:ring-[#F7B259]/30'
                : 'text-[#56635E] hover:text-[#18221F] dark:text-[#9CB8B1]'
            }`}
          >
            Zi grea
          </button>
          <button
            type="button"
            onClick={onActivateVacation}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 transition-all duration-200 ${
              isVacation
                ? 'bg-gradient-to-r from-[#2F95B8] to-[#3DA7CA] text-white shadow-sm'
                : 'text-[#56635E] hover:text-[#18221F] dark:text-[#9AA7A1]'
            }`}
          >
            <Palmtree className="h-3 w-3" />
            Concediu
          </button>
        </div>
      )}
    </section>
  );
};
