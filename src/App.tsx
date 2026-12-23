import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BellRing,
  Compass,
  Dumbbell,
  Flame,
  History,
  Moon,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import type { ReminderRule, ReminderTargetView, SecondaryModuleId } from './types/cronica';
import { CronicaProvider, useCronica } from './context/CronicaContext';
import { DAILY_HABITS } from './data/biblia2027';
import {
  dismissReminderToday,
  dispatchSystemNotification,
  evaluateTodayReminders,
  markReminderFiredToday,
  resolveReminderSettings,
  snoozeReminder,
  wasReminderFiredToday,
} from './engine/reminderEngine';
import { playGentleChime } from './lib/chime';
import { useIosTheme } from './lib/theme';
import { formatCompactDateRo, ActiveDateBar } from './components/ActiveDateBar';
import { ApothecaryModule } from './components/modules/ApothecaryModule';
import { BarracksModule } from './components/modules/BarracksModule';
import { ChronicleModule, type ChronicleTabId } from './components/modules/ChronicleModule';
import { SettingsModal } from './components/SettingsModal';
import { RemindersModal } from './components/RemindersModal';
import { ReminderBanner } from './components/ReminderBanner';
import { PlayerLevelModal } from './components/PlayerLevelModal';
import { TodayDashboard, type AppTabId, type LifeSubTabId } from './components/ios/TodayDashboard';
import { LifeHubView } from './components/ios/LifeHubView';
import { QuickToolSheet } from './components/ios/QuickToolSheet';
import { ToastOverlay } from './components/ios/ToastOverlay';

const TABS: {
  id: AppTabId;
  label: string;
  pageTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  activeColor: string;
}[] = [
  { id: 'today', label: 'Azi', pageTitle: 'Azi', icon: Activity, activeColor: '#007AFF' },
  { id: 'nutrition', label: 'Nutriție', pageTitle: 'Nutriție', icon: Utensils, activeColor: '#34C759' },
  { id: 'fitness', label: 'Sală', pageTitle: 'Sală', icon: Dumbbell, activeColor: '#FA114F' },
  { id: 'life', label: 'Viață', pageTitle: 'Viață', icon: Compass, activeColor: '#FF9500' },
  { id: 'progress', label: 'Progres', pageTitle: 'Progres', icon: BarChart3, activeColor: '#5856D6' },
];

function getGreetingRo(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bună dimineața';
  if (h < 18) return 'Bună ziua';
  return 'Bună seara';
}

const IosWorkspace: React.FC = () => {
  const {
    state,
    city,
    playerLevel,
    levelUpBanner,
    dismissLevelUpBanner,
    loaded,
    todayISO,
    todayLog,
    activeDate,
    isEditingPastDate,
    resetToToday,
    toasts,
    updateProfile,
  } = useCronica();

  const { isDark, toggleLightDark } = useIosTheme();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<AppTabId>('today');
  const [lifeSubTab, setLifeSubTab] = useState<LifeSubTabId>('career');
  const [progressInitialTab, setProgressInitialTab] = useState<ChronicleTabId | undefined>(undefined);
  const [quickTool, setQuickTool] = useState<SecondaryModuleId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [reminderTick, setReminderTick] = useState(0);
  const [activeBanner, setActiveBanner] = useState<{ rule: ReminderRule; body: string } | null>(null);

  const todayHabitsDone = DAILY_HABITS.filter((h) => todayLog.habits[h.id]).length;

  const handleOpenTab = useCallback((tab: AppTabId, subTab?: string) => {
    setActiveTab(tab);
    if (tab === 'life' && subTab) {
      setLifeSubTab(subTab as LifeSubTabId);
    }
    if (tab === 'progress' && subTab) {
      setProgressInitialTab(subTab as ChronicleTabId);
    }
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateReminderTarget = useCallback(
    (target: ReminderTargetView) => {
      setActiveBanner(null);
      setRemindersOpen(false);
      switch (target) {
        case 'citadel':
          handleOpenTab('today');
          break;
        case 'apothecary':
          handleOpenTab('nutrition');
          break;
        case 'barracks':
          handleOpenTab('fitness');
          break;
        case 'guild':
          handleOpenTab('life', 'career');
          break;
        case 'clocktower':
          handleOpenTab('life', 'sleep');
          break;
        case 'library':
          handleOpenTab('life', 'library');
          break;
        case 'taverna':
          handleOpenTab('progress', 'taverna');
          break;
        case 'stats':
        case 'chronicle':
          handleOpenTab('progress', 'stats');
          break;
      }
    },
    [handleOpenTab]
  );

  // Smart Continuity Reminders Scheduler
  const reminderSettings = useMemo(
    () => resolveReminderSettings(state.profile.reminderSettings),
    [state.profile.reminderSettings]
  );

  const reminderEval = useMemo(
    () => evaluateTodayReminders(reminderSettings, todayLog, city, state, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reminderSettings, todayLog, city, state, reminderTick]
  );

  useEffect(() => {
    const id = window.setInterval(() => setReminderTick((t) => t + 1), 20_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!loaded || !reminderSettings.masterEnabled || reminderEval.inQuietHours) return;
    for (const item of reminderEval.dueItems) {
      const withinLiveWindow = item.minutesUntil <= 0 && item.minutesUntil >= -60;
      if (!withinLiveWindow) continue;
      if (wasReminderFiredToday(item.rule.id, reminderEval.todayISO)) continue;

      markReminderFiredToday(item.rule.id, reminderEval.todayISO);
      if (reminderSettings.soundEnabled) playGentleChime('step');
      if (reminderSettings.inAppBannerEnabled) {
        setActiveBanner({ rule: item.rule, body: item.dynamicBody });
      }
      if (reminderSettings.browserNotificationsEnabled) {
        dispatchSystemNotification({
          title: `Cronica — ${item.rule.title}`,
          body: item.dynamicBody,
          tag: `cronica-ios-${item.rule.id}-${reminderEval.todayISO}`,
          targetView: item.rule.targetView,
        });
      }
      break;
    }
  }, [loaded, reminderSettings, reminderEval]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'CRONICA_NOTIFICATION_CLICK' && event.data?.targetView) {
        navigateReminderTarget(event.data.targetView as ReminderTargetView);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [navigateReminderTarget]);

  if (!loaded) {
    return (
      <div className="ios-canvas flex h-dvh w-screen flex-col items-center justify-center">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-[18px] bg-[#1C1C1E] shadow-lg dark:bg-[#2C2C2E]">
          <Activity className="h-7 w-7 text-[#30D158]" />
        </div>
        <div className="mt-3 font-display text-lg font-bold tracking-tight text-[#1C1C1E] dark:text-white">
          Cronica
        </div>
        <div className="mt-1 text-xs text-[#8E8E93]">Se încarcă datele tale...</div>
      </div>
    );
  }

  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const headerSubtitle =
    activeTab === 'today'
      ? `${getGreetingRo()}, ${state.profile.displayName || 'Alex'}`
      : formatCompactDateRo(activeDate, todayISO);

  return (
    <div className="ios-canvas flex h-dvh w-screen overflow-hidden">
      {/* iPadOS / Landscape / Desktop Frosted Left Sidebar Navigation */}
      <aside className="ios-glass-bar ios-scroll safe-left hidden shrink-0 flex-col justify-between overflow-y-auto border-r sm:flex sm:w-[228px] landscape:flex landscape:w-[76px] lg:landscape:w-[228px]">
        <div className="space-y-2 p-2 sm:space-y-4 sm:p-3 landscape:space-y-1.5 landscape:p-1.5 lg:landscape:space-y-4 lg:landscape:p-3">
          {/* App Brand Header */}
          <div className="flex items-center justify-center gap-2.5 px-1 pt-0.5 sm:justify-start sm:px-1.5 sm:pt-1 landscape:justify-center lg:landscape:justify-start">
            <img src="/favicon.svg" alt="Cronica" className="h-8 w-8 shrink-0 rounded-xl shadow-xs sm:h-9 sm:w-9" />
            <div className="min-w-0 sm:block landscape:hidden lg:landscape:block">
              <div className="truncate font-display text-base font-extrabold text-[#1C1C1E] dark:text-white">
                Cronica
              </div>
              <div className="truncate text-[11px] font-medium text-[#8E8E93]">
                {state.profile.displayName || 'Alex'} · {city.currentStreak}z streak
              </div>
            </div>
          </div>

          {/* 5 Primary Navigation Links */}
          <nav aria-label="Navigare principală" className="space-y-0.5 sm:space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleOpenTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold transition sm:justify-start sm:px-3 sm:py-2.5 landscape:justify-center landscape:py-1.5 lg:landscape:justify-start lg:landscape:py-2.5 ${
                    active
                      ? 'bg-[#007AFF] text-white shadow-sm'
                      : 'text-[#3A3A3C] hover:bg-black/[0.05] dark:text-[#D1D1D6] dark:hover:bg-white/[0.08]'
                  }`}
                  title={tab.label}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 sm:h-5 sm:w-5" />
                  <span className="truncate sm:inline landscape:hidden lg:landscape:inline">
                    {tab.label}
                  </span>
                  {tab.id === 'today' && !active && (
                    <span className="ml-auto hidden rounded-full bg-[#007AFF]/12 px-2 py-0.5 text-[10px] font-bold text-[#007AFF] tabular-nums sm:inline landscape:hidden lg:landscape:inline dark:text-[#64D2FF]">
                      {todayHabitsDone}/11
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Level & Quick Controls */}
        <div className="space-y-1.5 border-t border-black/[0.08] p-2 sm:space-y-2 sm:p-3 landscape:p-1.5 lg:landscape:p-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => setLevelModalOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-2xl bg-black/[0.04] p-1.5 text-left transition hover:bg-black/[0.08] sm:justify-start sm:p-2.5 landscape:justify-center lg:landscape:justify-start lg:landscape:p-2.5 dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
            title={`Nivel ${playerLevel.level} · ${playerLevel.rankTitle}`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#007AFF] text-[11px] font-extrabold text-white tabular-nums sm:h-8 sm:w-8 sm:text-xs">
              {playerLevel.level}
            </span>
            <div className="min-w-0 flex-1 sm:block landscape:hidden lg:landscape:block">
              <div className="flex items-center justify-between text-xs font-bold text-[#1C1C1E] dark:text-white">
                <span className="truncate">{playerLevel.rankTitle}</span>
                <span className="text-[10px] text-[#8E8E93] tabular-nums">
                  {playerLevel.progressPercent}%
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                <div
                  className="h-full rounded-full bg-[#007AFF]"
                  style={{ width: `${playerLevel.progressPercent}%` }}
                />
              </div>
            </div>
          </button>

          <div className="flex items-center justify-around gap-1 landscape:flex-col lg:landscape:flex-row">
            <button
              type="button"
              onClick={toggleLightDark}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-[#3A3A3C] transition hover:bg-black/[0.08] sm:h-9 sm:w-9 dark:bg-white/[0.06] dark:text-[#D1D1D6]"
              title={isDark ? 'Comută pe Light Mode' : 'Comută pe Dark Mode'}
              aria-label="Schimbă tema Light/Dark"
            >
              {isDark ? <Sun className="h-4 w-4 text-[#FFD60A]" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRemindersOpen(true)}
              className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-[#3A3A3C] transition hover:bg-black/[0.08] sm:h-9 sm:w-9 dark:bg-white/[0.06] dark:text-[#D1D1D6]"
              title="Remindere & Notificări"
              aria-label="Remindere"
            >
              {reminderEval.dueItems.length > 0 ? (
                <BellRing className="h-4 w-4 text-[#FF9500]" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
              {reminderEval.dueItems.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[9.5px] font-bold text-white tabular-nums">
                  {reminderEval.dueItems.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-[#3A3A3C] transition hover:bg-black/[0.08] sm:h-9 sm:w-9 dark:bg-white/[0.06] dark:text-[#D1D1D6]"
              title="Setări & Backup"
              aria-label="Setări"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Vertical Viewport */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Sticky iOS Frosted Top Navigation Header */}
        <header className="ios-glass-bar safe-top safe-right z-30 shrink-0 border-b px-4 pb-2.5 pt-2 sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
                {headerSubtitle}
              </div>
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-[22px] font-extrabold leading-tight tracking-tight text-[#1C1C1E] sm:text-2xl dark:text-white">
                  {activeTabMeta.pageTitle}
                </h1>
                {isEditingPastDate && (
                  <button
                    type="button"
                    onClick={resetToToday}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF9500]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C86D00] transition hover:bg-[#FF9500]/25 dark:text-[#FFB340]"
                    title="Revino la ziua reală de azi"
                  >
                    <History className="h-3 w-3" />
                    <RotateCcw className="h-2.5 w-2.5" /> Azi
                  </button>
                )}
              </div>
            </div>

            {/* Right Mobile/Header Controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              {/* Compact Streak & Level Pill on Portrait Mobile */}
              <button
                type="button"
                onClick={() => setLevelModalOpen(true)}
                className="flex items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1.5 text-xs font-bold text-[#1C1C1E] transition active:scale-95 sm:hidden landscape:hidden dark:bg-white/[0.09] dark:text-white"
                aria-label={`Nivel ${playerLevel.level}`}
              >
                <Flame className="h-3.5 w-3.5 text-[#FF9500]" />
                <span className="tabular-nums">{city.currentStreak}z</span>
                <span className="h-3 w-px bg-black/15 dark:bg-white/20" />
                <Star className="h-3 w-3 fill-[#007AFF] text-[#007AFF]" />
                <span className="tabular-nums">Lv {playerLevel.level}</span>
              </button>

              <button
                type="button"
                onClick={toggleLightDark}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#3A3A3C] transition hover:bg-black/[0.09] active:scale-95 sm:hidden landscape:hidden dark:bg-white/[0.09] dark:text-[#F5F5F7]"
                aria-label="Comută Light/Dark Mode"
              >
                {isDark ? <Sun className="h-4 w-4 text-[#FFD60A]" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setRemindersOpen(true)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#3A3A3C] transition hover:bg-black/[0.09] active:scale-95 sm:hidden landscape:hidden dark:bg-white/[0.09] dark:text-[#F5F5F7]"
                aria-label="Remindere"
              >
                {reminderEval.dueItems.length > 0 ? (
                  <BellRing className="h-4 w-4 text-[#FF9500]" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                {reminderEval.dueItems.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[9.5px] font-bold text-white tabular-nums">
                    {reminderEval.dueItems.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#3A3A3C] transition hover:bg-black/[0.09] active:scale-95 sm:hidden landscape:hidden dark:bg-white/[0.09] dark:text-[#F5F5F7]"
                aria-label="Setări"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content Canvas */}
        <main
          ref={scrollRef}
          className="ios-scroll safe-right flex-1 overflow-y-auto px-3.5 pb-28 pt-4 sm:px-6 sm:pb-8 landscape:pb-6"
        >
          {activeTab === 'today' && (
            <TodayDashboard
              onOpenTab={handleOpenTab}
              onOpenLevelModal={() => setLevelModalOpen(true)}
              onOpenQuickTool={(tool) => setQuickTool(tool)}
            />
          )}

          {activeTab === 'nutrition' && (
            <div className="ios-module-scope mx-auto w-full max-w-4xl space-y-3.5 pb-6">
              <div className="ios-card overflow-hidden rounded-2xl">
                <ActiveDateBar />
              </div>
              <ApothecaryModule />
            </div>
          )}

          {activeTab === 'fitness' && (
            <div className="ios-module-scope mx-auto w-full max-w-4xl space-y-3.5 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickTool('blacksmith')}
                    className="ios-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#FA114F] transition hover:opacity-85 active:scale-95"
                  >
                    Recorduri (PR-uri)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTool('tennis_court')}
                    className="ios-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#248A3D] transition hover:opacity-85 active:scale-95 dark:text-[#30D158]"
                  >
                    Jurnal Tenis
                  </button>
                </div>
              </div>
              <BarracksModule />
            </div>
          )}

          {activeTab === 'life' && (
            <LifeHubView
              initialSubTab={lifeSubTab}
              onOpenQuickTool={(tool) => setQuickTool(tool)}
            />
          )}

          {activeTab === 'progress' && (
            <div className="ios-module-scope mx-auto w-full max-w-4xl pb-6">
              <ChronicleModule
                initialTab={progressInitialTab}
                onNavigateBuilding={(b) => {
                  if (b === 'citadel') handleOpenTab('today');
                  else if (b === 'apothecary') handleOpenTab('nutrition');
                  else if (b === 'barracks') handleOpenTab('fitness');
                  else if (b === 'guild') handleOpenTab('life', 'career');
                  else if (b === 'clocktower') handleOpenTab('life', 'sleep');
                  else if (b === 'library') handleOpenTab('life', 'library');
                  else handleOpenTab('progress', 'stats');
                }}
              />
            </div>
          )}
        </main>

        {/* Floating Native iOS 5-Tab Bottom Bar (Portrait Mobile Only) */}
        <nav
          aria-label="Bara de navigare"
          className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-2.5 sm:hidden landscape:hidden"
        >
          <div className="ios-tab-pill pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-[26px] p-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleOpenTab(tab.id)}
                  className={`relative flex flex-1 flex-col items-center justify-center rounded-[20px] py-1.5 transition active:scale-95 ${
                    active
                      ? 'bg-[#007AFF]/12 text-[#007AFF] dark:bg-[#0A84FF]/22 dark:text-[#409CFF]'
                      : 'text-[#8E8E93]'
                  }`}
                >
                  <Icon className="h-[20px] w-[20px]" />
                  <span className="mt-0.5 text-[10px] font-semibold tracking-tight">{tab.label}</span>
                  {tab.id === 'today' && !active && (
                    <span className="absolute right-2 top-0.5 rounded-full bg-[#007AFF] px-1 text-[8.5px] font-bold leading-tight text-white tabular-nums">
                      {todayHabitsDone}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Subtle Floating Apple-style Action Toast */}
      <ToastOverlay toasts={toasts} />

      {/* Level-Up Celebration Banner */}
      {levelUpBanner && (
        <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex justify-center">
          <div
            role="status"
            onClick={() => {
              dismissLevelUpBanner();
              setLevelModalOpen(true);
            }}
            className="animate-ios-pop pointer-events-auto flex cursor-pointer items-center gap-3 rounded-[22px] border border-white/20 bg-[#1C1C1E]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-xl"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64D2FF]">
                Nivel Nou Atins!
              </div>
              <div className="font-display text-sm font-bold">
                Nivelul {levelUpBanner.level} · {levelUpBanner.rankTitle}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissLevelUpBanner();
              }}
              aria-label="Închide notificarea"
              className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Quick Tools Sheet (PRs, Hydration Heatmap, Photo Studio, Tennis Journal) */}
      <QuickToolSheet moduleId={quickTool} onClose={() => setQuickTool(null)} />

      {/* Settings & Backup Modal */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Personal Level (Lv 1 → 100) Modal */}
      <PlayerLevelModal
        open={levelModalOpen}
        playerLevel={playerLevel}
        onClose={() => setLevelModalOpen(false)}
      />

      {/* Smart Continuity Reminders Modal */}
      <RemindersModal
        open={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        settings={reminderSettings}
        evaluation={reminderEval}
        onUpdateSettings={(next) => {
          updateProfile({ reminderSettings: next });
          setReminderTick((t) => t + 1);
        }}
        onRefreshEvaluation={() => setReminderTick((t) => t + 1)}
        onNavigateTarget={navigateReminderTarget}
        onTriggerTestBanner={(rule) => setActiveBanner({ rule, body: rule.body })}
      />

      {/* In-App Floating Reminder Banner */}
      {!remindersOpen && !settingsOpen && (
        <ReminderBanner
          rule={activeBanner?.rule || null}
          body={activeBanner?.body || ''}
          onAction={(target) => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              dismissReminderToday(activeBanner.rule.id, todayISO);
              setReminderTick((t) => t + 1);
            }
            navigateReminderTarget(target);
          }}
          onSnooze={() => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              snoozeReminder(activeBanner.rule.id, 30);
              setReminderTick((t) => t + 1);
            }
            setActiveBanner(null);
          }}
          onDismiss={() => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              dismissReminderToday(activeBanner.rule.id, todayISO);
              setReminderTick((t) => t + 1);
            }
            setActiveBanner(null);
          }}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <CronicaProvider>
      <IosWorkspace />
    </CronicaProvider>
  );
}
