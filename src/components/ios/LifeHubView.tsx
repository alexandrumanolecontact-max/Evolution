import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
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
  { id: 'career', label: 'Focus', icon: Briefcase, accent: '#C78A42' },
  { id: 'sleep', label: 'Somn', icon: Moon, accent: '#6F6AA6' },
  { id: 'library', label: 'Lectură', icon: BookOpen, accent: '#4A968C' },
  { id: 'campaigns', label: 'Campanii', icon: Target, accent: '#3B7A69' },
];

export const LifeHubView: React.FC<LifeHubViewProps> = ({ initialSubTab }) => {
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
      const isVacation = Boolean(dLog?.vacationMode);
      return {
        dayNum: idx + 1,
        date,
        count,
        success,
        isVacation,
        planMode: dLog?.planMode,
        isToday: date === todayISO,
        isFuture: date > todayISO,
      };
    });
  }, [state.profile.challengeStartDate, state.dailyLogs, todayISO]);

  const challengePassed = challengeDays.filter((d) => d.success).length;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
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
              className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11.5px] font-semibold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                active
                  ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                  : 'text-[#606B66] hover:text-[#1E2623] dark:text-[#9BA6A0] dark:hover:text-white'
              }`}
            >
              <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Date Strip */}
      {subTab !== 'campaigns' && <ActiveDateBar compact />}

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
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1E2623] dark:text-white">
                    <Calendar className="h-4 w-4 text-[#3B7A69]" /> Provocarea de 30 Zile
                  </h3>
                  <p className="text-[11px] text-[#848F8A]">
                    Start: {state.profile.challengeStartDate} · {challengePassed}/30 zile validate
                  </p>
                </div>
                <span className="rounded-full bg-[#4E9671]/15 px-2.5 py-1 text-xs font-bold text-[#2D6A4E] tabular-nums dark:text-[#72C198]">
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
                    title={`${d.date}: ${d.isVacation ? 'Mod concediu (protejat)' : `${d.count}/11 obiceiuri`}`}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition tabular-nums disabled:opacity-40 ${
                      d.isVacation
                        ? 'bg-[#4C8FA6]/20 text-[#2F6275] dark:bg-[#4C8FA6]/30 dark:text-[#74B9CF]'
                        : d.success
                          ? 'bg-[#4E9671] text-white'
                          : d.isToday
                            ? 'bg-[#3B7A69]/15 text-[#3B7A69] ring-1.5 ring-[#3B7A69]'
                            : 'bg-[#EFECE4] text-[#3B4540] dark:bg-[#242C28] dark:text-[#CFD7D2]'
                    }`}
                  >
                    <span>Z{d.dayNum}</span>
                    <span className="text-[9px] opacity-85">
                      {d.isVacation ? 'Pauză' : d.success ? <CheckCircle2 className="h-3 w-3" /> : `${d.count}/11`}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Modular Day Architecture (Biblia 2027) */}
            <section className="ios-card rounded-[24px] p-4">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1E2623] dark:text-white">
                <Clock className="h-4 w-4 text-[#6F6AA6]" /> Arhitectura Modulară a Zilei (Biblia 2027)
              </h3>
              <p className="mt-0.5 text-[11px] text-[#848F8A]">
                Structura flexibilă a zilei între facultate, deep work, sală și somn.
              </p>
              <div className="mt-3 space-y-2">
                {MODULAR_DAY_ARCHITECTURE.map((block) => (
                  <div
                    key={block.id}
                    className="flex items-start gap-3 rounded-2xl bg-[#F6F4EE] p-3 dark:bg-[#242C28]"
                  >
                    <span className="shrink-0 rounded-lg bg-[#3B7A69]/12 px-2 py-1 text-[10.5px] font-bold text-[#3B7A69] tabular-nums dark:text-[#74B9CF]">
                      {block.timeRange}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1E2623] dark:text-white">
                        {block.name}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#606B66] dark:text-[#9BA6A0]">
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
