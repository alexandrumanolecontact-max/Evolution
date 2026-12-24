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
      <div className="rounded-2xl border border-[#D3CEC2] bg-gradient-to-br from-[#2B221B] to-[#3A2D22] p-3.5 text-[#FFFFFF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-[#C78A42]" />
            <h4 className="font-display text-sm font-bold text-[#FFFFFF]">Motorul de Corelații (Insights)</h4>
          </div>
          <div className="flex rounded-lg bg-black/35 p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className={`rounded-md px-2 py-1 transition ${
                !demoMode ? 'bg-[#3B7A69] text-[#1E1610]' : 'text-[#9BA6A0] hover:text-white'
              }`}
            >
              Datele Mele ({Object.keys(state.dailyLogs).length}z)
            </button>
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition ${
                demoMode ? 'bg-[#3B7A69] text-[#1E1610]' : 'text-[#9BA6A0] hover:text-white'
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
              <div style={{ width: `${Math.max(4, progressTo30)}%` }} className="h-full rounded-full bg-[#C78A42]" />
            </div>
          </div>
        )}
      </div>

      {/* Correlation Insight Cards */}
      {report.insights.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D3CEC2] bg-[#FFFFFF] p-5 text-center">
          <TrendingUp className="mx-auto h-6 w-6 text-[#8D5C21]" />
          <div className="mt-2 font-display text-xs font-bold text-[#1E2623]">
            Încă colectăm primele tale date reale
          </div>
          <p className="mt-1 text-xs text-[#606B66]">
            După 7–14 zile cu somn, energie, apă și Deep Work înregistrate, aici vor apărea automat descoperirile
            matematice despre tine. Până atunci, poți apăsa <strong>„Exemplu 60 Zile”</strong> mai sus ca să vezi motorul
            la lucru!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {report.insights.map((ins) => (
            <div key={ins.id} className="rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-3.5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[#EFECE4] px-2 py-0.5 text-[9px] font-bold uppercase text-[#7A5B2C]">
                      {ins.category}
                    </span>
                    <span className="text-[10px] text-[#848F8A] tabular-nums">
                      n = {ins.sampleSize} zile · {ins.confidence}
                    </span>
                  </div>
                  <h5 className="mt-1 font-display text-xs font-bold text-[#1E2623]">{ins.title}</h5>
                </div>
                <span className="shrink-0 rounded-xl bg-[#2D6A4E] px-2.5 py-1 text-xs font-extrabold text-[#EFECE4] tabular-nums">
                  {ins.deltaBadge}
                </span>
              </div>

              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#3B4540]">{ins.headline}</p>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#2D6A4E]/30 bg-[#E8F1E6] px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-[#2D6A4E]">{ins.metricALabel}</div>
                  <div className="font-display text-sm font-bold text-[#1F3D29] tabular-nums">{ins.metricAValue}</div>
                </div>
                <div className="rounded-xl border border-[#E4DFD4] bg-[#EFECE4] px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-[#606B66]">{ins.metricBLabel}</div>
                  <div className="font-display text-sm font-bold text-[#3B4540] tabular-nums">{ins.metricBValue}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Weekday Productivity & Hydration Chart */}
      {report.weekdayProfile.some((w) => w.sampleDays > 0) && (
        <div className="rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2623]">
              <Calendar className="h-4 w-4 text-[#3B7A69]" /> Profil pe Zilele Săptămânii (Deep Work min & Obiceiuri %)
            </div>
          </div>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.weekdayProfile}>
                <XAxis dataKey="dayShort" tick={{ fontSize: 10, fill: '#606B66' }} />
                <YAxis tick={{ fontSize: 10, fill: '#606B66' }} width={30} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E2623',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#EFECE4',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="avgDeepWorkMin" name="Deep Work (min)" fill="#C78A42" radius={[5, 5, 0, 0]} />
                <Bar dataKey="avgHabitsPct" name="Obiceiuri (%)" fill="#2D6A4E" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[9px] text-[#606B66] tabular-nums">
            {report.weekdayProfile.map((w) => (
              <div key={w.dayIndex} className="rounded-lg bg-[#EFECE4] py-1">
                <div className="font-bold text-[#1E2623]">{w.dayShort}</div>
                <div>{w.avgWaterL}L</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
