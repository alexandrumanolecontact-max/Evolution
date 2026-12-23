import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BellRing,
  Calendar,
  Camera,
  ChevronRight,
  Compass,
  Droplets,
  Dumbbell,
  Flame,
  Moon,
  Scale,
  Settings,
  Sparkles,
  Star,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import type { ReminderRule, ReminderTargetView, SecondaryModuleId } from './types/cronica';
import { CronicaProvider, useCronica } from './context/CronicaContext';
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
import { formatCompactDateRo } from './components/ActiveDateBar';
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
}[] = [
  { id: 'today', label: 'Azi', pageTitle: 'Azi', icon: Calendar },
  { id: 'nutrition', label: 'Nutriție', pageTitle: 'Nutriție', icon: Utensils },
  { id: 'fitness', label: 'Sală', pageTitle: 'Sală', icon: Dumbbell },
  { id: 'life', label: 'Viață', pageTitle: 'Viață', icon: Compass },
  { id: 'progress', label: 'Progres', pageTitle: 'Progres', icon: BarChart3 },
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
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-[#1D1D1F] dark:bg-[#2C2C2E]">
          <Activity className="h-6 w-6 text-white" />
        </div>
        <div className="mt-3 font-display text-base font-semibold text-[#1D1D1F] dark:text-white">
          Cronica
        </div>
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
      {/* Adaptive Left Sidebar Rail (Tablet / Landscape / Desktop) */}
      <aside className="ios-glass-bar ios-scroll safe-left hidden shrink-0 flex-col justify-between overflow-y-auto border-r sm:flex sm:w-[216px] landscape:flex landscape:w-[72px] lg:landscape:w-[216px]">
        <div className="space-y-2 p-2 sm:space-y-4 sm:p-3 landscape:space-y-1.5 landscape:p-1.5 lg:landscape:space-y-4 lg:landscape:p-3">
          <div className="flex items-center justify-center gap-2.5 px-1 pt-0.5 sm:justify-start sm:px-2 sm:pt-1 landscape:justify-center lg:landscape:justify-start">
            <img src="/favicon.svg" alt="Cronica" className="h-8 w-8 shrink-0 rounded-xl" />
            <div className="min-w-0 sm:block landscape:hidden lg:landscape:block">
              <div className="truncate font-display text-base font-bold text-[#1D1D1F] dark:text-white">
                Cronica
              </div>
              <div className="truncate text-[11px] text-[#86868B]">
                {state.profile.displayName || 'Alex'}
              </div>
            </div>
          </div>

          <nav aria-label="Navigare principală" className="space-y-0.5 sm:space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleOpenTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-medium transition sm:justify-start sm:px-3 sm:py-2.5 landscape:justify-center landscape:py-1.5 lg:landscape:justify-start lg:landscape:py-2.5 ${
                    active
                      ? 'bg-[#007AFF]/12 font-semibold text-[#007AFF] dark:bg-[#0A84FF]/20 dark:text-[#409CFF]'
                      : 'text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`}
                  title={tab.label}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 sm:h-5 sm:w-5" />
                  <span className="truncate sm:inline landscape:hidden lg:landscape:inline">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center justify-around gap-1 border-t border-black/[0.06] p-2 sm:p-3 landscape:flex-col lg:landscape:flex-row dark:border-white/10">
          <button
            type="button"
            onClick={toggleLightDark}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6E6E73] transition hover:bg-black/[0.05] dark:text-[#98989D] dark:hover:bg-white/10"
            title={isDark ? 'Mod luminos' : 'Mod întunecat'}
            aria-label="Schimbă tema Light/Dark"
          >
            {isDark ? <Sun className="h-4 w-4 text-[#FFD60A]" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setRemindersOpen(true)}
            className="relative flex h-8 w-8 items-center justify-center rounded-xl text-[#6E6E73] transition hover:bg-black/[0.05] dark:text-[#98989D] dark:hover:bg-white/10"
            title="Remindere"
            aria-label="Remindere"
          >
            {reminderEval.dueItems.length > 0 ? (
              <BellRing className="h-4 w-4 text-[#FF9500]" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {reminderEval.dueItems.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF3B30]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6E6E73] transition hover:bg-black/[0.05] dark:text-[#98989D] dark:hover:bg-white/10"
            title="Setări"
            aria-label="Setări"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Quiet, Spacious iOS Header (ZERO pill clutter!) */}
        <header className="ios-glass-bar safe-top safe-right z-30 shrink-0 border-b px-4 pb-3 pt-2.5 sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#86868B]">{headerSubtitle}</div>
              <h1 className="truncate font-display text-[26px] font-bold leading-tight tracking-tight text-[#1D1D1F] dark:text-white">
                {activeTabMeta.pageTitle}
              </h1>
            </div>

            {/* Only 2 quiet utility icons on Portrait Mobile */}
            <div className="flex shrink-0 items-center gap-1.5 pb-0.5 sm:hidden landscape:hidden">
              <button
                type="button"
                onClick={() => setRemindersOpen(true)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.045] text-[#3A3A3C] transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.08] dark:text-[#F5F5F7]"
                aria-label="Remindere"
              >
                {reminderEval.dueItems.length > 0 ? (
                  <BellRing className="h-[18px] w-[18px] text-[#FF9500]" />
                ) : (
                  <Bell className="h-[18px] w-[18px]" />
                )}
                {reminderEval.dueItems.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF3B30]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.045] text-[#3A3A3C] transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.08] dark:text-[#F5F5F7]"
                aria-label="Setări"
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content Canvas */}
        <main
          ref={scrollRef}
          className="ios-scroll safe-right flex-1 overflow-y-auto px-4 pb-28 pt-5 sm:px-6 sm:pb-10 landscape:pb-6"
        >
          {activeTab === 'today' && <TodayDashboard onOpenTab={handleOpenTab} />}

          {activeTab === 'nutrition' && (
            <div className="ios-module-scope mx-auto w-full max-w-2xl pb-8">
              <ApothecaryModule onOpenHydrationHeatmap={() => setQuickTool('watermill')} />
            </div>
          )}

          {activeTab === 'fitness' && (
            <div className="ios-module-scope mx-auto w-full max-w-2xl pb-8">
              <BarracksModule
                onOpenPrTool={() => setQuickTool('blacksmith')}
                onOpenTennisTool={() => setQuickTool('tennis_court')}
              />
            </div>
          )}

          {activeTab === 'life' && (
            <LifeHubView
              initialSubTab={lifeSubTab}
              onOpenQuickTool={(tool) => setQuickTool(tool)}
            />
          )}

          {activeTab === 'progress' && (
            <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
              {/* Calm Personal Overview Card (Level, Streak, Weight) */}
              <section className="ios-card rounded-[26px] p-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setLevelModalOpen(true)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#007AFF] text-sm font-bold text-white tabular-nums">
                      Lv {playerLevel.level}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#1D1D1F] dark:text-white">
                          {playerLevel.rankTitle}
                        </span>
                        <span className="text-xs text-[#86868B] tabular-nums">
                          · {playerLevel.progressPercent}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#007AFF]"
                          style={{ width: `${Math.max(4, playerLevel.progressPercent)}%` }}
                        />
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" />
                  </button>
                </div>

                <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-black/[0.06] pt-3 text-center text-xs tabular-nums dark:border-white/10">
                  <div>
                    <div className="inline-flex items-center gap-1 font-bold text-[#1D1D1F] dark:text-white">
                      <Flame className="h-3.5 w-3.5 text-[#FF9500]" /> {city.currentStreak}z
                    </div>
                    <div className="text-[10.5px] text-[#86868B]">Streak activ</div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1 font-bold text-[#1D1D1F] dark:text-white">
                      <Scale className="h-3.5 w-3.5 text-[#34C759]" /> {city.stats.latestWeightKg} kg
                    </div>
                    <div className="text-[10.5px] text-[#86868B]">Țintă {state.profile.targetWeightKg} kg</div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1 font-bold text-[#1D1D1F] dark:text-white">
                      <Star className="h-3.5 w-3.5 text-[#007AFF]" /> {playerLevel.totalXp.toLocaleString('ro-RO')}
                    </div>
                    <div className="text-[10.5px] text-[#86868B]">XP total</div>
                  </div>
                </div>
              </section>

              {/* Subtle 1-row quick utilities */}
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setQuickTool('blacksmith')}
                  className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-white"
                >
                  <Award className="h-3.5 w-3.5 text-[#FA114F]" /> Recorduri (PR)
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTool('watermill')}
                  className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-white"
                >
                  <Droplets className="h-3.5 w-3.5 text-[#32ADE6]" /> Apă 28 zile
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTool('photo_studio')}
                  className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-white"
                >
                  <Camera className="h-3.5 w-3.5 text-[#FF9500]" /> Studio Foto
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTool('tennis_court')}
                  className="ios-card inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-white"
                >
                  <Activity className="h-3.5 w-3.5 text-[#34C759]" /> Tenis
                </button>
              </div>

              <div className="ios-module-scope">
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
            </div>
          )}
        </main>

        {/* Clean Frosted Glass iOS Bottom Tab Bar (Portrait Mobile) */}
        <nav
          aria-label="Bara de navigare"
          className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3.5 pb-2.5 sm:hidden landscape:hidden"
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
                  className={`flex flex-1 flex-col items-center justify-center rounded-[20px] py-1.5 transition active:scale-95 ${
                    active
                      ? 'bg-[#007AFF]/11 text-[#007AFF] dark:bg-[#0A84FF]/22 dark:text-[#409CFF]'
                      : 'text-[#86868B]'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" />
                  <span className="mt-0.5 text-[10px] font-medium tracking-tight">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <ToastOverlay toasts={toasts} />

      {levelUpBanner && (
        <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex justify-center">
          <div
            role="status"
            onClick={() => {
              dismissLevelUpBanner();
              setLevelModalOpen(true);
            }}
            className="animate-ios-pop pointer-events-auto flex cursor-pointer items-center gap-3 rounded-[22px] border border-white/15 bg-[#1C1C1E]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-xl"
          >
            <Sparkles className="h-5 w-5 shrink-0 text-[#64D2FF]" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64D2FF]">
                Nivel Nou
              </div>
              <div className="text-sm font-bold">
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
              className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <QuickToolSheet moduleId={quickTool} onClose={() => setQuickTool(null)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <PlayerLevelModal
        open={levelModalOpen}
        playerLevel={playerLevel}
        onClose={() => setLevelModalOpen(false)}
      />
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
      <CronicaWorkspace />
    </CronicaProvider>
  );
}

function CronicaWorkspace() {
  return <IosWorkspace />;
}
