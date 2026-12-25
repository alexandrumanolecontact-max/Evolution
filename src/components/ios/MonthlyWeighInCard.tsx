import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Edit3,
  Minus,
  Plus,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import type { BodyMeasurement } from '../../types/cronica';
import { playGentleChime } from '../../lib/chime';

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

const MONTHS_SHORT_RO = [
  'Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun',
  'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function getMonthWeighInContext(isoDate: string): {
  year: number;
  monthIndex: number; // 0..11
  monthKey: string; // YYYY-MM
  monthName: string;
  dayOfMonth: number;
  daysInMonth: number;
  daysLeftInMonth: number;
  isEndOfMonthWindow: boolean;
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  const year = y || 2027;
  const monthIndex = Math.max(0, Math.min(11, (m || 1) - 1));
  const dayOfMonth = d || 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const daysLeftInMonth = Math.max(0, daysInMonth - dayOfMonth);
  return {
    year,
    monthIndex,
    monthKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
    monthName: MONTHS_FULL_RO[monthIndex] || '',
    dayOfMonth,
    daysInMonth,
    daysLeftInMonth,
    // Last 3 calendar days of the month (e.g. 29, 30, 31 or 26, 27, 28 Feb)
    isEndOfMonthWindow: daysLeftInMonth <= 2,
  };
}

/**
 * Finds the latest weight measurement recorded in a given YYYY-MM month
 * (ignoring the initial auto-generated baseline entry unless it's the only one explicitly edited).
 */
export function getLatestWeightForMonth(
  measurements: BodyMeasurement[],
  monthKey: string,
  includeBaseline = false
): BodyMeasurement | null {
  const matches = measurements
    .filter(
      (m) =>
        typeof m.weightKg === 'number' &&
        m.date.startsWith(`${monthKey}-`) &&
        (includeBaseline || m.id !== 'meas-baseline')
    )
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  return matches[0] || null;
}

interface MonthlyWeighInCardProps {
  activeDate: string;
  isFuture?: boolean;
  variant?: 'dashboard' | 'full';
  onOpenBodyTab?: () => void;
}

export const MonthlyWeighInCard: React.FC<MonthlyWeighInCardProps> = ({
  activeDate,
  isFuture = false,
  variant = 'dashboard',
  onOpenBodyTab,
}) => {
  const { state, city, todayISO, addMeasurement, deleteMeasurement } = useCronica();

  const ctx = useMemo(() => getMonthWeighInContext(activeDate), [activeDate]);
  const [selectedYear, setSelectedYear] = useState<number>(ctx.year);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(ctx.monthKey);

  useEffect(() => {
    setSelectedYear(ctx.year);
    setSelectedMonthKey(ctx.monthKey);
  }, [ctx.year, ctx.monthKey]);

  const effectiveMonthKey = variant === 'full' ? selectedMonthKey : ctx.monthKey;
  const effectiveYear = Number(effectiveMonthKey.slice(0, 4)) || ctx.year;
  const effectiveMonthIdx = Math.max(0, Math.min(11, (Number(effectiveMonthKey.slice(5, 7)) || 1) - 1));
  const effectiveMonthName = MONTHS_FULL_RO[effectiveMonthIdx] || ctx.monthName;
  // Strictly lock future months (even when browsing 2027 in Progres -> Corp!)
  const isMonthInFuture = isFuture || effectiveMonthKey > todayISO.slice(0, 7);

  const currentMonthEntry = useMemo(
    () => getLatestWeightForMonth(state.measurements, effectiveMonthKey, false),
    [state.measurements, effectiveMonthKey]
  );

  // Previous recorded weight strictly before this month (falls back to startingWeightKg)
  const previousWeightKg = useMemo(() => {
    const prior = state.measurements
      .filter((m) => typeof m.weightKg === 'number' && m.date.slice(0, 7) < effectiveMonthKey)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return prior?.weightKg ?? state.profile.startingWeightKg;
  }, [state.measurements, effectiveMonthKey, state.profile.startingWeightKg]);

  const [editing, setEditing] = useState(false);
  const [weightVal, setWeightVal] = useState<number>(
    currentMonthEntry?.weightKg ?? city.stats.latestWeightKg
  );
  const [waistVal, setWaistVal] = useState<string>(
    currentMonthEntry?.waistCm ? String(currentMonthEntry.waistCm) : ''
  );
  const [noteVal, setNoteVal] = useState<string>('');

  useEffect(() => {
    setWeightVal(currentMonthEntry?.weightKg ?? city.stats.latestWeightKg);
    setWaistVal(currentMonthEntry?.waistCm ? String(currentMonthEntry.waistCm) : '');
    setNoteVal(
      currentMonthEntry?.notes && !currentMonthEntry.notes.startsWith('Cântar lunar')
        ? currentMonthEntry.notes
        : ''
    );
    setEditing(false);
  }, [
    effectiveMonthKey,
    currentMonthEntry?.id,
    currentMonthEntry?.weightKg,
    currentMonthEntry?.waistCm,
    city.stats.latestWeightKg,
  ]);

  const targetKg = state.profile.targetWeightKg || 73;
  const startKg = state.profile.startingWeightKg || 80;
  const activeWeight = currentMonthEntry?.weightKg ?? weightVal;
  const monthDelta = Number((activeWeight - previousWeightKg).toFixed(1));
  const totalGoalSpan = Math.max(0.5, Math.abs(startKg - targetKg));
  const progressTowardGoalPct = Math.min(
    100,
    Math.max(
      0,
      Math.round(((startKg - city.stats.latestWeightKg) / totalGoalSpan) * 100)
    )
  );
  const remainingToGoal = Number((city.stats.latestWeightKg - targetKg).toFixed(1));

  // Build 12-month grid for selectedYear (variant === 'full')
  const yearMonths = useMemo(() => {
    if (variant !== 'full') return [];
    let prevKg: number | null = null;
    // Find last weight from prior year as initial reference
    const priorYearEntry = state.measurements
      .filter((m) => typeof m.weightKg === 'number' && m.date < `${selectedYear}-01-01`)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    prevKg = priorYearEntry?.weightKg ?? state.profile.startingWeightKg;

    return Array.from({ length: 12 }, (_, idx) => {
      const mk = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      const entry = getLatestWeightForMonth(state.measurements, mk, false);
      const delta =
        entry?.weightKg !== undefined && prevKg !== null
          ? Number((entry.weightKg - prevKg).toFixed(1))
          : null;
      if (entry?.weightKg !== undefined) {
        prevKg = entry.weightKg;
      }
      return {
        monthKey: mk,
        shortLabel: MONTHS_SHORT_RO[idx],
        fullLabel: MONTHS_FULL_RO[idx],
        entry,
        delta,
        isCurrentMonth: mk === ctx.monthKey,
      };
    });
  }, [variant, selectedYear, state.measurements, state.profile.startingWeightKg, ctx.monthKey]);

  const nudgeWeight = (delta: number) => {
    setWeightVal((cur) => {
      const next = Math.max(35, Math.min(200, Number((cur + delta).toFixed(1))));
      return next;
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isMonthInFuture) return;
    const cleanKg = Math.max(35, Math.min(200, Number(weightVal.toFixed(1))));
    if (!Number.isFinite(cleanKg)) return;
    const parsedWaist = waistVal.trim() ? Number(waistVal.replace(',', '.')) : undefined;
    const cleanWaist =
      parsedWaist && Number.isFinite(parsedWaist) && parsedWaist >= 45 && parsedWaist <= 180
        ? Number(parsedWaist.toFixed(1))
        : undefined;

    // Determine date for the weigh-in:
    // If logging for the active month, stamp `activeDate`; if logging for another past month, stamp that month's last day!
    let stampDate = activeDate;
    if (variant === 'full' && effectiveMonthKey !== ctx.monthKey) {
      const lastDay = new Date(Date.UTC(effectiveYear, effectiveMonthIdx + 1, 0)).getUTCDate();
      stampDate = `${effectiveMonthKey}-${String(lastDay).padStart(2, '0')}`;
    }
    if (stampDate > todayISO) stampDate = todayISO;

    // Keep 1 clean monthly weigh-in if user is updating an existing weigh-in for the same month
    if (currentMonthEntry && currentMonthEntry.id !== 'meas-baseline') {
      deleteMeasurement(currentMonthEntry.id);
    }

    addMeasurement({
      date: stampDate,
      weightKg: cleanKg,
      waistCm: cleanWaist,
      notes: noteVal.trim() || `Cântar lunar · ${effectiveMonthName} ${effectiveYear}`,
    });

    playGentleChime('complete');
    setEditing(false);
  };

  const showForm = !isMonthInFuture && (!currentMonthEntry || editing);

  return (
    <section className="ios-card relative overflow-hidden rounded-[26px] border-[#52D1AA]/24 bg-gradient-to-br from-[#ECF8F3]/94 via-[#F6F5EC]/92 to-[#EAF5FA]/92 dark:border-[#52D1AA]/26 dark:from-[#122F2C]/92 dark:via-[#142532]/90 dark:to-[#182236]/90">
      {/* Top Emerald-Cyan Scale Accent */}
      <div className="h-1 w-full bg-gradient-to-r from-[#2E856E] via-[#5EE09A] to-[#59CCF0]" />

      <div className="space-y-3 p-4">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#269E82] to-[#2F95B8] text-white shadow-[0_6px_16px_rgba(38,158,130,0.34)]">
              <Scale className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="truncate font-display text-[14.5px] font-extrabold text-[#172522] dark:text-white">
                  Cântar · {effectiveMonthName} {effectiveYear}
                </h3>
                {ctx.isEndOfMonthWindow && effectiveMonthKey === ctx.monthKey && !currentMonthEntry && (
                  <span className="rounded-full bg-[#E09132]/18 px-2 py-0.5 text-[10px] font-bold text-[#A86515] dark:bg-[#F7B259]/22 dark:text-[#FFC878]">
                    Sfârșit de lună
                  </span>
                )}
                {currentMonthEntry && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#38A169]/18 px-2 py-0.5 text-[10px] font-bold text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" /> Notat
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-[#5E706A] tabular-nums dark:text-[#9CB8B1]">
                Actual: <strong className="text-[#172522] dark:text-white">{city.stats.latestWeightKg} kg</strong> · Țintă: {targetKg} kg
                {remainingToGoal > 0 ? ` (−${remainingToGoal} kg până la țintă)` : ' · Țintă atinsă ✓'}
              </p>
            </div>
          </div>

          {variant === 'dashboard' && onOpenBodyTab && (
            <button
              type="button"
              onClick={onOpenBodyTab}
              className="shrink-0 text-[11px] font-bold text-[#2E856E] transition hover:opacity-80 dark:text-[#5EE09A]"
            >
              Istoric →
            </button>
          )}
        </div>

        {/* Read-Only Future End-of-Month Preview */}
        {isMonthInFuture ? (
          <div className="rounded-2xl bg-[#FAF7F0]/80 p-3 text-xs text-[#4F646A] dark:bg-[#11222C]/85 dark:text-[#9FC2CC]">
            <CalendarCheck className="mr-1.5 inline h-4 w-4 text-[#2F95B8] dark:text-[#59CCF0]" />
            <strong>Lună viitoare</strong> — la finalul lunii{' '}
            <strong>{effectiveMonthName} {effectiveYear}</strong> vei putea nota aici greutatea și
            talia (dimineața, pe nemâncate).
          </div>
        ) : showForm ? (
          /* Digital Interactive Scale Form */
          <form onSubmit={handleSave} className="space-y-3">
            <div className="rounded-2xl border border-[#2E856E]/20 bg-[#FAF7F0]/90 p-3.5 dark:border-[#52D1AA]/22 dark:bg-[#10212A]/92">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => nudgeWeight(-0.5)}
                    className="rounded-xl bg-black/[0.06] px-2 py-1.5 text-[11px] font-bold text-[#3B4540] transition hover:bg-black/10 active:scale-95 tabular-nums dark:bg-white/10 dark:text-[#D5E6E1]"
                  >
                    −0.5
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeWeight(-0.1)}
                    aria-label="Scade 0.1 kg"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.06] text-[#3B4540] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-[#D5E6E1]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-baseline justify-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    min={35}
                    max={200}
                    value={weightVal}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) setWeightVal(v);
                    }}
                    aria-label="Greutate în kilograme"
                    className="w-20 bg-transparent text-center font-display text-3xl font-extrabold tracking-tight text-[#172522] outline-none tabular-nums dark:text-white"
                  />
                  <span className="text-sm font-bold text-[#6A7D78] dark:text-[#9CB8B1]">kg</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => nudgeWeight(0.1)}
                    aria-label="Adaugă 0.1 kg"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.06] text-[#3B4540] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-[#D5E6E1]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeWeight(0.5)}
                    className="rounded-xl bg-black/[0.06] px-2 py-1.5 text-[11px] font-bold text-[#3B4540] transition hover:bg-black/10 active:scale-95 tabular-nums dark:bg-white/10 dark:text-[#D5E6E1]"
                  >
                    +0.5
                  </button>
                </div>
              </div>

              {/* Live Comparison vs Previous Month */}
              <div className="mt-2.5 flex items-center justify-center gap-2 text-[11px] tabular-nums">
                <span className="text-[#6A7D78] dark:text-[#90ACA5]">
                  Față de reper ({previousWeightKg} kg):
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold ${
                    monthDelta <= 0
                      ? 'bg-[#38A169]/16 text-[#227248] dark:bg-[#5EE09A]/20 dark:text-[#86F0B3]'
                      : 'bg-[#E09132]/16 text-[#A86515] dark:bg-[#F7B259]/20 dark:text-[#FFC878]'
                  }`}
                >
                  {monthDelta <= 0 ? (
                    <TrendingDown className="h-3 w-3" />
                  ) : (
                    <TrendingUp className="h-3 w-3" />
                  )}
                  {monthDelta > 0 ? `+${monthDelta}` : monthDelta} kg
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex w-28 shrink-0 items-center justify-between gap-1 rounded-2xl border border-black/[0.08] bg-[#FAF7F0] px-2.5 py-2 text-xs dark:border-white/12 dark:bg-[#10212A]">
                <span className="text-[10.5px] font-semibold text-[#6A7D78] dark:text-[#9CB8B1]">
                  Talie
                </span>
                <input
                  type="number"
                  step="0.5"
                  min={45}
                  max={180}
                  value={waistVal}
                  onChange={(e) => setWaistVal(e.target.value)}
                  placeholder="cm"
                  aria-label="Talie opțională în cm"
                  className="w-12 bg-transparent text-right text-xs font-bold text-[#18221F] placeholder:font-normal placeholder:text-[#869690] outline-none tabular-nums dark:text-white dark:placeholder:text-[#74918B]"
                />
              </label>
              <input
                type="text"
                value={noteVal}
                onChange={(e) => setNoteVal(e.target.value)}
                placeholder="Notiță opțională (ex: dimineața)..."
                className="min-w-[140px] flex-1 rounded-2xl border border-black/[0.08] bg-[#FAF7F0] px-3 py-2 text-xs text-[#18221F] placeholder:text-[#869690] outline-none focus:border-[#2E856E] dark:border-white/12 dark:bg-[#10212A] dark:text-white dark:placeholder:text-[#74918B]"
              />
              {editing && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="shrink-0 rounded-full bg-black/[0.06] px-3 py-2 text-xs font-semibold text-[#5E706A] dark:bg-white/10 dark:text-[#A2BAB4]"
                >
                  Anulează
                </button>
              )}
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#269E82] to-[#2F95B8] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(38,158,130,0.34)] transition hover:brightness-105 active:scale-95"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                Salvează
              </button>
            </div>
          </form>
        ) : (
          /* Saved Weigh-In Summary State */
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#38A169]/25 bg-[#E9F7F0]/90 px-3.5 py-3 dark:border-[#5EE09A]/25 dark:bg-[#102D29]/90">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="font-display text-2xl font-extrabold text-[#172522] dark:text-white">
                {currentMonthEntry?.weightKg} kg
              </span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  monthDelta <= 0
                    ? 'bg-[#38A169]/18 text-[#227248] dark:bg-[#5EE09A]/22 dark:text-[#86F0B3]'
                    : 'bg-[#E09132]/18 text-[#A86515] dark:bg-[#F7B259]/22 dark:text-[#FFC878]'
                }`}
              >
                {monthDelta <= 0 ? (
                  <TrendingDown className="h-3 w-3" />
                ) : (
                  <TrendingUp className="h-3 w-3" />
                )}
                {monthDelta > 0 ? `+${monthDelta}` : monthDelta} kg
              </span>
              {currentMonthEntry?.waistCm && (
                <span className="rounded-full bg-[#2F95B8]/16 px-2 py-0.5 text-[11px] font-bold text-[#1D6E8A] dark:bg-[#59CCF0]/20 dark:text-[#8EE0FA]">
                  Talie {currentMonthEntry.waistCm} cm
                </span>
              )}
              <span className="hidden text-[11px] text-[#5E706A] sm:inline dark:text-[#9CB8B1]">
                · {currentMonthEntry?.date}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.06] px-3 py-1.5 text-[11px] font-bold text-[#18221F] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
            >
              <Edit3 className="h-3 w-3" /> Modifică
            </button>
          </div>
        )}

        {/* Goal Progress Ribbon (Start -> Target) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#5E706A] tabular-nums dark:text-[#90ACA5]">
            <span>Start: {startKg} kg</span>
            <span>Progres țintă: {progressTowardGoalPct}%</span>
            <span>Țintă: {targetKg} kg</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2E856E] via-[#5EE09A] to-[#59CCF0] transition-all duration-700"
              style={{ width: `${Math.max(4, progressTowardGoalPct)}%` }}
            />
          </div>
        </div>

        {/* FULL 12-MONTH YEARLY WEIGH-IN GRID (PROGRES -> CORP) */}
        {variant === 'full' && (
          <div className="space-y-2 border-t border-black/[0.06] pt-3 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6A7D78] dark:text-[#9CB8B1]">
                Cântar lunar · {selectedYear}
              </span>
              <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-0.5 text-[10.5px] font-bold dark:bg-white/[0.08]">
                {[2026, 2027].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setSelectedYear(yr);
                      setSelectedMonthKey(`${yr}-${String(effectiveMonthIdx + 1).padStart(2, '0')}`);
                    }}
                    className={`rounded-full px-2.5 py-0.5 tabular-nums transition ${
                      selectedYear === yr
                        ? 'bg-[#FCF9F2] text-[#172522] shadow-2xs dark:bg-[#21424B] dark:text-white'
                        : 'text-[#6A7D78] dark:text-[#9CB8B1]'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {yearMonths.map((item) => {
                const isSelected = item.monthKey === effectiveMonthKey;
                return (
                  <button
                    key={item.monthKey}
                    type="button"
                    onClick={() => setSelectedMonthKey(item.monthKey)}
                    className={`flex flex-col items-center rounded-xl border px-1.5 py-2 text-center transition active:scale-95 tabular-nums ${
                      isSelected
                        ? 'border-[#52D1AA] bg-[#2E856E]/16 text-[#172522] ring-1 ring-[#52D1AA]/40 dark:bg-[#52D1AA]/20 dark:text-white'
                        : item.entry
                          ? 'border-[#38A169]/22 bg-[#EAF7F0]/80 text-[#172522] hover:bg-[#DEF2E7] dark:border-[#5EE09A]/22 dark:bg-[#132E2A]/85 dark:text-white'
                          : 'border-black/[0.05] bg-[#FAF7F0]/60 text-[#7D8984] hover:bg-[#FAF7F0] dark:border-white/8 dark:bg-[#11212A]/65 dark:text-[#7E9B95]'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wide">
                      {item.shortLabel}
                    </span>
                    <span className="mt-0.5 text-xs font-extrabold">
                      {item.entry?.weightKg ? `${item.entry.weightKg}` : '—'}
                    </span>
                    <span
                      className={`text-[9px] font-bold ${
                        item.delta === null
                          ? 'opacity-50'
                          : item.delta <= 0
                            ? 'text-[#227248] dark:text-[#86F0B3]'
                            : 'text-[#B06C19] dark:text-[#FFC878]'
                      }`}
                    >
                      {item.delta === null
                        ? 'kg'
                        : item.delta > 0
                          ? `+${item.delta}`
                          : `${item.delta}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
