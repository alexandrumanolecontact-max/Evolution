import React, { useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, History, RotateCcw } from 'lucide-react';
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

  if (iso === todayISO) return `Astăzi · ${dow}, ${d} ${mon}`;
  if (iso === yesterdayISO) return `Ieri · ${dow}, ${d} ${mon}`;
  const yearSuffix = y !== Number(todayISO.slice(0, 4)) ? ` ${y}` : '';
  return `${dow}, ${d} ${mon}${yearSuffix}`;
}

export const ActiveDateBar: React.FC = () => {
  const { todayISO, activeDate, isEditingPastDate, setActiveDate, resetToToday } = useCronica();
  const dateInputRef = useRef<HTMLInputElement>(null);

  const yesterdayISO = addDaysISO(todayISO, -1);
  const label = formatCompactDateRo(activeDate, todayISO);

  const openNativePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback to focus/click on mobile Safari/WebView
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div
      className={`shrink-0 border-t px-3 py-2 transition-colors ${
        isEditingPastDate
          ? 'border-[#FF9500]/25 bg-[#FFF4E5] text-[#9A5300] dark:bg-[#FF9F0A]/15 dark:text-[#FFB340]'
          : 'border-[#E5E5EA] bg-[#F8F8FA] text-[#1C1C1E] dark:border-white/10 dark:bg-[#1C1C1E]/60 dark:text-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveDate(addDaysISO(activeDate, -1))}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
              isEditingPastDate
                ? 'bg-[#FF9500]/15 text-[#9A5300] hover:bg-[#FF9500]/25 dark:text-[#FFB340]'
                : 'bg-black/[0.05] text-[#3A3A3C] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]'
            }`}
            aria-label="Ziua anterioară"
            title="Ziua anterioară"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="relative flex min-w-0 items-center">
            <button
              type="button"
              onClick={openNativePicker}
              className={`flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-left text-xs font-bold transition tabular-nums ${
                isEditingPastDate
                  ? 'bg-white/80 text-[#9A5300] dark:bg-black/25 dark:text-[#FFB340]'
                  : 'text-[#1C1C1E] hover:bg-black/[0.05] dark:text-white dark:hover:bg-white/10'
              }`}
              title="Apasă ca să alegi orice zi din trecut"
              aria-label={`Ziua selectată: ${label}`}
            >
              {isEditingPastDate ? (
                <History className="h-3.5 w-3.5 shrink-0 text-[#FF9500]" />
              ) : (
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#007AFF] dark:text-[#409CFF]" />
              )}
              <span className="truncate">{label}</span>
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={activeDate}
              max={todayISO}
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
            disabled={activeDate >= todayISO}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-30 ${
              isEditingPastDate
                ? 'bg-[#FF9500]/15 text-[#9A5300] hover:bg-[#FF9500]/25 dark:text-[#FFB340]'
                : 'bg-black/[0.05] text-[#3A3A3C] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]'
            }`}
            aria-label="Ziua următoare"
            title="Ziua următoare"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {isEditingPastDate ? (
          <button
            type="button"
            onClick={resetToToday}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#007AFF] px-3 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#0066D6] active:scale-95"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Înapoi la Azi</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveDate(yesterdayISO)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 text-[11px] font-semibold text-[#6E6E73] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-[#D1D1D6]"
            title="Intră rapid pe ziua de ieri ca să completezi ce ai uitat"
          >
            <History className="h-3 w-3" />
            <span>Ieri</span>
          </button>
        )}
      </div>

      {isEditingPastDate && (
        <div className="mt-1 text-[10.5px] font-medium opacity-85">
          Mod editare zi trecută — tot ce bifezi se salvează pe {activeDate}.
        </div>
      )}
    </div>
  );
};
