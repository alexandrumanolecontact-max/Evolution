import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import { addDaysISO } from '../../engine/cityEngine';
import { MakeTimeFocusCard } from '../ios/MakeTimeFocusCard';

function formatHm(totalMin: number): string {
  if (totalMin <= 0) return '0 min';
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const GuildModule: React.FC = () => {
  const { state, city, activeDate, activeLog, isViewingFutureDate, addDeepWorkSession } = useCronica();

  // Clean 3-Hour Daily Work Timer (no project/category/money clutter)
  const [presetMin, setPresetMin] = useState<number>(60);
  const [secondsLeft, setSecondsLeft] = useState<number>(60 * 60);
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (m: number) => {
    setRunning(false);
    setPresetMin(m);
    setSecondsLeft(m * 60);
  };

  const targetMin = activeLog.planMode === 'B' ? 45 : 180;

  const todayMinutes = useMemo(
    () =>
      state.deepWorkSessions
        .filter((s) => s.date === activeDate)
        .reduce((sum, s) => sum + s.durationMin, 0),
    [state.deepWorkSessions, activeDate]
  );

  const todayPct = Math.min(100, Math.round((todayMinutes / targetMin) * 100));
  const remainingMin = Math.max(0, targetMin - todayMinutes);

  // Last 7 days work hours bar chart
  const last7DaysData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDaysISO(activeDate, i - 6);
      const mins = state.deepWorkSessions
        .filter((s) => s.date === date)
        .reduce((sum, s) => sum + s.durationMin, 0);
      return {
        day: date.slice(5),
        ore: Number((mins / 60).toFixed(2)),
      };
    });
  }, [state.deepWorkSessions, activeDate]);

  const handleCompleteWork = (overrideMin?: number) => {
    const elapsedMin =
      overrideMin ??
      Math.max(5, Math.round((presetMin * 60 - secondsLeft) / 60) || presetMin);
    addDeepWorkSession({
      date: activeDate,
      category: 'altele',
      durationMin: elapsedMin,
      goal:
        note.trim() ||
        (activeLog.highlight?.title ? `★ Highlight: ${activeLog.highlight.title}` : 'Sesiune de lucru'),
      completed: true,
    });
    setRunning(false);
    setSecondsLeft(presetMin * 60);
    setNote('');
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* 0. Make Time — Daily Highlight, Monday Weekly Objectives & History */}
      <MakeTimeFocusCard
        activeDate={activeDate}
        activeLog={activeLog}
        isFuture={isViewingFutureDate}
        variant="focus"
      />

      {/* 1. Daily 3-Hour Work Progress Card */}
      <div className="rounded-[24px] border border-[#E4DFD4] bg-[#FFFFFF] p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#C78A42]" />
            <span className="font-display text-sm font-bold text-[#1E2623]">
              Ținta zilei: {activeLog.planMode === 'B' ? '45 min (Zi grea)' : '3 ore de lucru'}
            </span>
          </div>
          <span className="font-display text-sm font-bold text-[#C78A42] tabular-nums">
            {formatHm(todayMinutes)} / {activeLog.planMode === 'B' ? '45m' : '3h'}
          </span>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C78A42] to-[#4E9671] transition-all duration-500"
            style={{ width: `${todayPct}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#606B66] tabular-nums">
          <span>
            {remainingMin > 0
              ? `Mai rămân ${formatHm(remainingMin)} azi`
              : 'Ținta de azi completă ✓'}
          </span>
          <span>Total cumulat: {city.stats.totalDeepWorkHours} ore</span>
        </div>
      </div>

      {/* 2. Clean Dark Focus Timer */}
      <div className="rounded-[24px] border border-[#52D1AA]/20 bg-gradient-to-br from-[#143339] via-[#132734] to-[#1F1F3C] p-5 text-center text-white shadow-sm">
        <div className="flex flex-wrap justify-center gap-1.5">
          {[
            { m: 15, label: '15m' },
            { m: 30, label: '30m' },
            { m: 45, label: '45m' },
            { m: 60, label: '60m' },
            { m: 90, label: '90m' },
          ].map((p) => (
            <button
              key={p.m}
              type="button"
              onClick={() => selectPreset(p.m)}
              className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums transition ${
                presetMin === p.m
                  ? 'bg-[#3B7A69] text-white'
                  : 'bg-white/10 text-white/75 hover:bg-white/15'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="my-5 font-display text-5xl font-bold tracking-tight text-white tabular-nums">
          {minsDisplay}:{secsDisplay}
        </div>

        <div className="mb-4">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              activeLog.highlight?.title
                ? `Implicit: ★ ${activeLog.highlight.title}`
                : 'Notiță opțională (poți lăsa gol)...'
            }
            className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-white/45 outline-none focus:border-[#3B7A69]"
          />
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#3B7A69] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2E6455]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pauză' : 'Pornește'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(presetMin * 60);
            }}
            className="rounded-full bg-white/12 p-2.5 text-white/80 hover:bg-white/20"
            aria-label="Resetează timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleCompleteWork(presetMin)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4E9671] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3E805E]"
          >
            <Check className="h-4 w-4" /> Loghează {presetMin}m
          </button>
        </div>
      </div>

      {/* 3. Last 7 Days Work Hours Chart */}
      <div className="rounded-[24px] border border-[#E4DFD4] bg-[#FFFFFF] p-4">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#1E2623]">
          <span>Ultimele 7 zile (ore de lucru)</span>
          <span className="text-[11px] font-medium text-[#848F8A]">Țintă: 3h / zi</span>
        </div>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last7DaysData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#848F8A' }} />
              <YAxis tick={{ fontSize: 10, fill: '#848F8A' }} domain={[0, (max: number) => Math.max(3.5, Math.ceil(max))]} />
              <Tooltip
                formatter={(v: number) => [`${v} ore`, 'Lucru']}
                contentStyle={{
                  backgroundColor: '#1E2623',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#FFFFFF',
                  fontSize: '11px',
                }}
              />
              <ReferenceLine y={3} stroke="#4E9671" strokeDasharray="3 3" />
              <Bar dataKey="ore" fill="#C78A42" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Recent Work Sessions (Clean, No Project Categories) */}
      {state.deepWorkSessions.length > 0 && (
        <div className="space-y-1.5">
          <h4 className="px-1 font-display text-xs font-bold uppercase text-[#606B66]">
            Sesiuni Recente
          </h4>
          {state.deepWorkSessions.slice(0, 10).map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="truncate font-semibold text-[#1E2623]">
                  {s.goal || 'Sesiune de lucru'}
                </div>
                <div className="text-[11px] text-[#848F8A] tabular-nums">{s.date}</div>
              </div>
              <span className="shrink-0 rounded-full bg-[#C78A42]/15 px-2.5 py-0.5 font-bold text-[#8D5C21] tabular-nums">
                {formatHm(s.durationMin)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
