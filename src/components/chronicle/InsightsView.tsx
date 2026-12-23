import React, { useMemo, useState } from 'react';
import { Brain, Calendar, Sparkles, TrendingUp } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import { build60DayInsightsDemoState, computeInsights } from '../../engine/insightsEngine';

export const InsightsView: React.FC = () => {
  const { state } = useCronica();
  const [demoMode, setDemoMode] = useState(false);

  const report = useMemo(() => {
    const src = demoMode ? build60DayInsightsDemoState(state) : state;
    return computeInsights(src);
  }, [state, demoMode]);

  const progressTo30 = Math.min(100, Math.round((report.daysAnalyzed / 30) * 100));

  return (
    <div className="space-y-3.5">
      {/* Header & Real vs 60-Day Demo Switch */}
      <div className="rounded-2xl border border-[#D1D1D6] bg-gradient-to-br from-[#2B221B] to-[#3A2D22] p-3.5 text-[#FFFFFF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-[#FF9500]" />
            <h4 className="font-display text-sm font-bold text-[#FFFFFF]">Motorul de Corelații (Insights)</h4>
          </div>
          <div className="flex rounded-lg bg-black/35 p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className={`rounded-md px-2 py-1 transition ${
                !demoMode ? 'bg-[#007AFF] text-[#1E1610]' : 'text-[#AEAEB2] hover:text-white'
              }`}
            >
              Datele Mele ({Object.keys(state.dailyLogs).length}z)
            </button>
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition ${
                demoMode ? 'bg-[#007AFF] text-[#1E1610]' : 'text-[#AEAEB2] hover:text-white'
              }`}
            >
              <Sparkles className="h-2.5 w-2.5" /> Exemplu 60 Zile
            </button>
          </div>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#E2D4BF]">
          {demoMode
            ? 'Previzualizare pe 60 de zile realiste — exact așa vor arăta corelațiile tale matematice pe măsură ce aduni date reale.'
            : report.topHeadline}
        </p>

        {!demoMode && report.daysAnalyzed < 30 && (
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10px] text-[#CEBFA8]">
              <span>Maturitate statistică (țintă 30–60 zile)</span>
              <span className="font-bold tabular-nums">{report.daysAnalyzed} / 30 zile</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div style={{ width: `${Math.max(4, progressTo30)}%` }} className="h-full rounded-full bg-[#FF9500]" />
            </div>
          </div>
        )}
      </div>

      {/* Correlation Insight Cards */}
      {report.insights.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D1D1D6] bg-[#FFFFFF] p-5 text-center">
          <TrendingUp className="mx-auto h-6 w-6 text-[#C86D00]" />
          <div className="mt-2 font-display text-xs font-bold text-[#1C1C1E]">
            Încă colectăm primele tale date reale
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">
            După 7–14 zile cu somn, energie, apă și Deep Work înregistrate, aici vor apărea automat descoperirile
            matematice despre tine. Până atunci, poți apăsa <strong>„Exemplu 60 Zile”</strong> mai sus ca să vezi motorul
            la lucru!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {report.insights.map((ins) => (
            <div key={ins.id} className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[#F2F2F7] px-2 py-0.5 text-[9px] font-bold uppercase text-[#7A5B2C]">
                      {ins.category}
                    </span>
                    <span className="text-[10px] text-[#8E8E93] tabular-nums">
                      n = {ins.sampleSize} zile · {ins.confidence}
                    </span>
                  </div>
                  <h5 className="mt-1 font-display text-xs font-bold text-[#1C1C1E]">{ins.title}</h5>
                </div>
                <span className="shrink-0 rounded-xl bg-[#248A3D] px-2.5 py-1 text-xs font-extrabold text-[#F2F2F7] tabular-nums">
                  {ins.deltaBadge}
                </span>
              </div>

              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#3A3A3C]">{ins.headline}</p>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#248A3D]/30 bg-[#E8F1E6] px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-[#248A3D]">{ins.metricALabel}</div>
                  <div className="font-display text-sm font-bold text-[#1F3D29] tabular-nums">{ins.metricAValue}</div>
                </div>
                <div className="rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-[#6E6E73]">{ins.metricBLabel}</div>
                  <div className="font-display text-sm font-bold text-[#3A3A3C] tabular-nums">{ins.metricBValue}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Weekday Productivity & Hydration Chart */}
      {report.weekdayProfile.some((w) => w.sampleDays > 0) && (
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
              <Calendar className="h-4 w-4 text-[#007AFF]" /> Profil pe Zilele Săptămânii (Deep Work min & Obiceiuri %)
            </div>
          </div>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.weekdayProfile}>
                <XAxis dataKey="dayShort" tick={{ fontSize: 10, fill: '#6E6E73' }} />
                <YAxis tick={{ fontSize: 10, fill: '#6E6E73' }} width={30} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1C1C1E',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#F2F2F7',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="avgDeepWorkMin" name="Deep Work (min)" fill="#FF9500" radius={[5, 5, 0, 0]} />
                <Bar dataKey="avgHabitsPct" name="Obiceiuri (%)" fill="#248A3D" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[9px] text-[#6E6E73] tabular-nums">
            {report.weekdayProfile.map((w) => (
              <div key={w.dayIndex} className="rounded-lg bg-[#F2F2F7] py-1">
                <div className="font-bold text-[#1C1C1E]">{w.dayShort}</div>
                <div>{w.avgWaterL}L</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
