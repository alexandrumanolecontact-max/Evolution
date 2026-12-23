import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Clock,
  Coins,
  Database,
  Download,
  Droplets,
  Dumbbell,
  Flame,
  HeartPulse,
  Moon,
  Shield,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import {
  buildActivityEventsCsv,
  buildDailyStatsCsv,
  buildDemoTelemetryState,
  computePeriodAnalytics,
  triggerCsvDownload,
  type PeriodKpi,
  type StatsPeriod,
} from '../../engine/analyticsEngine';

const DeltaBadge: React.FC<{ kpi: PeriodKpi; lowerIsBetter?: boolean }> = ({
  kpi,
  lowerIsBetter = false,
}) => {
  if (kpi.deltaPct === null || kpi.deltaAbs === 0) {
    return <span className="text-[10px] font-semibold text-[#8E8E93]">— stabil</span>;
  }
  const positive = kpi.deltaAbs > 0;
  const good = lowerIsBetter ? !positive : positive;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums ${
        good ? 'bg-[#EBF5EE] text-[#1E7E34]' : 'bg-[#FFECEF] text-[#D70015]'
      }`}
    >
      {positive ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
      {positive ? '+' : ''}
      {kpi.deltaPct}%
    </span>
  );
};

const TOOLTIP_STYLE = {
  backgroundColor: '#1C1C1E',
  border: '1px solid #D1D1D6',
  borderRadius: '10px',
  color: '#FFFFFF',
  fontSize: '11px',
};

type VolumeMetricKey =
  | 'tonnageKg'
  | 'pages'
  | 'deepWorkHours'
  | 'waterL'
  | 'stepsAvg'
  | 'screenMinAvg'
  | 'incomeRon';

const VOLUME_METRICS: { key: VolumeMetricKey; label: string; unit: string; color: string }[] = [
  { key: 'tonnageKg', label: 'Tonaj', unit: 'kg', color: '#FA114F' },
  { key: 'pages', label: 'Pagini', unit: 'pag', color: '#007AFF' },
  { key: 'deepWorkHours', label: 'Deep Work', unit: 'h', color: '#FF9500' },
  { key: 'waterL', label: 'Apă', unit: 'L', color: '#32ADE6' },
  { key: 'stepsAvg', label: 'Pași', unit: 'pași', color: '#248A3D' },
  { key: 'screenMinAvg', label: 'Telefon', unit: 'min', color: '#8A4E62' },
  { key: 'incomeRon', label: 'Venit', unit: 'RON', color: '#FF9500' },
];

type HealthLineKey =
  | 'energyScore'
  | 'moodScore'
  | 'stressScore'
  | 'backPainScore'
  | 'kneeComfortScore'
  | 'digestionScore'
  | 'sleepHours';

const HEALTH_LINES: { key: HealthLineKey; label: string; color: string }[] = [
  { key: 'energyScore', label: 'Energie', color: '#FF9500' },
  { key: 'moodScore', label: 'Moral', color: '#248A3D' },
  { key: 'stressScore', label: 'Stres', color: '#A63A2B' },
  { key: 'backPainScore', label: 'Durere Spate', color: '#FF9500' },
  { key: 'kneeComfortScore', label: 'Genunchi', color: '#007AFF' },
  { key: 'digestionScore', label: 'Digestie', color: '#6E8F43' },
  { key: 'sleepHours', label: 'Somn (h)', color: '#5856D6' },
];

export const StatsDashboardView: React.FC = () => {
  const { state, city, todayISO } = useCronica();

  const [period, setPeriod] = useState<StatsPeriod>('30d');
  const [useDemo, setUseDemo] = useState(false);
  const [disciplineChartMode, setDisciplineChartMode] = useState<'habitsPct' | 'xpEarned'>('habitsPct');
  const [nutritionChartMode, setNutritionChartMode] = useState<'kcal' | 'macros'>('kcal');
  const [volumeMetric, setVolumeMetric] = useState<VolumeMetricKey>('tonnageKg');
  const [bodyChartMode, setBodyChartMode] = useState<'weight' | 'muscles' | 'labs'>('weight');
  const [activeHealthLines, setActiveHealthLines] = useState<HealthLineKey[]>([
    'energyScore',
    'backPainScore',
    'stressScore',
    'kneeComfortScore',
  ]);

  const demoBundle = useMemo(
    () => (useDemo ? buildDemoTelemetryState(state, todayISO) : null),
    [useDemo, state, todayISO]
  );

  const activeState = demoBundle ? demoBundle.state : state;
  const activeCity = demoBundle ? demoBundle.city : city;

  const report = useMemo(
    () => computePeriodAnalytics(activeState, activeCity, period, todayISO),
    [activeState, activeCity, period, todayISO]
  );

  const realDaysCount = Object.keys(state.dailyLogs).length;
  const activeVolMeta = VOLUME_METRICS.find((m) => m.key === volumeMetric) || VOLUME_METRICS[0];

  const toggleHealthLine = (key: HealthLineKey) => {
    setActiveHealthLines((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const hasHealthData = report.dailySeries.some(
    (d) =>
      d.energyScore !== null ||
      d.moodScore !== null ||
      d.stressScore !== null ||
      d.backPainScore !== null ||
      d.kneeComfortScore !== null ||
      d.digestionScore !== null ||
      d.sleepHours !== null
  );

  const hasNutritionData = report.dailySeries.some(
    (d) => d.caloriesEst !== null || d.proteinGrams !== null
  );

  const periodLabel =
    period === '7d'
      ? 'Ultimele 7 zile vs. săpt. anterioară'
      : period === '30d'
        ? 'Ultimele 30 zile vs. luna anterioară'
        : period === '90d'
          ? 'Ultimele 90 zile vs. trimestrul anterior'
          : 'Ultimele 365 zile (evoluție anuală)';

  return (
    <div className="space-y-4">
      {/* Period Selector + Real/Demo Mode Bar */}
      <div className="space-y-2 rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
            <BarChart3 className="h-4 w-4 text-[#FF9500]" />
            <span>Statistici & Evoluție</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-[#E5E5EA] p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setUseDemo(false)}
              className={`rounded-lg px-2 py-1 transition ${
                !useDemo ? 'bg-[#1C1C1E] text-[#FFFFFF]' : 'text-[#6E6E73]'
              }`}
            >
              Date Reale
            </button>
            <button
              type="button"
              onClick={() => setUseDemo(true)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                useDemo ? 'bg-[#FF9500] text-white' : 'text-[#6E6E73]'
              }`}
            >
              <Sparkles className="h-3 w-3" /> Demo 60z
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#E5E5EA] p-1">
          {(
            [
              { id: '7d', label: 'Săpt. (7z)' },
              { id: '30d', label: 'Lună (30z)' },
              { id: '90d', label: '90 Zile' },
              { id: '365d', label: 'An (12L)' },
            ] as { id: StatsPeriod; label: string }[]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                period === p.id ? 'bg-[#007AFF] text-white shadow-xs' : 'text-[#6E6E73] hover:bg-[#D1D1D6]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-[#6E6E73]">
          <span>{periodLabel}</span>
          <span className="font-bold tabular-nums">
            {report.startDate} → {report.endDate}
          </span>
        </div>

        {!useDemo && realDaysCount < 3 && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF9500]/30 bg-[#FFF4E5] px-3 py-2 text-[11px] text-[#B25000]">
            <span>
              Ești la început ({realDaysCount} {realDaysCount === 1 ? 'zi' : 'zile'} înregistrate). Pe măsură ce bifezi zilnic, toate graficele se umplu automat!
            </span>
            <button
              type="button"
              onClick={() => setUseDemo(true)}
              className="shrink-0 rounded-lg bg-[#FF9500] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#996820]"
            >
              Vezi Demo 60z
            </button>
          </div>
        )}
      </div>

      {/* 1. PERSONAL PERFORMANCE CARD + 6-AXIS RADAR CHART */}
      <div className="rounded-[24px] border border-white/10 bg-gradient-to-br from-[#1C1C1E] via-[#242429] to-[#16161A] p-4 text-[#FFFFFF] shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#64D2FF]">
              <Shield className="h-3.5 w-3.5" /> Scor Personal · 6 Piloni
            </div>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#FFFFFF]">
              {activeState.profile.displayName} — {report.characterRank}
            </h3>
            <div className="mt-0.5 text-[11px] text-[#AEAEB2]">
              Streak {activeCity.currentStreak}z ·{' '}
              {report.kpis.totalXpPeriod.current.toLocaleString('ro-RO')} XP în perioadă
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-right tabular-nums">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#AEAEB2]">Indice Total</div>
            <div className="font-display text-lg font-extrabold text-[#64D2FF]">
              {report.powerScore}
              <span className="text-xs font-normal text-[#AEAEB2]">/600</span>
            </div>
          </div>
        </div>

        {/* Full-Width Radar Chart (Zero Label Clipping!) + 2-Col 6-Stat Bars */}
        <div className="mt-3 space-y-3">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={report.rpgAttributes}>
                <PolarGrid stroke="#5C4936" />
                <PolarAngleAxis dataKey="label" tick={{ fill: '#F4E5CA', fontSize: 11, fontWeight: 700 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Radar
                  name="Scor RPG"
                  dataKey="score"
                  stroke="#E8B955"
                  strokeWidth={2.2}
                  fill="#E8B955"
                  fillOpacity={0.34}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {report.rpgAttributes.map((attr) => (
              <div key={attr.key} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#FFF2D9]">
                    <span className="mr-1 rounded bg-white/10 px-1 py-0.5 text-[9px] text-[#FF9500]">
                      {attr.key}
                    </span>
                    {attr.label}
                  </span>
                  <span className="font-bold tabular-nums text-[#F2CA7A]">{attr.score}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${attr.score}%`, backgroundColor: attr.color }}
                    className="h-full rounded-full transition-all duration-500"
                  />
                </div>
                <div className="truncate text-[9.5px] text-[#C4B299]">{attr.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. 8 PERIOD-OVER-PERIOD KPI SCORECARDS (WEEK / MONTH DELTAS) */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Flame className="h-3.5 w-3.5 text-[#FF9500]" /> Disciplină
            </span>
            <DeltaBadge kpi={report.kpis.habitsPct} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.habitsPct.current}%
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            {report.kpis.successfulDays.current} zile câștigate (ant. {report.kpis.successfulDays.previous})
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Dumbbell className="h-3.5 w-3.5 text-[#FA114F]" /> Sală & Tonaj
            </span>
            <DeltaBadge kpi={report.kpis.tonnageKg} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.tonnageKg.current >= 1000
              ? `${(report.kpis.tonnageKg.current / 1000).toFixed(1)} t`
              : `${report.kpis.tonnageKg.current} kg`}
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            {report.kpis.workoutsCount.current} antrenamente (ant. {report.kpis.workoutsCount.previous})
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <BookOpen className="h-3.5 w-3.5 text-[#007AFF]" /> Lectură
            </span>
            <DeltaBadge kpi={report.kpis.pagesRead} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.pagesRead.current} pag
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            {report.kpis.readingSpeedPph > 0
              ? `Viteză ~${report.kpis.readingSpeedPph} pag/oră`
              : `Ant.: ${report.kpis.pagesRead.previous} pag`}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Clock className="h-3.5 w-3.5 text-[#FF9500]" /> Deep Work
            </span>
            <DeltaBadge kpi={report.kpis.deepWorkHours} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.deepWorkHours.current} h
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            Ant.: {report.kpis.deepWorkHours.previous} h focus real
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Droplets className="h-3.5 w-3.5 text-[#32ADE6]" /> Hidratare
            </span>
            <DeltaBadge kpi={report.kpis.waterTotalL} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.waterTotalL.current} L
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            Medie {report.kpis.waterAvgL.current} L/zi
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Moon className="h-3.5 w-3.5 text-[#5856D6]" /> Somn Mediu
            </span>
            <DeltaBadge kpi={report.kpis.avgSleepHours} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.avgSleepHours.current > 0 ? `${report.kpis.avgSleepHours.current} h` : '—'}
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">Țintă: 8.0 h / noapte</div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Coins className="h-3.5 w-3.5 text-[#FF9500]" /> Venituri
            </span>
            <DeltaBadge kpi={report.kpis.incomeRon} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.incomeRon.current.toLocaleString('ro-RO')} RON
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            Economii casă: +{report.kpis.houseSavingsRon.current.toLocaleString('ro-RO')} RON
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6E6E73]">
              <Database className="h-3.5 w-3.5 text-[#248A3D]" /> Telemetrie
            </span>
            <DeltaBadge kpi={report.kpis.totalXpPeriod} />
          </div>
          <div className="mt-1 font-display text-lg font-bold text-[#1C1C1E] tabular-nums">
            {report.kpis.totalEventsCount.current} acțiuni
          </div>
          <div className="text-[10px] text-[#6E6E73] tabular-nums">
            +{report.kpis.totalXpPeriod.current.toLocaleString('ro-RO')} XP acumulat
          </div>
        </div>
      </div>

      {/* 3. CHART 1: DAILY DISCIPLINE & XP CURVE */}
      <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#1C1C1E]">Evoluție Zilnică (Disciplină & XP)</div>
          <div className="flex gap-1 rounded-lg bg-[#EBEBF0] p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setDisciplineChartMode('habitsPct')}
              className={`rounded-md px-2 py-0.5 ${
                disciplineChartMode === 'habitsPct' ? 'bg-[#248A3D] text-white' : 'text-[#6E6E73]'
              }`}
            >
              Obiceiuri %
            </button>
            <button
              type="button"
              onClick={() => setDisciplineChartMode('xpEarned')}
              className={`rounded-md px-2 py-0.5 ${
                disciplineChartMode === 'xpEarned' ? 'bg-[#FF9500] text-white' : 'text-[#6E6E73]'
              }`}
            >
              XP Zilnic
            </button>
          </div>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={report.dailySeries}>
              <defs>
                <linearGradient id="statsDiscFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={disciplineChartMode === 'habitsPct' ? '#248A3D' : '#FF9500'}
                    stopOpacity={0.42}
                  />
                  <stop
                    offset="95%"
                    stopColor={disciplineChartMode === 'habitsPct' ? '#248A3D' : '#FF9500'}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
              <XAxis dataKey="shortLabel" tick={{ fontSize: 10, fill: '#6E6E73' }} minTickGap={16} />
              <YAxis
                domain={disciplineChartMode === 'habitsPct' ? [0, 100] : [0, 'auto']}
                tick={{ fontSize: 10, fill: '#6E6E73' }}
                width={32}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey={disciplineChartMode}
                name={disciplineChartMode === 'habitsPct' ? 'Obiceiuri (%)' : 'XP Câștigat'}
                stroke={disciplineChartMode === 'habitsPct' ? '#248A3D' : '#FF9500'}
                strokeWidth={2.2}
                fill="url(#statsDiscFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3B. NUTRITION & MACROS ANALYTICS (AUTO-FILLED FROM TICKED MEALS!) */}
      <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
            <Utensils className="h-4 w-4 text-[#248A3D]" /> Nutriție & Macro-uri (Medie / zi · 1 pers.)
          </div>
          <div className="flex gap-1 rounded-lg bg-[#EBEBF0] p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setNutritionChartMode('kcal')}
              className={`rounded-md px-2 py-0.5 ${
                nutritionChartMode === 'kcal' ? 'bg-[#FF9500] text-white' : 'text-[#6E6E73]'
              }`}
            >
              Calorii (kcal)
            </button>
            <button
              type="button"
              onClick={() => setNutritionChartMode('macros')}
              className={`rounded-md px-2 py-0.5 ${
                nutritionChartMode === 'macros' ? 'bg-[#248A3D] text-white' : 'text-[#6E6E73]'
              }`}
            >
              Macro-uri (g)
            </button>
          </div>
        </div>

        {/* 6 Nutrition Macro Averages with Period-over-Period Deltas */}
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Calorii</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgCaloriesKcal.current > 0
                ? `${report.kpis.avgCaloriesKcal.current}`
                : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgCaloriesKcal} />
          </div>
          <div className="rounded-xl bg-[#EBF5EE] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#2E543B]">Proteină</div>
            <div className="font-display text-sm font-bold text-[#244A31] tabular-nums">
              {report.kpis.avgProteinG.current > 0 ? `${report.kpis.avgProteinG.current}g` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgProteinG} />
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Carbs</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgCarbsG.current > 0 ? `${report.kpis.avgCarbsG.current}g` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgCarbsG} />
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Grăsimi</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgFatG.current > 0 ? `${report.kpis.avgFatG.current}g` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgFatG} />
          </div>
          <div className="rounded-xl bg-[#FFECEF] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#D70040]">Saturate (↓)</div>
            <div className="font-display text-sm font-bold text-[#D70040] tabular-nums">
              {report.kpis.avgSatFatG.current > 0 ? `${report.kpis.avgSatFatG.current}g` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgSatFatG} lowerIsBetter />
          </div>
          <div className="rounded-xl bg-[#EBF5EE] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#2E543B]">Fibre (↑)</div>
            <div className="font-display text-sm font-bold text-[#244A31] tabular-nums">
              {report.kpis.avgFiberG.current > 0 ? `${report.kpis.avgFiberG.current}g` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgFiberG} />
          </div>
        </div>

        {hasNutritionData ? (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {nutritionChartMode === 'kcal' ? (
                <AreaChart data={report.dailySeries}>
                  <defs>
                    <linearGradient id="statsKcalFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF9500" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#FF9500" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
                  <XAxis dataKey="shortLabel" tick={{ fontSize: 10, fill: '#6E6E73' }} minTickGap={16} />
                  <YAxis domain={[0, 'auto']} tick={{ fontSize: 10, fill: '#6E6E73' }} width={38} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="caloriesEst"
                    name="Calorii (kcal)"
                    stroke="#FF9500"
                    strokeWidth={2.2}
                    fill="url(#statsKcalFill)"
                    connectNulls
                  />
                </AreaChart>
              ) : (
                <LineChart data={report.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
                  <XAxis dataKey="shortLabel" tick={{ fontSize: 10, fill: '#6E6E73' }} minTickGap={16} />
                  <YAxis domain={[0, 'auto']} tick={{ fontSize: 10, fill: '#6E6E73' }} width={34} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="proteinGrams" name="Proteină (g)" stroke="#248A3D" strokeWidth={2.2} dot={report.dailySeries.length <= 14} connectNulls />
                  <Line type="monotone" dataKey="carbsGrams" name="Carbs (g)" stroke="#FF9500" strokeWidth={2} dot={report.dailySeries.length <= 14} connectNulls />
                  <Line type="monotone" dataKey="fatGrams" name="Grăsimi (g)" stroke="#007AFF" strokeWidth={1.8} dot={report.dailySeries.length <= 14} connectNulls />
                  <Line type="monotone" dataKey="saturatedFatGrams" name="Saturate (g)" stroke="#B23A22" strokeWidth={2} dot={report.dailySeries.length <= 14} connectNulls />
                  <Line type="monotone" dataKey="fiberGrams" name="Fibre (g)" stroke="#5E8C43" strokeWidth={1.8} dot={report.dailySeries.length <= 14} connectNulls />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D1D1D6] bg-[#F5EFE0] p-4 text-center text-xs text-[#6E6E73]">
            Bifează mesele zilnice în <strong>Meniu (Nutriție)</strong> — fiecare masă
            înregistrează automat caloriile, proteina, carbohidrații, grăsimile, saturatele și
            fibrele pentru graficele de aici!
          </div>
        )}
      </div>

      {/* 4. CHART 2: HEALTH, BACK PAIN, KNEE, DIGESTION, STRESS & SCREEN TIME */}
      <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
            <HeartPulse className="h-4 w-4 text-[#FA114F]" /> Sănătate, Spate, Genunchi & Stare Mentală
          </div>
        </div>

        {/* 4 Key Quantified-Self Wellness Averages */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Durere Spate (↓)</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgBackPain.current > 0 || hasHealthData
                ? `${report.kpis.avgBackPain.current}/10`
                : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgBackPain} lowerIsBetter />
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Genunchi (↑)</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgKneeComfort.current > 0 ? `${report.kpis.avgKneeComfort.current}/10` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgKneeComfort} />
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Digestie (↑)</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgDigestion.current > 0 ? `${report.kpis.avgDigestion.current}/10` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgDigestion} />
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-2 text-center">
            <div className="text-[9.5px] font-bold text-[#6E6E73]">Telefon/zi (↓)</div>
            <div className="font-display text-sm font-bold text-[#1C1C1E] tabular-nums">
              {report.kpis.avgScreenMin.current > 0 ? `${report.kpis.avgScreenMin.current}m` : '—'}
            </div>
            <DeltaBadge kpi={report.kpis.avgScreenMin} lowerIsBetter />
          </div>
        </div>

        {/* Toggleable Series Pills */}
        <div className="flex flex-wrap gap-1">
          {HEALTH_LINES.map((hl) => {
            const on = activeHealthLines.includes(hl.key);
            return (
              <button
                key={hl.key}
                type="button"
                onClick={() => toggleHealthLine(hl.key)}
                style={on ? { backgroundColor: hl.color, color: '#fff' } : undefined}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  on ? 'shadow-xs' : 'bg-[#E9DFC9] text-[#6E6E73] hover:bg-[#D1D1D6]'
                }`}
              >
                {hl.label}
              </button>
            );
          })}
        </div>

        {hasHealthData ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
                <XAxis dataKey="shortLabel" tick={{ fontSize: 10, fill: '#6E6E73' }} minTickGap={16} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#6E6E73' }} width={26} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                {HEALTH_LINES.filter((hl) => activeHealthLines.includes(hl.key)).map((hl) => (
                  <Line
                    key={hl.key}
                    type="monotone"
                    dataKey={hl.key}
                    name={hl.label}
                    stroke={hl.color}
                    strokeWidth={2}
                    dot={report.dailySeries.length <= 14}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D1D1D6] bg-[#F5EFE0] p-4 text-center text-xs text-[#6E6E73]">
            Completează <strong>Check-in Telemetrie & Stare</strong> (15 secunde) din <strong>Citadelă → Azi</strong> ca să vezi aici graficele de energie, stres, durere spate, genunchi și digestie!
          </div>
        )}
      </div>

      {/* 5. CHART 3: GROUPED WEEKLY / MONTHLY VOLUME BARS */}
      <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#1C1C1E]">
            Volum & Producție ({period === '7d' ? 'Zilnic' : period === '365d' ? 'Lunar' : 'Săptămânal'})
          </div>
          <span className="text-[10px] font-semibold text-[#6E6E73]">
            {activeVolMeta.label} ({activeVolMeta.unit})
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          {VOLUME_METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setVolumeMetric(m.key)}
              style={volumeMetric === m.key ? { backgroundColor: m.color, color: '#fff' } : undefined}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                volumeMetric === m.key ? 'shadow-xs' : 'bg-[#EBEBF0] text-[#6E6E73] hover:bg-[#D1D1D6]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.volumeBuckets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
              <XAxis dataKey="label" tick={{ fontSize: 9.5, fill: '#6E6E73' }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#6E6E73' }} width={36} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey={activeVolMeta.key}
                name={`${activeVolMeta.label} (${activeVolMeta.unit})`}
                fill={activeVolMeta.color}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. CHART 4: BODY RECOMPOSITION, MUSCLES & CLINICAL BIOMARKERS */}
      <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#1C1C1E]">Corp, Mușchi & Analize LDL</div>
          <div className="flex gap-1 rounded-lg bg-[#EBEBF0] p-0.5 text-[10px] font-bold">
            {(
              [
                { id: 'weight', label: 'Kg & Talie' },
                { id: 'muscles', label: 'Mușchi (cm)' },
                { id: 'labs', label: 'LDL & Puls' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBodyChartMode(m.id)}
                className={`rounded-md px-2 py-0.5 ${
                  bodyChartMode === m.id ? 'bg-[#1C1C1E] text-[#FFF4DC]' : 'text-[#6E6E73]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {report.bodySeries.length >= 2 ? (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.bodySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#6E6E73' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#6E6E73' }} width={34} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                {bodyChartMode === 'weight' && (
                  <Line type="monotone" dataKey="weightKg" name="Greutate (kg)" stroke="#248A3D" strokeWidth={2.4} dot={{ r: 3.5 }} connectNulls />
                )}
                {bodyChartMode === 'weight' && (
                  <Line type="monotone" dataKey="waistCm" name="Talie (cm)" stroke="#FF9500" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                )}
                {bodyChartMode === 'weight' && (
                  <Line type="monotone" dataKey="bodyFatPct" name="Grăsime (%)" stroke="#FA114F" strokeWidth={1.8} dot={{ r: 3 }} connectNulls />
                )}
                {bodyChartMode === 'muscles' && (
                  <Line type="monotone" dataKey="chestCm" name="Piept (cm)" stroke="#007AFF" strokeWidth={2.2} dot={{ r: 3.5 }} connectNulls />
                )}
                {bodyChartMode === 'muscles' && (
                  <Line type="monotone" dataKey="armCm" name="Braț (cm)" stroke="#FA114F" strokeWidth={2.2} dot={{ r: 3.5 }} connectNulls />
                )}
                {bodyChartMode === 'muscles' && (
                  <Line type="monotone" dataKey="thighCm" name="Coapsă (cm)" stroke="#248A3D" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                )}
                {bodyChartMode === 'labs' && (
                  <Line type="monotone" dataKey="ldlCholesterol" name="LDL (mg/dL)" stroke="#A63A2B" strokeWidth={2.4} dot={{ r: 4 }} connectNulls />
                )}
                {bodyChartMode === 'labs' && (
                  <Line type="monotone" dataKey="restingHr" name="Puls repaus (bpm)" stroke="#007AFF" strokeWidth={2} dot={{ r: 3.5 }} connectNulls />
                )}
                {bodyChartMode === 'labs' && (
                  <Line type="monotone" dataKey="glucoseMgDl" name="Glicemie" stroke="#FF9500" strokeWidth={1.8} dot={{ r: 3 }} connectNulls />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D1D1D6] bg-[#F5EFE0] p-4 text-center text-xs text-[#6E6E73]">
            Adaugă cel puțin 2 măsurători în tab-ul <strong>Corp</strong> (la 14 zile) ca să apară curbele de slăbire, masă musculară și scădere LDL.
          </div>
        )}
      </div>

      {/* 7. CHART 5: DAY-OF-WEEK RHYTHM & 24-HOUR CIRCADIAN ACTIVITY */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-[#1C1C1E]">
            <span>Ritm Luni → Duminică</span>
            {report.bestWeekday && (
              <span className="rounded-full bg-[#E5EFE4] px-2 py-0.5 text-[10px] text-[#2D5E3C]">
                Top: {report.bestWeekday}
              </span>
            )}
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.weekdayRhythm}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6E6E73' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 9.5, fill: '#6E6E73' }} width={26} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="avgHabitsPct" name="Obiceiuri (%)" fill="#007AFF" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-[#1C1C1E]">
            <span>Harta Orelor Active (24h)</span>
            {report.peakHour !== null && (
              <span className="rounded-full bg-[#F5E7C6] px-2 py-0.5 text-[10px] text-[#875B1E]">
                Vârf: {String(report.peakHour).padStart(2, '0')}:00
              </span>
            )}
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.hourlyActivity}>
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#6E6E73' }} interval={3} />
                <YAxis tick={{ fontSize: 9.5, fill: '#6E6E73' }} width={24} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="events" name="Acțiuni înregistrate" fill="#FF9500" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 8. 12-WEEK (84-DAY) GITHUB-STYLE CONSISTENCY HEATMAP */}
      <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#1C1C1E]">
          <span>Matricea de Consistență (Ultimele 12 Săptămâni)</span>
          <div className="flex items-center gap-1 text-[9px] font-semibold text-[#6E6E73]">
            <span>0</span>
            <span className="h-2.5 w-2.5 rounded-xs bg-[#EAE1CF]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#C8DFC4]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#7BB07E]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#248A3D]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[#D4A03E]" />
            <span>11</span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1">
          {report.heatmapDays.map((cell) => {
            const bg =
              cell.level === 0
                ? 'bg-[#EAE1CF]'
                : cell.level === 1
                  ? 'bg-[#C8DFC4]'
                  : cell.level === 2
                    ? 'bg-[#7BB07E]'
                    : cell.level === 3
                      ? 'bg-[#248A3D]'
                      : 'bg-[#D4A03E]';
            return (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.habitsDone}/11 obiceiuri${cell.planMode ? ` (Plan ${cell.planMode})` : ''}`}
                className={`aspect-square rounded-[3px] transition hover:scale-125 ${bg}`}
              />
            );
          })}
        </div>

        {/* Top Day Tags if recorded */}
        {report.topDayTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E5E5EA] pt-2.5">
            <span className="text-[10px] font-bold text-[#6E6E73]">Tag-uri frecvente:</span>
            {report.topDayTags.map((t) => (
              <span
                key={t.tag}
                className="rounded-full bg-[#F2F2F7] px-2 py-0.5 text-[10px] font-bold text-[#3A3A3C] tabular-nums"
              >
                #{t.tag} · {t.count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 9. FUTURE-PROOF RAW TELEMETRY LOG & CSV EXPORTS */}
      <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
            <Activity className="h-4 w-4 text-[#248A3D]" />
            <span>Flux Telemetrie Bază de Date ({(activeState.activityEvents || []).length} evenimente)</span>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-[#6E6E73]">
          Fiecare acțiune (obicei, apă, sală, lectură, Deep Work, upgrade, măsurătoare) se salvează automat cu timestamp, oră, zi și metadate în tabelul <code>activity_events</code> — gata pentru analize și update-uri viitoare!
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              triggerCsvDownload(
                `cronica-statistici-zilnice-${todayISO}.csv`,
                buildDailyStatsCsv(state)
              )
            }
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1C1C1E] px-3 py-2 text-xs font-bold text-[#FFFFFF] transition hover:bg-[#3A3A3C]"
          >
            <Download className="h-3.5 w-3.5 text-[#FF9500]" /> Export CSV Zilnic (Excel)
          </button>
          <button
            type="button"
            onClick={() =>
              triggerCsvDownload(
                `cronica-telemetrie-evenimente-${todayISO}.csv`,
                buildActivityEventsCsv(state.activityEvents || [])
              )
            }
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D1D1D6] bg-[#FFFFFF] px-3 py-2 text-xs font-bold text-[#1C1C1E] transition hover:bg-white"
          >
            <Download className="h-3.5 w-3.5 text-[#248A3D]" /> Export CSV Evenimente Raw
          </button>
        </div>

        {report.recentEvents.length > 0 && (
          <div className="max-h-40 space-y-1 overflow-y-auto pt-1">
            {report.recentEvents.slice(0, 10).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#FFFFFF] px-2.5 py-1.5 text-[10.5px]"
              >
                <div className="min-w-0 truncate font-semibold text-[#1C1C1E]">
                  <span className="mr-1.5 font-mono text-[9.5px] text-[#8E8E93]">
                    {ev.date.slice(5)} {String(ev.hourOfDay).padStart(2, '0')}h
                  </span>
                  {ev.label}
                </div>
                {ev.xpDelta > 0 && (
                  <span className="shrink-0 font-bold text-[#248A3D] tabular-nums">+{ev.xpDelta} XP</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
