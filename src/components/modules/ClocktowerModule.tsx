import React, { useEffect, useMemo, useState } from 'react';
import { Check, Moon, PhoneOff, Sparkles, Star, Sun } from 'lucide-react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';

function calcDurationHours(bed: string, wake: string): number {
  const [bh, bm] = bed.split(':').map(Number);
  const [wh, wm] = wake.split(':').map(Number);
  if (Number.isNaN(bh) || Number.isNaN(wh)) return 8;
  let start = bh * 60 + (bm || 0);
  let end = wh * 60 + (wm || 0);
  if (end <= start) end += 24 * 60;
  return Number(((end - start) / 60).toFixed(1));
}

function shiftTimeStr(hhmm: string, deltaMin: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h || 6) * 60 + (m || 0) + deltaMin) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export const ClocktowerModule: React.FC = () => {
  const {
    state,
    city,
    activeDate,
    activeLog,
    isEditingPastDate,
    updateDailyLog,
    toggleHabit,
    updateProfile,
  } = useCronica();

  const targetWake = state.profile.targetWakeTime || '06:30';
  const sleepPlan = useMemo(() => {
    const bedtimeTarget = shiftTimeStr(targetWake, -8 * 60);
    const readingTime = shiftTimeStr(bedtimeTarget, -30);
    const phoneAwayTime = shiftTimeStr(bedtimeTarget, -45);
    const lastMealTime = shiftTimeStr(bedtimeTarget, -150);
    return { bedtimeTarget, readingTime, phoneAwayTime, lastMealTime };
  }, [targetWake]);

  const [bedtime, setBedtime] = useState(activeLog.sleepBedtime || sleepPlan.bedtimeTarget);
  const [waketime, setWaketime] = useState(activeLog.sleepWaketime || targetWake);
  const [quality, setQuality] = useState(activeLog.sleepQuality || 4);
  const [energy, setEnergy] = useState(activeLog.energyScore || 7);
  const [socialFreeHrs, setSocialFreeHrs] = useState(activeLog.socialMediaFreeHours || 3);

  // Sync form controls whenever user switches to another date (e.g. Yesterday)
  useEffect(() => {
    setBedtime(activeLog.sleepBedtime || sleepPlan.bedtimeTarget);
    setWaketime(activeLog.sleepWaketime || targetWake);
    setQuality(activeLog.sleepQuality || 4);
    setEnergy(activeLog.energyScore || 7);
    setSocialFreeHrs(activeLog.socialMediaFreeHours || 3);
  }, [activeDate, activeLog.updatedAt, sleepPlan.bedtimeTarget, targetWake]);

  const previewHours = calcDurationHours(bedtime, waketime);

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    updateDailyLog(
      {
        sleepBedtime: bedtime,
        sleepWaketime: waketime,
        sleepHours: previewHours,
        sleepQuality: quality,
        energyScore: energy,
        socialMediaFreeHours: socialFreeHrs,
      },
      activeDate
    );
  };

  const sleepChartData = useMemo(() => {
    return Object.values(state.dailyLogs)
      .filter((l) => l.sleepHours && l.sleepHours > 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((l) => ({
        date: l.date.slice(5),
        ore: l.sleepHours,
        energie: l.energyScore || 0,
      }));
  }, [state.dailyLogs]);

  return (
    <div className="space-y-3">
      {/* Compact 1-Line Sleep KPI Strip */}
      <div className="flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-3 py-2 text-[11px] tabular-nums">
        <span>Medie: <strong className="text-[#1C1C1E]">{city.stats.avgSleepHours > 0 ? `${city.stats.avgSleepHours}h` : '—'}</strong></span>
        <span>Țintă: <strong className="text-[#5856D6]">8–9h</strong></span>
        <span>Energie: <strong className="text-[#248A3D]">{activeLog.energyScore ? `${activeLog.energyScore}/10` : '—'}</strong></span>
      </div>

      {/* CLEAN SLEEP LADDER CARD */}
      <div className="rounded-2xl border border-[#5856D6]/45 bg-gradient-to-br from-[#1C1C2E] to-[#141422] p-3 text-[#FFFFFF] shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B5B4FF]">Trezire țintă</span>
          <span className="text-[10px] text-[#9E9CFF]">Somn 8h → {targetWake}</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {['07:30', '07:00', '06:30', '06:00'].map((wk) => (
            <button
              key={wk}
              type="button"
              onClick={() => {
                updateProfile({ targetWakeTime: wk });
                setWaketime(wk);
                setBedtime(shiftTimeStr(wk, -8 * 60));
              }}
              className={`rounded-xl py-1.5 text-xs font-bold tabular-nums transition ${
                targetWake === wk
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-white/10 text-[#E5E5FF] hover:bg-white/20'
              }`}
            >
              {wk}
            </button>
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center tabular-nums">
          <div className="rounded-lg bg-white/8 px-1.5 py-1.5">
            <div className="text-[8.5px] uppercase text-[#9E9CFF]">Cină</div>
            <div className="font-display text-xs font-bold text-[#FFB340]">{sleepPlan.lastMealTime}</div>
          </div>
          <div className="rounded-lg bg-white/8 px-1.5 py-1.5">
            <div className="text-[8.5px] uppercase text-[#9E9CFF]">Telefon</div>
            <div className="font-display text-xs font-bold text-[#F4B48C]">{sleepPlan.phoneAwayTime}</div>
          </div>
          <div className="rounded-lg bg-white/8 px-1.5 py-1.5">
            <div className="text-[8.5px] uppercase text-[#9E9CFF]">Citit</div>
            <div className="font-display text-xs font-bold text-[#9ECAE6]">{sleepPlan.readingTime}</div>
          </div>
          <div className="rounded-lg bg-white/8 px-1.5 py-1.5">
            <div className="text-[8.5px] uppercase text-[#9E9CFF]">Somn</div>
            <div className="font-display text-xs font-bold text-[#8CE0B3]">{sleepPlan.bedtimeTarget}</div>
          </div>
        </div>
      </div>

      {/* Sleep & Energy Logger */}
      <form onSubmit={handleSaveSleep} className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1C1C1E]">
            <Moon className="h-4 w-4 text-[#5856D6]" /> Jurnal Somn & Energie ({activeDate})
          </h4>
          <span className="rounded-full bg-[#F2EEFF] px-2.5 py-0.5 text-xs font-bold text-[#5856D6] tabular-nums">
            {previewHours} ore
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-[#6E6E73]">Ora culcare</span>
            <input
              type="time"
              value={bedtime}
              onChange={(e) => setBedtime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-[#6E6E73]">Ora trezire</span>
            <input
              type="time"
              value={waketime}
              onChange={(e) => setWaketime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
            />
          </label>
        </div>

        {/* Sleep Quality Stars */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#6E6E73]">Calitatea somnului:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuality(n)}
                className="p-1"
                aria-label={`${n} stele`}
              >
                <Star
                  className={`h-5 w-5 ${
                    n <= quality ? 'fill-[#FF9500] text-[#FF9500]' : 'text-[#D1D1D6]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Energy Slider 1-10 */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#6E6E73]">Energie dimineața (1–10):</span>
            <strong className="text-[#1C1C1E] tabular-nums">{energy} / 10</strong>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={energy}
            onChange={(e) => setEnergy(Number(e.target.value))}
            className="mt-1 w-full accent-[#5856D6]"
          />
        </div>

        {/* Social Media Free Hours */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#6E6E73]">Ore fără social media (blocuri focus):</span>
            <strong className="text-[#248A3D] tabular-nums">{socialFreeHrs} ore</strong>
          </div>
          <input
            type="range"
            min={0}
            max={16}
            step={0.5}
            value={socialFreeHrs}
            onChange={(e) => setSocialFreeHrs(Number(e.target.value))}
            className="mt-1 w-full accent-[#248A3D]"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#5E5075] py-2.5 text-xs font-bold text-white transition hover:bg-[#4D4062]"
        >
          Salvează Somnul & Energia
        </button>
      </form>

      {/* Digital Detox & Evening Care Anchors */}
      <div className="space-y-2">
        <h4 className="px-1 font-display text-xs font-bold uppercase text-[#6E6E73]">
          Ancore Detox & Îngrijire {isEditingPastDate ? `(${activeDate})` : 'Azi'}
        </h4>
        {[
          {
            id: 'airplane_morning' as const,
            title: 'Mod Avion până la 07:30 + lumină naturală',
            icon: Sun,
          },
          {
            id: 'phone_away_evening' as const,
            title: 'Telefon la încărcat în altă cameră la 21:30',
            icon: PhoneOff,
          },
          {
            id: 'evening_skincare' as const,
            title: 'Spălat pe față, dinți & cremă hidratantă (21:35)',
            icon: Sparkles,
          },
        ].map((item) => {
          const Icon = item.icon;
          const done = Boolean(activeLog.habits[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleHabit(item.id, activeDate)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                done ? 'border-[#248A3D]/45 bg-[#EBF5EE]' : 'border-[#E5E5EA] bg-[#FFFFFF]'
              }`}
            >
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                  done ? 'border-[#248A3D] bg-[#248A3D] text-white' : 'border-[#C7C7CC] bg-white'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <Icon className="h-3.5 w-3.5 text-[#5856D6]" />}
              </div>
              <span className={`text-xs font-semibold ${done ? 'text-[#264631] line-through' : 'text-[#1C1C1E]'}`}>
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sleep Chart */}
      {sleepChartData.length >= 2 && (
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
          <div className="mb-2 text-xs font-bold text-[#1C1C1E]">Ultimele nopți (Țintă: 8 ore)</div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepChartData}>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6E6E73' }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#6E6E73' }} width={28} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1C1C1E',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#F2F2F7',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={8} stroke="#248A3D" strokeDasharray="3 3" />
                <Bar dataKey="ore" fill="#5856D6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Sleep Transition Protocol (Chapter 6) */}
      <div className="rounded-2xl border border-[#FF9500]/50 bg-[#FFF4E5] p-3.5 text-xs leading-relaxed text-[#4C3A21]">
        <strong>Protocol de tranziție a somnului:</strong> Dacă acum te culci la 01:00–02:00, nu forța 06:00 din prima
        zi! Începe la 07:30 și coboară culcarea + trezirea cu câte <strong>30 minute la fiecare 3–4 zile</strong> până te
        stabilizezi natural la 22:00–06:00 (8 ore reale).
      </div>
    </div>
  );
};
