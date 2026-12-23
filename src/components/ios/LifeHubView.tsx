import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Moon,
  Target,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { DAILY_HABITS, MODULAR_DAY_ARCHITECTURE } from '../../data/biblia2027';
import { addDaysISO, isDaySuccessful } from '../../engine/cityEngine';
import type { SecondaryModuleId } from '../../types/cronica';
import { ActiveDateBar } from '../ActiveDateBar';
import { CampaignsView } from '../CampaignsView';
import { GuildModule } from '../modules/GuildModule';
import { ClocktowerModule } from '../modules/ClocktowerModule';
import { LibraryModule } from '../modules/LibraryModule';
import type { LifeSubTabId } from './TodayDashboard';

interface LifeHubViewProps {
  initialSubTab?: LifeSubTabId;
  onOpenQuickTool: (tool: SecondaryModuleId) => void;
}

const SUB_TABS: {
  id: LifeSubTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { id: 'career', label: 'Focus', icon: Briefcase, accent: '#FF9500' },
  { id: 'sleep', label: 'Somn', icon: Moon, accent: '#5856D6' },
  { id: 'library', label: 'Lectură', icon: BookOpen, accent: '#00C7BE' },
  { id: 'campaigns', label: 'Campanii', icon: Target, accent: '#007AFF' },
];

export const LifeHubView: React.FC<LifeHubViewProps> = ({ initialSubTab, onOpenQuickTool }) => {
  const { state, todayISO, setActiveDate } = useCronica();
  const [subTab, setSubTab] = useState<LifeSubTabId>(initialSubTab || 'career');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  // 30-day challenge grid (preserved from Biblia 2027)
  const challengeDays = useMemo(() => {
    const start = state.profile.challengeStartDate;
    return Array.from({ length: 30 }, (_, idx) => {
      const date = addDaysISO(start, idx);
      const dLog = state.dailyLogs[date];
      const count = dLog ? DAILY_HABITS.filter((h) => dLog.habits[h.id]).length : 0;
      const success = isDaySuccessful(dLog);
      return {
        dayNum: idx + 1,
        date,
        count,
        success,
        planMode: dLog?.planMode,
        isToday: date === todayISO,
        isFuture: date > todayISO,
      };
    });
  }, [state.profile.challengeStartDate, state.dailyLogs, todayISO]);

  const challengePassed = challengeDays.filter((d) => d.success).length;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 pb-6">
      {/* Native iOS Segmented Control */}
      <div className="ios-segmented grid grid-cols-4 gap-1 rounded-2xl p-1">
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11.5px] font-bold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                active
                  ? 'bg-white text-[#1C1C1E] shadow-xs dark:bg-[#3A3A3C] dark:text-white'
                  : 'text-[#6E6E73] hover:text-[#1C1C1E] dark:text-[#98989D] dark:hover:text-white'
              }`}
            >
              <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Active Date Selector for daily logs */}
      {subTab !== 'campaigns' && (
        <div className="ios-card overflow-hidden rounded-2xl">
          <ActiveDateBar />
        </div>
      )}

      {/* Quick shortcut to Photo Packages & Portfolio inside Career */}
      {subTab === 'career' && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FF9500]/25 bg-[#FFF4E5] px-3.5 py-2.5 text-xs dark:bg-[#FF9F0A]/12">
          <div className="min-w-0">
            <div className="font-bold text-[#1C1C1E] dark:text-white">
              Studio Foto Iași · {state.photoPackages.length} pachete · {state.portfolioShots.length}/30 cadre
            </div>
            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              Editează pachetele de preț și încarcă portofoliul foto.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenQuickTool('photo_studio')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF9500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#E08500] active:scale-95"
          >
            <Camera className="h-3.5 w-3.5" /> Deschide
          </button>
        </div>
      )}

      {/* Active Pillar Content */}
      <div className="ios-module-scope">
        {subTab === 'career' && <GuildModule />}
        {subTab === 'sleep' && <ClocktowerModule />}
        {subTab === 'library' && <LibraryModule />}
        {subTab === 'campaigns' && (
          <div className="space-y-4">
            {/* 1. Custom & Active Campaigns */}
            <CampaignsView />

            {/* 2. 30-Day Challenge Calendar */}
            <section className="ios-card rounded-[24px] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1C1C1E] dark:text-white">
                    <Calendar className="h-4 w-4 text-[#007AFF]" /> Provocarea de 30 Zile
                  </h3>
                  <p className="text-[11px] text-[#8E8E93]">
                    Start: {state.profile.challengeStartDate} · {challengePassed}/30 zile validate
                  </p>
                </div>
                <span className="rounded-full bg-[#34C759]/15 px-2.5 py-1 text-xs font-bold text-[#248A3D] tabular-nums dark:text-[#30D158]">
                  {Math.round((challengePassed / 30) * 100)}%
                </span>
              </div>

              <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-10">
                {challengeDays.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    disabled={d.isFuture}
                    onClick={() => setActiveDate(d.date)}
                    title={`${d.date}: ${d.count}/11 obiceiuri`}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition tabular-nums disabled:opacity-40 ${
                      d.success
                        ? 'bg-[#34C759] text-white'
                        : d.isToday
                          ? 'bg-[#007AFF]/15 text-[#007AFF] ring-1.5 ring-[#007AFF]'
                          : 'bg-[#F2F2F7] text-[#3A3A3C] dark:bg-[#2C2C2E] dark:text-[#D1D1D6]'
                    }`}
                  >
                    <span>Z{d.dayNum}</span>
                    <span className="text-[9px] opacity-85">
                      {d.success ? <CheckCircle2 className="h-3 w-3" /> : `${d.count}/11`}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Modular Day Architecture (Biblia 2027) */}
            <section className="ios-card rounded-[24px] p-4">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1C1C1E] dark:text-white">
                <Clock className="h-4 w-4 text-[#5856D6]" /> Arhitectura Modulară a Zilei (Biblia 2027)
              </h3>
              <p className="mt-0.5 text-[11px] text-[#8E8E93]">
                Structura flexibilă a zilei între facultate, deep work, sală și somn.
              </p>
              <div className="mt-3 space-y-2">
                {MODULAR_DAY_ARCHITECTURE.map((block) => (
                  <div
                    key={block.id}
                    className="flex items-start gap-3 rounded-2xl bg-[#F8F8FA] p-3 dark:bg-[#2C2C2E]"
                  >
                    <span className="shrink-0 rounded-lg bg-[#007AFF]/12 px-2 py-1 text-[10.5px] font-bold text-[#007AFF] tabular-nums dark:text-[#64D2FF]">
                      {block.timeRange}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1C1C1E] dark:text-white">
                        {block.name}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                        {block.details}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
