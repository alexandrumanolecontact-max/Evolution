import React, { useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Eye, RotateCcw } from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { addDaysISO } from '../engine/cityEngine';

const SHORT_DAYS_RO = ['Du', 'Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ'];
const SHORT_MONTHS_RO = [
  'Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun',
  'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatCompactDateRo(iso: string, todayISO: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const dow = SHORT_DAYS_RO[dt.getUTCDay()];
  const mon = SHORT_MONTHS_RO[(m || 1) - 1] || '';
  const yesterdayISO = addDaysISO(todayISO, -1);
  const tomorrowISO = addDaysISO(todayISO, 1);

  if (iso === todayISO) return `Astăzi, ${d} ${mon}`;
  if (iso === yesterdayISO) return `Ieri, ${d} ${mon}`;
  if (iso === tomorrowISO) return `Mâine, ${d} ${mon}`;
  const yearSuffix = y !== Number(todayISO.slice(0, 4)) ? ` ${y}` : '';
  return `${dow}, ${d} ${mon}${yearSuffix}`;
}

export const ActiveDateBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    todayISO,
    activeDate,
    isEditingPastDate,
    isViewingFutureDate,
    setActiveDate,
    resetToToday,
  } = useCronica();
  const dateInputRef = useRef<HTMLInputElement>(null);

  const tomorrowISO = addDaysISO(todayISO, 1);
  const maxFutureISO = addDaysISO(todayISO, 365);
  const label = formatCompactDateRo(activeDate, todayISO);
  const isNotToday = isEditingPastDate || isViewingFutureDate;

  const openNativePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback for mobile Safari/WebView
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div
      className={`flex items-center justify-between gap-2 transition-colors ${
        isViewingFutureDate
          ? compact
            ? 'rounded-2xl bg-[#E5F4FA] px-3 py-1.5 text-[#1D6E8A] dark:bg-[#5CC3E3]/16 dark:text-[#7FD3EE]'
            : 'rounded-2xl bg-[#E5F4FA] px-3 py-2 text-[#1D6E8A] dark:bg-[#5CC3E3]/16 dark:text-[#7FD3EE]'
          : compact
            ? isEditingPastDate
              ? 'rounded-2xl bg-[#FAF1E4] px-3 py-1.5 text-[#8D5C21] dark:bg-[#E3AA64]/15 dark:text-[#E3AA64]'
              : 'px-0.5 py-0.5 text-[#606B66] dark:text-[#9BA6A0]'
            : isEditingPastDate
              ? 'rounded-2xl bg-[#FAF1E4] px-3 py-2 text-[#8D5C21] dark:bg-[#E3AA64]/15 dark:text-[#E3AA64]'
              : 'rounded-2xl bg-white px-3 py-2 text-[#1E2623] shadow-[0_1px_4px_rgba(0,0,0,0.03)] dark:bg-[#1B211E] dark:text-white'
      }`}
    >
      <div className="flex min-w-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveDate(addDaysISO(activeDate, -1))}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-current opacity-80 transition hover:bg-black/[0.05] active:scale-95 dark:hover:bg-white/10"
          aria-label="Ziua anterioară"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="relative flex min-w-0 items-center">
          <button
            type="button"
            onClick={openNativePicker}
            className="flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold transition hover:bg-black/[0.04] tabular-nums dark:hover:bg-white/10"
            title="Alege o zi din calendar (inclusiv zile viitoare)"
          >
            {isViewingFutureDate ? (
              <Eye className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <CalendarDays className="h-3.5 w-3.5 shrink-0 opacity-70" />
            )}
            <span className="truncate">{label}</span>
          </button>
          <input
            ref={dateInputRef}
            type="date"
            value={activeDate}
            max={maxFutureISO}
            onChange={(e) => {
              if (e.target.value) setActiveDate(e.target.value);
            }}
            aria-label="Alege data din calendar"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
            tabIndex={-1}
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveDate(addDaysISO(activeDate, 1))}
          disabled={activeDate >= maxFutureISO}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-current opacity-80 transition hover:bg-black/[0.05] active:scale-95 disabled:opacity-25 dark:hover:bg-white/10"
          aria-label="Ziua următoare"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {isNotToday ? (
        <div className="flex shrink-0 items-center gap-1.5">
          {isViewingFutureDate && (
            <span className="hidden rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-bold text-[#1D6E8A] sm:inline dark:bg-black/25 dark:text-[#7FD3EE]">
              Citire
            </span>
          )}
          <button
            type="button"
            onClick={resetToToday}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2E856E] px-3 py-1 text-[11px] font-semibold text-white transition active:scale-95"
          >
            <RotateCcw className="h-3 w-3" /> Azi
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setActiveDate(tomorrowISO)}
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#2F95B8] transition hover:bg-[#2F95B8]/10 dark:text-[#7FD3EE]"
        >
          Mâine →
        </button>
      )}
    </div>
  );
};
