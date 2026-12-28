import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BellRing,
  ChevronRight,
  Download,
  Droplets,
  Flame,
  Moon,
  Mountain,
  Scale,
  Sparkles,
  Star,
  Sun,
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
import { useMonthlyWeatherTheme } from './lib/monthlyThemes';
import { usePwaInstall } from './lib/usePwaInstall';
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
import { MonthlyWeatherBackdrop } from './components/ios/MonthlyWeatherBackdrop';
import { MonthlyThemeModal } from './components/ios/MonthlyThemeModal';
import { PwaInstallSheet } from './components/ios/PwaInstallSheet';
import {
  CronicaLogoMark,
  NavFitnessIcon,
  NavLifeIcon,
  NavNutritionIcon,
  NavProgressIcon,
  NavSettingsIcon,
  NavTodayIcon,
  TennisBallIcon,
  type CustomIconProps,
} from './components/ios/CronicaIcons';

const TABS: {
  id: AppTabId;
  label: string;
  pageTitle: string;
  icon: React.ComponentType<CustomIconProps>;
  activePillClass: string;
  activeSidebarClass: string;
  dotClass: string;
  iconAccent: string;
}[] = [
  {
    id: 'today',
    label: 'Azi',
    pageTitle: 'Azi',
    icon: NavTodayIcon,
    activePillClass:
      'bg-[#2E856E]/15 text-[#1D6B57] dark:bg-[#52D1AA]/22 dark:text-[#86ECD0] dark:ring-1 dark:ring-[#52D1AA]/30',
    activeSidebarClass:
      'bg-[#2E856E]/14 font-semibold text-[#1D6B57] shadow-2xs dark:bg-gradient-to-r dark:from-[#52D1AA]/24 dark:to-[#59CCF0]/14 dark:text-[#86ECD0] dark:ring-1 dark:ring-[#52D1AA]/28',
    dotClass: 'bg-[#2E856E] dark:bg-[#52D1AA]',
    iconAccent: 'text-[#2E856E] dark:text-[#52D1AA]',
  },
  {
    id: 'nutrition',
    label: 'Nutriție',
    pageTitle: 'Nutriție',
    icon: NavNutritionIcon,
    activePillClass:
      'bg-[#38A169]/15 text-[#227549] dark:bg-[#5EE09A]/22 dark:text-[#8CEEB8] dark:ring-1 dark:ring-[#5EE09A]/30',
    activeSidebarClass:
      'bg-[#38A169]/14 font-semibold text-[#227549] shadow-2xs dark:bg-gradient-to-r dark:from-[#5EE09A]/24 dark:to-[#52D1AA]/12 dark:text-[#8CEEB8] dark:ring-1 dark:ring-[#5EE09A]/28',
    dotClass: 'bg-[#38A169] dark:bg-[#5EE09A]',
    iconAccent: 'text-[#38A169] dark:text-[#5EE09A]',
  },
  {
    id: 'fitness',
    label: 'Sală',
    pageTitle: 'Sală',
    icon: NavFitnessIcon,
    activePillClass:
      'bg-[#E06D53]/15 text-[#B84A32] dark:bg-[#F58C73]/22 dark:text-[#FFAF9C] dark:ring-1 dark:ring-[#F58C73]/30',
    activeSidebarClass:
      'bg-[#E06D53]/14 font-semibold text-[#B84A32] shadow-2xs dark:bg-gradient-to-r dark:from-[#F58C73]/24 dark:to-[#F7B259]/14 dark:text-[#FFAF9C] dark:ring-1 dark:ring-[#F58C73]/28',
    dotClass: 'bg-[#E06D53] dark:bg-[#F58C73]',
    iconAccent: 'text-[#E06D53] dark:text-[#F58C73]',
  },
  {
    id: 'life',
    label: 'Viață',
    pageTitle: 'Viață',
    icon: NavLifeIcon,
    activePillClass:
      'bg-[#7269C4]/15 text-[#5249A2] dark:bg-[#A59BF5]/22 dark:text-[#CBC5FA] dark:ring-1 dark:ring-[#A59BF5]/30',
    activeSidebarClass:
      'bg-[#7269C4]/14 font-semibold text-[#5249A2] shadow-2xs dark:bg-gradient-to-r dark:from-[#A59BF5]/24 dark:to-[#C59EF5]/14 dark:text-[#CBC5FA] dark:ring-1 dark:ring-[#A59BF5]/28',
    dotClass: 'bg-[#7269C4] dark:bg-[#A59BF5]',
    iconAccent: 'text-[#7269C4] dark:text-[#A59BF5]',
  },
  {
    id: 'progress',
    label: 'Progres',
    pageTitle: 'Progres',
    icon: NavProgressIcon,
    activePillClass:
      'bg-[#2F95B8]/15 text-[#1D6E8A] dark:bg-[#59CCF0]/22 dark:text-[#8BE0FA] dark:ring-1 dark:ring-[#59CCF0]/30',
    activeSidebarClass:
      'bg-[#2F95B8]/14 font-semibold text-[#1D6E8A] shadow-2xs dark:bg-gradient-to-r dark:from-[#59CCF0]/24 dark:to-[#A59BF5]/14 dark:text-[#8BE0FA] dark:ring-1 dark:ring-[#59CCF0]/28',
    dotClass: 'bg-[#2F95B8] dark:bg-[#59CCF0]',
    iconAccent: 'text-[#2F95B8] dark:text-[#59CCF0]',
  },
];

function getGreetingRo(): { text: string; isEvening: boolean } {
  const h = new Date().getHours();
  if (h < 12) return { text: 'Bună dimineața', isEvening: false };
  if (h < 18) return { text: 'Bună ziua', isEvening: false };
  return { text: 'Bună seara', isEvening: true };
}

const IosWorkspace: React.FC = () => {
  const {
    state,
    city,
    streakStatus,
    playerLevel,
    levelUpBanner,
    dismissLevelUpBanner,
    loaded,
    todayISO,
    todayLog,
    activeDate,
    isTestMode,
    toasts,
    updateProfile,
  } = useCronica();

  const { isDark, toggleLightDark } = useIosTheme();
  const monthly = useMonthlyWeatherTheme(activeDate, isDark);
  const pwa = usePwaInstall();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [installSheetOpen, setInstallSheetOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTabId>('today');
  const [lifeSubTab, setLifeSubTab] = useState<LifeSubTabId>('career');
  const [progressInitialTab, setProgressInitialTab] = useState<ChronicleTabId | undefined>(undefined);
  const [progressTabNonce, setProgressTabNonce] = useState(0);
  const [quickTool, setQuickTool] = useState<SecondaryModuleId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [monthlyModalOpen, setMonthlyModalOpen] = useState(false);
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
      setProgressTabNonce((n) => n + 1);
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
        <CronicaLogoMark className="animate-gentle-float h-14 w-14 drop-shadow-[0_12px_24px_rgba(23,61,52,0.32)]" />
        <div className="mt-3.5 font-display text-base font-bold tracking-tight text-[#1E2623] dark:text-white">
          Cronica
        </div>
      </div>
    );
  }

  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const greeting = getGreetingRo();
  const headerSubtitle =
    activeTab === 'today'
      ? `${greeting.text}, ${state.profile.displayName || 'Alex'}`
      : formatCompactDateRo(activeDate, todayISO);

  return (
    <div className="ios-canvas relative flex h-dvh w-screen overflow-hidden">
      {/* Subtle Seasonal Weather Ambient Layer (Jan..Dec) */}
      <MonthlyWeatherBackdrop
        theme={monthly.theme}
        isDark={isDark}
        enabled={monthly.effectsEnabled}
      />

      {/* Adaptive Left Sidebar Rail (Tablet / Landscape / Desktop) */}
      <aside className="ios-glass-bar ios-scroll safe-left relative z-20 hidden shrink-0 flex-col justify-between overflow-y-auto border-r sm:flex sm:w-[216px] landscape:flex landscape:w-[72px] lg:landscape:w-[216px]">
        <div className="space-y-2 p-2 sm:space-y-4 sm:p-3 landscape:space-y-1.5 landscape:p-1.5 lg:landscape:space-y-4 lg:landscape:p-3">
          <div className="flex items-center justify-center gap-2.5 px-1 pt-0.5 sm:justify-start sm:px-2 sm:pt-1 landscape:justify-center lg:landscape:justify-start">
            <CronicaLogoMark className="h-9 w-9 shrink-0 drop-shadow-[0_4px_10px_rgba(23,61,52,0.26)]" />
            <div className="min-w-0 sm:block landscape:hidden lg:landscape:block">
              <div className="truncate font-display text-base font-bold text-[#1E2623] dark:text-white">
                Cronica
              </div>
              <div className="truncate text-[11px] text-[#848F8A]">
                {state.profile.displayName || 'Alex'}
              </div>
            </div>
          </div>

          <nav aria-label="Navigare principală" className="space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleOpenTab(tab.id)}
                  className={`group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-medium transition-all duration-200 active:scale-[0.98] sm:justify-start sm:px-3 sm:py-2.5 landscape:justify-center landscape:py-1.5 lg:landscape:justify-start lg:landscape:py-2.5 ${
                    active
                      ? tab.activeSidebarClass
                      : 'text-[#606B66] hover:bg-black/[0.04] hover:text-[#1E2623] dark:text-[#9BA6A0] dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`}
                  title={tab.label}
                >
                  <Icon
                    active={active}
                    className={`h-[19px] w-[19px] shrink-0 transition-transform duration-200 sm:h-5 sm:w-5 ${
                      active ? 'scale-105' : 'group-hover:scale-105'
                    }`}
                  />
                  <span className="truncate sm:inline landscape:hidden lg:landscape:inline">
                    {tab.label}
                  </span>
                  {active && (
                    <span
                      className={`ml-auto hidden h-1.5 w-1.5 rounded-full sm:block landscape:hidden lg:landscape:block ${tab.dotClass}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Subtle Level Pill inside expanded Sidebar */}
          <button
            type="button"
            onClick={() => setLevelModalOpen(true)}
            className="hidden w-full items-center justify-between gap-2 rounded-2xl border border-[#2E856E]/18 bg-gradient-to-r from-[#2E856E]/14 via-[#38A169]/12 to-[#2F95B8]/14 px-3 py-2 text-left transition hover:brightness-105 active:scale-[0.98] sm:flex landscape:hidden lg:landscape:flex dark:border-[#52D1AA]/24 dark:from-[#163C38]/90 dark:via-[#163643]/85 dark:to-[#242347]/85"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D6B57] tabular-nums dark:text-[#86ECD0]">
              <Sparkles className="h-3.5 w-3.5 text-[#2F95B8] dark:text-[#59CCF0]" />
              Lv {playerLevel.level}
            </span>
            <span className="text-[10.5px] font-semibold text-[#606B66] tabular-nums dark:text-[#A4C0B9]">
              {playerLevel.progressPercent}%
            </span>
          </button>

          {/* Monthly Weather Theme Switcher Pill inside Sidebar */}
          <button
            type="button"
            onClick={() => setMonthlyModalOpen(true)}
            title={`Temă lunară: ${monthly.theme.nameRo} — ${monthly.theme.weatherTitle}`}
            className="hidden w-full items-center gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.03] px-3 py-2 text-left transition hover:bg-black/[0.06] active:scale-[0.98] sm:flex landscape:hidden lg:landscape:flex dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/[0.09]"
          >
            <span className="text-sm leading-none">{monthly.theme.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11.5px] font-bold text-[#18221F] dark:text-white">
                {monthly.theme.nameRo}
              </div>
              <div className="truncate text-[9.5px] text-[#606B66] dark:text-[#9CB8B1]">
                {monthly.theme.weatherTitle}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center justify-around gap-1 border-t border-black/[0.06] p-2 sm:p-3 landscape:flex-col lg:landscape:flex-row dark:border-white/10">
          <button
            type="button"
            onClick={toggleLightDark}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#606B66] transition hover:bg-black/[0.05] dark:text-[#9BA6A0] dark:hover:bg-white/10"
            title={isDark ? 'Mod luminos' : 'Mod întunecat'}
            aria-label="Schimbă tema Light/Dark"
          >
            {isDark ? <Sun className="h-4 w-4 text-[#FFD60A]" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setRemindersOpen(true)}
            className="relative flex h-8 w-8 items-center justify-center rounded-xl text-[#606B66] transition hover:bg-black/[0.05] dark:text-[#9BA6A0] dark:hover:bg-white/10"
            title="Remindere"
            aria-label="Remindere"
          >
            {reminderEval.dueItems.length > 0 ? (
              <BellRing className="h-4 w-4 text-[#C78A42]" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {reminderEval.dueItems.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#C2524B]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#606B66] transition hover:bg-black/[0.05] dark:text-[#9BA6A0] dark:hover:bg-white/10"
            title="Setări"
            aria-label="Setări"
          >
            <NavSettingsIcon className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Luminous Frosted iOS Header */}
        <header className="ios-glass-bar safe-top safe-right z-30 shrink-0 border-b px-4 pb-3 pt-2.5 sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7A8781] dark:text-[#9BA6A0]">
                {activeTab === 'today' ? (
                  greeting.isEvening ? (
                    <Moon className="h-3 w-3 shrink-0 text-[#7269C4] dark:text-[#A39CE8]" />
                  ) : (
                    <Sun className="h-3 w-3 shrink-0 text-[#E09132] dark:text-[#F0A94E]" />
                  )
                ) : (
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeTabMeta.dotClass}`} />
                )}
                <span className="truncate">{headerSubtitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-[26px] font-bold leading-tight tracking-tight text-[#1E2623] dark:text-white">
                  {activeTabMeta.pageTitle}
                </h1>
              </div>
            </div>

            {/* Desktop/Tablet Compact Monthly Weather Pill */}
            <div className="hidden shrink-0 items-center pb-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setMonthlyModalOpen(true)}
                title={`Atmosferă ${monthly.theme.nameRo}: ${monthly.theme.weatherTitle} — apasă ca să schimbi sau să previzualizezi alte luni`}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.035] px-3 py-1.5 text-[11.5px] font-semibold text-[#3B4540] transition hover:bg-black/[0.07] active:scale-95 dark:border-white/12 dark:bg-white/[0.07] dark:text-[#DCECE7] dark:hover:bg-white/[0.12]"
              >
                <span className="text-xs leading-none">{monthly.theme.emoji}</span>
                <span>{monthly.theme.nameRo}</span>
                <span className="hidden text-[10.5px] text-[#7A8781] md:inline dark:text-[#9CB8B1]">
                  · {monthly.theme.weatherTitle}
                </span>
              </button>
            </div>

            {/* Compact Luminous Level Pill + Monthly Weather + Utility Icons on Portrait Mobile */}
            <div className="flex shrink-0 items-center gap-1.5 pb-0.5 sm:hidden landscape:hidden">
              <button
                type="button"
                onClick={() => setMonthlyModalOpen(true)}
                className="flex h-9 items-center gap-1 rounded-full bg-black/[0.045] px-2.5 text-[11px] font-bold text-[#3B4540] transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.08] dark:text-[#F4F2EC]"
                aria-label={`Tema lunii ${monthly.theme.nameRo}`}
                title={`${monthly.theme.nameRo} · ${monthly.theme.weatherTitle}`}
              >
                <span className="text-xs leading-none">{monthly.theme.emoji}</span>
                <span>{monthly.theme.shortRo}</span>
              </button>

              {!pwa.isInstalled && (pwa.canPromptInstall || pwa.isMobile) && (
                <button
                  type="button"
                  onClick={async () => {
                    if (pwa.canPromptInstall) {
                      const res = await pwa.triggerInstall();
                      if (res === 'unavailable') setInstallSheetOpen(true);
                    } else {
                      setInstallSheetOpen(true);
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-[#2E856E]/25 bg-[#2E856E]/12 px-2.5 text-[11px] font-bold text-[#1D6B57] transition hover:bg-[#2E856E]/20 active:scale-95 dark:border-[#52D1AA]/30 dark:bg-[#52D1AA]/16 dark:text-[#86ECD0]"
                  aria-label="Instalează pe telefon"
                  title="Instalează ca aplicație pe telefon"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">App</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setLevelModalOpen(true)}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-gradient-to-r from-[#2E856E] to-[#2F95B8] px-3 text-[11.5px] font-bold text-white shadow-sm shadow-[#2E856E]/25 transition hover:brightness-105 active:scale-95 tabular-nums"
                aria-label={`Nivel ${playerLevel.level}`}
              >
                <Sparkles className="h-3 w-3 text-[#FFE08A]" />
                Lv {playerLevel.level}
              </button>

              <button
                type="button"
                onClick={() => setRemindersOpen(true)}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full transition active:scale-95 ${
                  reminderEval.dueItems.length > 0
                    ? 'bg-[#E09132]/15 text-[#B86E18] hover:bg-[#E09132]/22 dark:bg-[#F0A94E]/20 dark:text-[#F0A94E]'
                    : 'bg-black/[0.045] text-[#3B4540] hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-[#F4F2EC]'
                }`}
                aria-label="Remindere"
              >
                {reminderEval.dueItems.length > 0 ? (
                  <BellRing className="h-[18px] w-[18px]" />
                ) : (
                  <Bell className="h-[18px] w-[18px]" />
                )}
                {reminderEval.dueItems.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 animate-pulse rounded-full bg-[#E06D53]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.045] text-[#3B4540] transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.08] dark:text-[#F4F2EC]"
                aria-label="Setări"
              >
                <NavSettingsIcon className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content Canvas */}
        <main
          ref={scrollRef}
          className="ios-scroll safe-right flex-1 overflow-y-auto px-4 pb-28 pt-5 sm:px-6 sm:pb-10 landscape:pb-6"
        >
          <div key={activeTab} className="animate-view-enter">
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
                {/* Rich Seasonal Monthly-Tinted Progres Hero Card */}
                <section
                  className="animate-card-rise relative overflow-hidden rounded-[28px] border border-white/18 p-5 text-white shadow-[0_18px_40px_-14px_rgba(10,20,30,0.65)] transition-all duration-500"
                  style={{
                    background: `linear-gradient(135deg, ${monthly.theme.previewGradient[0]} 0%, ${monthly.theme.previewGradient[1]} 58%, ${monthly.theme.previewGradient[2]} 165%)`,
                  }}
                >
                  {/* Ambient soft luminous orbs */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#5CC3E3]/25 blur-3xl"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -bottom-12 -left-10 h-36 w-36 rounded-full bg-[#61CF93]/22 blur-3xl"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute right-12 top-1/2 h-24 w-24 rounded-full bg-[#F0A94E]/15 blur-2xl"
                  />

                  <div className="relative z-10">
                    <button
                      type="button"
                      onClick={() => setLevelModalOpen(true)}
                      className="group flex w-full items-center gap-3.5 text-left"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#61CF93] via-[#38A169] to-[#2F95B8] text-[15px] font-extrabold text-white shadow-lg shadow-[#2F95B8]/30 ring-2 ring-white/20 transition-transform duration-300 group-hover:scale-105 tabular-nums">
                        Lv {playerLevel.level}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-[16px] font-bold text-white">
                            {playerLevel.rankTitle}
                          </span>
                          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[#B6F3D4] tabular-nums">
                            {playerLevel.progressPercent}%
                          </span>
                          {isTestMode && (
                            <span className="rounded-full bg-[#BDB7F4]/25 px-2 py-0.5 text-[10px] font-bold text-[#E1DDFC]">
                              Mod Test
                            </span>
                          )}
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className="animate-shimmer h-full rounded-full bg-gradient-to-r from-[#61CF93] via-[#5CC3E3] to-[#A39CE8] transition-all duration-700"
                            style={{ width: `${Math.max(6, playerLevel.progressPercent)}%` }}
                          />
                        </div>
                      </div>

                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition group-hover:bg-white/20 group-hover:text-white">
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </button>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums">
                      <div className="rounded-2xl border border-white/12 bg-white/[0.08] px-2 py-2.5 backdrop-blur-md">
                        <div className="inline-flex items-center gap-1 text-[14px] font-extrabold text-white">
                          <Flame className="h-3.5 w-3.5 text-[#F4A55B]" /> {city.currentStreak}z
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-medium text-white/75">
                          🛡️ {streakStatus.availableRestPasses}/{streakStatus.maxRestPasses} Rest Pass
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProgressInitialTab('measurements');
                          setProgressTabNonce((n) => n + 1);
                        }}
                        className="rounded-2xl border border-white/12 bg-white/[0.08] px-2 py-2.5 backdrop-blur-md transition hover:bg-white/[0.14] active:scale-95"
                        title="Deschide Cântar lunar & Corp"
                      >
                        <div className="inline-flex items-center gap-1 text-[14px] font-extrabold text-white">
                          <Scale className="h-3.5 w-3.5 text-[#6CE0A0]" /> {city.stats.latestWeightKg} kg
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-medium text-white/75">
                          Țintă {state.profile.targetWeightKg} kg
                        </div>
                      </button>
                      <div className="rounded-2xl border border-white/12 bg-white/[0.08] px-2 py-2.5 backdrop-blur-md">
                        <div className="inline-flex items-center gap-1 text-[14px] font-extrabold text-white">
                          <Star className="h-3.5 w-3.5 text-[#7CD7F5]" />{' '}
                          {playerLevel.totalXp.toLocaleString('ro-RO')}
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-medium text-white/70">
                          XP total
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Color-Tinted Quick Utility Pills */}
                <div className="animate-card-rise stagger-2 no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProgressInitialTab('expedition');
                      setProgressTabNonce((n) => n + 1);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2F95B8]/28 bg-[#2F95B8]/12 px-3.5 py-2 text-xs font-semibold text-[#1B6884] transition hover:bg-[#2F95B8]/20 active:scale-95 dark:border-[#59CCF0]/28 dark:bg-[#59CCF0]/15 dark:text-[#8BE0FA]"
                  >
                    <Mountain className="h-3.5 w-3.5 text-[#2F95B8] dark:text-[#59CCF0]" /> Expediție 2027
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProgressInitialTab('measurements');
                      setProgressTabNonce((n) => n + 1);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2E856E]/25 bg-[#2E856E]/10 px-3.5 py-2 text-xs font-semibold text-[#1D6B57] transition hover:bg-[#2E856E]/18 active:scale-95 dark:border-[#52D1AA]/25 dark:bg-[#52D1AA]/15 dark:text-[#86ECD0]"
                  >
                    <Scale className="h-3.5 w-3.5 text-[#2E856E] dark:text-[#52D1AA]" /> Cântar lunar
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTool('blacksmith')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E06D53]/25 bg-[#E06D53]/10 px-3.5 py-2 text-xs font-semibold text-[#B84A32] transition hover:bg-[#E06D53]/18 active:scale-95 dark:border-[#EE8F78]/25 dark:bg-[#EE8F78]/15 dark:text-[#F4A693]"
                  >
                    <Award className="h-3.5 w-3.5 text-[#E06D53] dark:text-[#EE8F78]" /> Recorduri (PR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTool('watermill')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2F95B8]/25 bg-[#2F95B8]/10 px-3.5 py-2 text-xs font-semibold text-[#1D6E8A] transition hover:bg-[#2F95B8]/18 active:scale-95 dark:border-[#5CC3E3]/25 dark:bg-[#5CC3E3]/15 dark:text-[#7FD3EE]"
                  >
                    <Droplets className="h-3.5 w-3.5 text-[#2F95B8] dark:text-[#5CC3E3]" /> Apă 28 zile
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTool('tennis_court')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#38A169]/25 bg-[#38A169]/10 px-3.5 py-2 text-xs font-semibold text-[#227549] transition hover:bg-[#38A169]/18 active:scale-95 dark:border-[#68CC96]/25 dark:bg-[#68CC96]/15 dark:text-[#82DDA9]"
                  >
                    <TennisBallIcon className="h-3.5 w-3.5 text-[#38A169] dark:text-[#68CC96]" /> Tenis
                  </button>
                </div>

                <div className="ios-module-scope animate-card-rise stagger-3">
                  <ChronicleModule
                    initialTab={progressInitialTab}
                    initialTabNonce={progressTabNonce}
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
          </div>
        </main>

        {/* Luminous Frosted Glass Floating Bottom Tab Bar (Portrait Mobile) */}
        <nav
          aria-label="Bara de navigare"
          className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3.5 pb-2.5 sm:hidden landscape:hidden"
        >
          <div className="ios-tab-pill pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-[28px] p-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleOpenTab(tab.id)}
                  className={`relative flex flex-1 flex-col items-center justify-center rounded-[22px] py-1.5 transition-all duration-200 active:scale-92 ${
                    active
                      ? tab.activePillClass
                      : 'text-[#848F8A] hover:text-[#4B5853] dark:hover:text-[#D5DDD9]'
                  }`}
                >
                  <Icon
                    active={active}
                    className={`h-[20px] w-[20px] transition-transform duration-250 ${
                      active ? 'scale-110 -translate-y-0.5' : ''
                    }`}
                  />
                  <span
                    className={`mt-0.5 text-[10px] tracking-tight transition-all ${
                      active ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {tab.label}
                  </span>
                  <span
                    className={`mt-0.5 h-1 rounded-full transition-all duration-300 ${
                      active ? `w-3.5 opacity-100 ${tab.dotClass}` : 'w-0 opacity-0'
                    }`}
                  />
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
            className="animate-ios-pop pointer-events-auto flex cursor-pointer items-center gap-3 rounded-[24px] border border-white/20 bg-gradient-to-r from-[#163B32]/95 via-[#1D4E44]/95 to-[#1A394C]/95 px-4 py-3 text-white shadow-2xl shadow-[#163B32]/40 backdrop-blur-xl"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#61CF93] to-[#2F95B8] shadow-md">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9DE4C0]">
                Nivel Nou Atins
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
              className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/12 text-white/80 transition hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <QuickToolSheet moduleId={quickTool} onClose={() => setQuickTool(null)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <PwaInstallSheet open={installSheetOpen} onClose={() => setInstallSheetOpen(false)} />
      <MonthlyThemeModal
        open={monthlyModalOpen}
        onClose={() => setMonthlyModalOpen(false)}
        activeTheme={monthly.theme}
        calendarMonth={monthly.calendarMonth}
        isAuto={monthly.isAuto}
        effectsEnabled={monthly.effectsEnabled}
        onSelectMonth={monthly.setOverrideMonth}
        onToggleEffects={monthly.setEffectsEnabled}
      />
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
