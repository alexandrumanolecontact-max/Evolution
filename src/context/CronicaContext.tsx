import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  ActivityEvent,
  ActivityEventCategory,
  BodyMeasurement,
  BookItem,
  BuildableItemId,
  BuildingId,
  ChronicleMemory,
  CityComputation,
  CronicaState,
  CulturalExperience,
  CustomCampaign,
  DailyHighlight,
  DailyLog,
  DeepWorkSession,
  DistrictId,
  FacultyCourse,
  FinancialEntry,
  HabitId,
  LoggedMealNutrition,
  MakeTimeReason,
  MakeTimeState,
  NutritionBatchPreferences,
  OutreachContact,
  PhotoPackageItem,
  PortfolioShot,
  ReadingSession,
  TennisKneeState,
  TimeCapsuleLetter,
  TravelLogEntry,
  UserProfile,
  WeeklyFocusPlan,
  WeeklyObjective,
  WorkoutEntry,
  WorkoutProgramState,
} from '../types/cronica';
import { addDaysISO, computeCityState, daysBetweenISO, getDayOfWeekRo, getIasiHour, getTodayISO, isDaySuccessful } from '../engine/cityEngine';
import { getWeekStartISO, resolveMakeTimeState } from '../engine/makeTimeEngine';
import { canSpendRestPassOnDate, computeStreakStatus, type StreakComputation } from '../engine/streakEngine';
import {
  STRENGTH_BOOST_NUTRITION,
  resolveMealNutritionForKey,
} from '../engine/nutritionEngine';
import { computePlayerLevel, type PlayerLevelStatus } from '../engine/playerLevelEngine';
import { playGentleChime } from '../lib/chime';
import { detectNewPersonalRecords } from '../engine/barracksAnalytics';
import {
  computeMissingAutoRestDays,
  resolveWorkoutProgramState,
  TOTAL_SESSIONS_2027,
} from '../data/workoutPlan2027';
import { applyTennisKneeDrillOutcome, resolveTennisKneeState } from '../data/tennisKneePlan';
import { canAfford, DISTRICTS, getBuildableSpec, getConstructionLevelName, getUpgradeCost } from '../data/cityBuilderCatalog';
import {
  createDefaultDailyLog,
  createInitialCronicaState,
  loadLocalStateWithMigration,
  saveLocalState,
} from '../lib/storage';
import {
  getOfficialStartDate,
  isPreLaunchTestMode,
  purgeTestDataForOfficialStart,
} from '../lib/officialStart';
import {
  enqueueFullStateSnapshot,
  enqueueStateDiff,
  getOutboxStats,
  syncRowLevelWithSupabase,
  type OutboxStats,
} from '../lib/outboxSync';
import { deletePhotoRecord, getPhotoStoreStats } from '../lib/photoStore';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

export interface FloatingToast {
  id: string;
  label: string;
  building?: BuildingId;
  tone?: 'gold' | 'wood' | 'stone' | 'scrolls' | 'upgrade';
}

export interface PhotoStoreDiagnostics {
  count: number;
  totalBytes: number;
  pendingUpload: number;
}

interface CronicaContextValue {
  state: CronicaState;
  city: CityComputation;
  streakStatus: StreakComputation;
  playerLevel: PlayerLevelStatus;
  levelUpBanner: { level: number; rankTitle: string } | null;
  dismissLevelUpBanner: () => void;
  loaded: boolean;
  todayISO: string;
  todayLog: DailyLog;
  activeDate: string;
  activeLog: DailyLog;
  isEditingPastDate: boolean;
  isViewingFutureDate: boolean;
  officialStartDate: string;
  isTestMode: boolean;
  resetTestDataForOfficialStart: () => void;
  setActiveDate: (date: string) => void;
  resetToToday: () => void;
  toasts: FloatingToast[];
  cloudUser: User | null;
  cloudConfigured: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  outboxStats: OutboxStats;
  photoStats: PhotoStoreDiagnostics;
  refreshDiagnostics: () => Promise<void>;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  togglePrepChecklist: (id: string) => void;
  togglePhotoPlanItem: (id: string) => void;
  toggleShoppingItem: (id: string) => void;
  resetShoppingList: () => void;
  toggleMealPrepItem: (id: string) => void;
  updateNutritionBatchPrefs: (patch: Partial<NutritionBatchPreferences>) => void;
  toggleTripShoppingItem: (tripKey: string, itemId: string) => void;
  resetTripShoppingItems: (tripKey: string) => void;
  toggleDailySupplements2027: (date?: string) => void;
  toggleCookedTrip: (tripKey: string) => void;
  toggleCookedStep: (tripKey: string, stepId: string) => void;
  replaceFullState: (next: CronicaState) => void;

  // Daily Logs & Habits
  getLogForDate: (date: string) => DailyLog;
  toggleHabit: (habitId: HabitId, date?: string) => void;
  setPlanMode: (mode: 'A' | 'B', date?: string) => void;
  toggleVacationMode: (date?: string) => void;
  setVacationRange: (startDate: string, endDate: string, active?: boolean) => void;
  toggleRestPass: (date?: string) => void;
  addWater: (deltaMl: number, date?: string) => void;
  setWaterMl: (targetMl: number, date?: string) => void;
  toggleGregerItem: (itemId: string, date?: string) => void;
  toggleMealCompleted: (
    mealId: string,
    date?: string,
    mealNutrition?: LoggedMealNutrition
  ) => void;
  logCustomMeal: (
    entry: {
      title: string;
      targetSlotKey: 'extra' | 'nut_mic_dejun' | 'nut_pranz' | 'nut_gustare' | 'nut_cina';
      kcal: number;
      proteina: number;
      carbohidrati: number;
      grasimiTotale: number;
      grasimiSaturate: number;
      fibre: number;
      existingEntryKey?: string;
    },
    date?: string
  ) => void;
  removeCustomMeal: (entryKey: string, date?: string) => void;
  syncStrengthBoostNutrition: (active: boolean, date?: string) => void;
  updateDailyLog: (patch: Partial<DailyLog>, date?: string) => void;

  // v13.0 Make Time (Daily Highlight + Weekly Objectives)
  setDailyHighlight: (
    input: {
      title: string;
      reason: MakeTimeReason;
      plannedMin?: number;
      linkedWeeklyGoalId?: string;
      laserNote?: string;
    },
    date?: string
  ) => void;
  toggleDailyHighlightDone: (date?: string) => void;
  updateDailyHighlightReflection: (reflection: string, date?: string) => void;
  clearDailyHighlight: (date?: string) => void;
  addWeeklyObjective: (title: string, weekStartISO: string) => void;
  toggleWeeklyObjective: (weekStartISO: string, objectiveId: string) => void;
  updateWeeklyObjective: (weekStartISO: string, objectiveId: string, title: string) => void;
  deleteWeeklyObjective: (weekStartISO: string, objectiveId: string) => void;
  setWeeklyPlanMeta: (
    weekStartISO: string,
    patch: { theme?: string; weeklyReview?: string }
  ) => void;

  // Workouts & 2027 260-Session Queue + Patella Return-to-Tennis Protocol
  addWorkout: (entry: Omit<WorkoutEntry, 'id' | 'createdAt'>) => void;
  deleteWorkout: (id: string) => void;
  updateWorkoutProgramState: (patch: Partial<WorkoutProgramState>) => void;
  toggleRestDay: (date?: string) => void;
  logTennisKneeDrill: (stable: boolean, date?: string) => void;
  updateTennisKneeState: (patch: Partial<TennisKneeState>) => void;

  // Library & Faculty
  addBook: (book: Omit<BookItem, 'id'>) => void;
  updateBook: (id: string, patch: Partial<BookItem>) => void;
  deleteBook: (id: string) => void;
  addBookChapterNote: (bookId: string, chapter: string, text: string) => void;
  addBookQuote: (bookId: string, text: string, page?: number) => void;
  deleteBookQuote: (bookId: string, quoteId: string) => void;
  logReadingSession: (session: Omit<ReadingSession, 'id'>) => void;
  deleteReadingSession: (id: string) => void;
  addFacultyCourse: (course: Omit<FacultyCourse, 'id'>) => void;
  incrementFacultySession: (id: string) => void;
  deleteFacultyCourse: (id: string) => void;

  // v3.0 Custom Campaigns
  addCustomCampaign: (c: Omit<CustomCampaign, 'id' | 'createdAt'>) => void;
  toggleCustomCampaignMilestone: (campaignId: string, milestoneId: string) => void;
  deleteCustomCampaign: (campaignId: string) => void;

  // Guild & Finances
  addDeepWorkSession: (session: Omit<DeepWorkSession, 'id' | 'createdAt'>) => void;
  deleteDeepWorkSession: (id: string) => void;
  addOutreachContact: (contact: Omit<OutreachContact, 'id'>) => void;
  updateOutreachStatus: (id: string, status: OutreachContact['status'], valueRon?: number) => void;
  deleteOutreachContact: (id: string) => void;
  addFinancialEntry: (entry: Omit<FinancialEntry, 'id'>) => void;
  deleteFinancialEntry: (id: string) => void;

  // Chronicle Square (Measurements, Memories & World Travel)
  addMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;
  addMemory: (m: Omit<ChronicleMemory, 'id'>) => void;
  deleteMemory: (id: string) => void;
  addTravelEntries: (entries: TravelLogEntry[]) => void;
  deleteTravelEntry: (id: string) => void;
  clearDemoTravel: () => void;

  // v2.0 Active City Builder & Secondary Functional Modules
  placeConstruction: (slotId: string, itemId: BuildableItemId) => { ok: boolean; error?: string };
  upgradeConstruction: (slotId: string) => { ok: boolean; error?: string };
  removeConstruction: (slotId: string) => void;
  unlockDistrict: (districtId: DistrictId) => { ok: boolean; error?: string };
  updatePhotoPackage: (id: string, patch: Partial<PhotoPackageItem>) => void;
  addPortfolioShot: (shot: Omit<PortfolioShot, 'id'>) => void;
  deletePortfolioShot: (id: string) => void;

  // v5.0 Taverna & Cultural Experiences, Wax-Sealed Time Capsules & Narrative Chronicler
  addExperience: (exp: Omit<CulturalExperience, 'id'>) => void;
  deleteExperience: (id: string) => void;
  addTimeCapsule: (
    letter: Omit<TimeCapsuleLetter, 'id' | 'writtenAt' | 'snapshot' | 'openedAt'>
  ) => void;
  unsealTimeCapsule: (id: string) => void;
  deleteTimeCapsule: (id: string) => void;
  saveChroniclePostscript: (periodKey: string, note: string) => void;

  // v7.0 Quantified-Self Telemetry Event Stream
  logActivityEvent: (ev: {
    category: ActivityEventCategory;
    action: string;
    label: string;
    date?: string;
    valueNum?: number;
    unit?: string;
    xpDelta?: number;
    meta?: Record<string, string | number | boolean>;
  }) => void;

  // Cloud Auth & Sync
  signInCloud: (email: string, password: string) => Promise<string | null>;
  signUpCloud: (email: string, password: string) => Promise<string | null>;
  signOutCloud: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const CronicaContext = createContext<CronicaContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeActivityEvent(params: {
  category: ActivityEventCategory;
  action: string;
  label: string;
  date?: string;
  valueNum?: number;
  unit?: string;
  xpDelta?: number;
  meta?: Record<string, string | number | boolean>;
  nowIso?: string;
}): ActivityEvent {
  const nowIso = params.nowIso || new Date().toISOString();
  const date = params.date || getTodayISO();
  return {
    id: uid('ev'),
    occurredAt: nowIso,
    date,
    hourOfDay: getIasiHour(),
    dayOfWeek: getDayOfWeekRo(date),
    category: params.category,
    action: params.action,
    label: params.label,
    valueNum: params.valueNum,
    unit: params.unit,
    xpDelta: params.xpDelta ?? 0,
    meta: params.meta,
    updatedAt: nowIso,
  };
}

function prependEvent(prevEvents: ActivityEvent[] | undefined, ev: ActivityEvent): ActivityEvent[] {
  return [ev, ...(prevEvents || [])].slice(0, 5000);
}

export const CronicaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CronicaState>(() => createInitialCronicaState());
  const [loaded, setLoaded] = useState(false);
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [outboxStats, setOutboxStats] = useState<OutboxStats>({
    pendingCount: 0,
    lastSyncAt: null,
    lastPullCursor: null,
    lastError: null,
  });
  const [photoStats, setPhotoStats] = useState<PhotoStoreDiagnostics>({
    count: 0,
    totalBytes: 0,
    pendingUpload: 0,
  });

  const prevLevelsRef = useRef<Record<BuildingId, number> | null>(null);
  const prevPlayerLevelRef = useRef<number | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<{ level: number; rankTitle: string } | null>(null);
  const levelUpTimerRef = useRef<number | null>(null);
  const prevStateRef = useRef<CronicaState | null>(null);
  const stateRef = useRef<CronicaState>(state);
  stateRef.current = state;
  const skipNextOutboxRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);

  // Live real-world calendar date (Europe/Bucharest) that automatically rolls over at midnight / app wake
  const [todayISO, setTodayISO] = useState<string>(() => getTodayISO());
  const [activeDateRaw, setActiveDateRaw] = useState<string>(() => getTodayISO());
  const todayRef = useRef<string>(todayISO);
  todayRef.current = todayISO;

  useEffect(() => {
    const syncRealToday = () => {
      const realNow = getTodayISO();
      if (realNow !== todayRef.current) {
        const oldToday = todayRef.current;
        todayRef.current = realNow;
        setTodayISO(realNow);
        // Automatically follow real time whenever user was on "Astăzi"
        setActiveDateRaw((prev) => (prev === oldToday ? realNow : prev));
      }
    };
    const intervalId = window.setInterval(syncRealToday, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncRealToday();
    };
    window.addEventListener('focus', syncRealToday);
    window.addEventListener('pageshow', syncRealToday);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncRealToday);
      window.removeEventListener('pageshow', syncRealToday);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const maxFutureISO = useMemo(() => addDaysISO(todayISO, 365), [todayISO]);
  const activeDate = activeDateRaw > maxFutureISO ? maxFutureISO : activeDateRaw;
  const isEditingPastDate = activeDate < todayISO;
  const isViewingFutureDate = activeDate > todayISO;
  const officialStartDate = getOfficialStartDate(state);
  const isTestMode = isPreLaunchTestMode(todayISO, officialStartDate);

  const setActiveDate = useCallback((nextDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    const realToday = getTodayISO();
    const maxFuture = addDaysISO(realToday, 365);
    setActiveDateRaw(nextDate > maxFuture ? maxFuture : nextDate);
  }, []);

  const resetToToday = useCallback(() => {
    const realToday = getTodayISO();
    if (realToday !== todayRef.current) {
      todayRef.current = realToday;
      setTodayISO(realToday);
    }
    setActiveDateRaw(realToday);
  }, []);

  const pushToast = useCallback(
    (label: string, building?: BuildingId, tone: FloatingToast['tone'] = 'gold') => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { id, label, building, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2400);
    },
    []
  );

  // Hard read-only safeguard: future dates can be previewed freely, never logged as completed
  const guardFutureWrite = useCallback(
    (targetDate: string): boolean => {
      if (targetDate > todayRef.current) {
        pushToast('Zi viitoare — doar previzualizare', undefined, 'scrolls');
        return true;
      }
      return false;
    },
    [pushToast]
  );

  // Automatic one-time official launch purge on 2027-01-04 (or first boot after):
  // wipes pre-launch test logs while preserving profile, plans, books, schedule & prepChecklist.
  useEffect(() => {
    if (!loaded) return;
    if (todayISO >= officialStartDate && !state.profile.officialLaunchResetDone) {
      setState((prev) => purgeTestDataForOfficialStart(prev, officialStartDate, true));
      pushToast('Ziua 1 Oficială (4 Ian 2027) — Pornim curat!', 'citadel', 'upgrade');
    }
  }, [loaded, todayISO, officialStartDate, state.profile.officialLaunchResetDone, pushToast]);

  // Manual reset button available during Test Mode so user can wipe test logs anytime
  const resetTestDataForOfficialStart = useCallback(() => {
    setState((prev) =>
      purgeTestDataForOfficialStart(prev, getOfficialStartDate(prev), false)
    );
    setActiveDateRaw(todayRef.current);
    pushToast('Datele de test au fost curățate ✓', 'citadel', 'upgrade');
  }, [pushToast]);

  const refreshDiagnostics = useCallback(async () => {
    const [ob, ph] = await Promise.all([getOutboxStats(), getPhotoStoreStats()]);
    setOutboxStats(ob);
    setPhotoStats(ph);
  }, []);

  const executeRowSync = useCallback(
    async (userId: string, showToast = false) => {
      setSyncStatus('syncing');
      try {
        const res = await syncRowLevelWithSupabase(userId, stateRef.current);
        if (res.pulledCount > 0) {
          skipNextOutboxRef.current = true;
          setState(res.mergedState);
          await saveLocalState(res.mergedState);
        }
        await refreshDiagnostics();

        if (res.error) {
          setSyncStatus('error');
          setSyncError(res.error);
        } else {
          setSyncStatus('synced');
          setSyncError(null);
          if (showToast) {
            const parts: string[] = [];
            if (res.pushedCount > 0) parts.push(`↑${res.pushedCount} rânduri`);
            if (res.pulledCount > 0) parts.push(`↓${res.pulledCount} actualizate`);
            if (res.photosUploaded > 0) parts.push(`📷${res.photosUploaded} poze`);
            pushToast(
              parts.length > 0
                ? `Sync granular v4: ${parts.join(' · ')}`
                : 'Sincronizat la zi (0 diferențe)',
              'citadel',
              'gold'
            );
          }
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(String(err));
        await refreshDiagnostics();
      }
    },
    [pushToast, refreshDiagnostics]
  );

  // Load local IndexedDB state on boot & run automatic v1→v4 migrations
  useEffect(() => {
    let active = true;
    loadLocalStateWithMigration().then((res) => {
      if (!active) return;
      prevStateRef.current = res.state;
      setState(res.state);
      setLoaded(true);
      refreshDiagnostics();
      if (res.changed) {
        pushToast(
          res.extractedPhotos > 0
            ? `Schema migrată v${res.migratedFrom}→v${res.state.schemaVersion} (+${res.extractedPhotos} poze în cache binar)`
            : `Schema migrată automat v${res.migratedFrom} → v${res.state.schemaVersion}`,
          'citadel',
          'upgrade'
        );
      }
    });
    return () => {
      active = false;
    };
  }, [pushToast, refreshDiagnostics]);

  // Optional Supabase session listener
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      if (data.user) {
        setCloudUser(data.user);
      }
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setCloudUser(session?.user ?? null);
      if (!session?.user) setSyncStatus('local');
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  // Bidirectional delta pull + outbox flush on sign-in, reconnect, and tab focus
  useEffect(() => {
    if (!cloudUser || !loaded) return;
    executeRowSync(cloudUser.id, false);

    const onOnline = () => {
      executeRowSync(cloudUser.id, false);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        executeRowSync(cloudUser.id, false);
      }
    };

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [cloudUser?.id, loaded, executeRowSync]);

  // Persist locally, enqueue row-level diff to persistent Outbox, and debounce cloud sync
  useEffect(() => {
    if (!loaded) return;
    saveLocalState(state);

    const shouldSkipOutbox = skipNextOutboxRef.current;
    skipNextOutboxRef.current = false;

    const prevSnapshot = prevStateRef.current;
    prevStateRef.current = state;

    if (!shouldSkipOutbox && prevSnapshot) {
      enqueueStateDiff(prevSnapshot, state)
        .then((queued) => {
          refreshDiagnostics();
          if (cloudUser && queued > 0 && navigator.onLine !== false) {
            if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
            setSyncStatus('syncing');
            syncTimerRef.current = window.setTimeout(() => {
              executeRowSync(cloudUser.id, false);
            }, 1400);
          }
        })
        .catch(() => {});
    }
  }, [state, loaded, cloudUser, executeRowSync, refreshDiagnostics]);

  const city = useMemo(() => computeCityState(state, todayISO), [state, todayISO]);
  const playerLevel = useMemo(() => computePlayerLevel(state, todayISO), [state, todayISO]);
  const streakStatus = useMemo(() => computeStreakStatus(state, todayISO), [state, todayISO]);
  const prevEarnedRestPassesRef = useRef<number | null>(null);

  // Celebrate whenever user crosses a 7-day consecutive milestone and earns +1 Rest Pass!
  useEffect(() => {
    if (!loaded) return;
    if (
      prevEarnedRestPassesRef.current !== null &&
      streakStatus.earnedRestPassesTotal > prevEarnedRestPassesRef.current
    ) {
      playGentleChime('complete');
      pushToast('🛡️ +1 Rest Pass câștigat! (7 zile consecutive)', 'citadel', 'upgrade');
    }
    prevEarnedRestPassesRef.current = streakStatus.earnedRestPassesTotal;
  }, [loaded, streakStatus.earnedRestPassesTotal, pushToast]);

  const dismissLevelUpBanner = useCallback(() => {
    if (levelUpTimerRef.current) {
      window.clearTimeout(levelUpTimerRef.current);
      levelUpTimerRef.current = null;
    }
    setLevelUpBanner(null);
  }, []);

  // Auto-log missed past days (between first main workout and yesterday) as automatic Rest Days
  // so away / unopened days are tracked as recovery while the session queue stays paused at #X!
  useEffect(() => {
    if (!loaded) return;
    const prog = resolveWorkoutProgramState(state.profile.workoutProgramState);
    const missing = computeMissingAutoRestDays(state.workouts, prog, todayISO, daysBetweenISO, addDaysISO);
    if (missing.length === 0) return;

    const nowIso = new Date().toISOString();
    const mergedRest = Array.from(new Set([...prog.restDaysLogged, ...missing])).sort();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        workoutProgramState: {
          ...resolveWorkoutProgramState(prev.profile.workoutProgramState),
          restDaysLogged: mergedRest,
        },
        updatedAt: nowIso,
      },
      lastUpdatedAt: nowIso,
    }));
  }, [loaded, todayISO, state.workouts, state.profile.workoutProgramState]);

  // Trigger joyful standalone Player Level-Up banner + chime whenever playerLevel increases
  useEffect(() => {
    if (!loaded) return;
    if (prevPlayerLevelRef.current !== null && playerLevel.level > prevPlayerLevelRef.current) {
      setLevelUpBanner({ level: playerLevel.level, rankTitle: playerLevel.rankTitle });
      playGentleChime('complete');
      pushToast(`★ LEVEL UP! Nivelul ${playerLevel.level} (${playerLevel.rankTitle})`, 'citadel', 'upgrade');
      if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
      levelUpTimerRef.current = window.setTimeout(() => {
        setLevelUpBanner(null);
        levelUpTimerRef.current = null;
      }, 4600);
    }
    prevPlayerLevelRef.current = playerLevel.level;
  }, [loaded, playerLevel.level, playerLevel.rankTitle, pushToast]);

  // Keep prevLevelsRef updated without polluting personal timeline with legacy city-building level-ups
  useEffect(() => {
    if (!loaded) return;
    prevLevelsRef.current = {
      citadel: city.buildings.citadel.level,
      library: city.buildings.library.level,
      barracks: city.buildings.barracks.level,
      guild: city.buildings.guild.level,
      apothecary: city.buildings.apothecary.level,
      clocktower: city.buildings.clocktower.level,
      chronicle: city.buildings.chronicle.level,
    };
  }, [city.buildings, loaded]);

  const getLogForDate = useCallback(
    (date: string): DailyLog => state.dailyLogs[date] || createDefaultDailyLog(date),
    [state.dailyLogs]
  );

  const todayLog = useMemo(() => getLogForDate(todayISO), [getLogForDate, todayISO]);
  const activeLog = useMemo(() => getLogForDate(activeDate), [getLogForDate, activeDate]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch, updatedAt: nowIso },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const togglePrepChecklist = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        prepChecklist: {
          ...prev.profile.prepChecklist,
          [id]: !prev.profile.prepChecklist[id],
        },
        updatedAt: nowIso,
      },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const togglePhotoPlanItem = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        photoPlanChecklist: {
          ...prev.profile.photoPlanChecklist,
          [id]: !prev.profile.photoPlanChecklist[id],
        },
        updatedAt: nowIso,
      },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const toggleShoppingItem = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        shoppingChecked: {
          ...prev.profile.shoppingChecked,
          [id]: !prev.profile.shoppingChecked[id],
        },
        updatedAt: nowIso,
      },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const resetShoppingList = useCallback(() => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, shoppingChecked: {}, updatedAt: nowIso },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const toggleMealPrepItem = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        mealPrepChecked: {
          ...prev.profile.mealPrepChecked,
          [id]: !prev.profile.mealPrepChecked[id],
        },
        updatedAt: nowIso,
      },
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const updateNutritionBatchPrefs = useCallback(
    (patch: Partial<NutritionBatchPreferences>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
          servingsMultiplier: 1,
          checkedShoppingItemsByTrip: {},
          selectedWeekOverride: null,
          supplementsCheckedByDate: {},
          cookedTrips: {},
          cookedStepsByTrip: {},
        };
        return {
          ...prev,
          profile: {
            ...prev.profile,
            nutritionBatchPrefs: {
              ...cur,
              ...patch,
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    []
  );

  const toggleTripShoppingItem = useCallback((tripKey: string, itemId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
        servingsMultiplier: 1,
        checkedShoppingItemsByTrip: {},
        selectedWeekOverride: null,
        supplementsCheckedByDate: {},
        cookedTrips: {},
        cookedStepsByTrip: {},
      };
      const list = cur.checkedShoppingItemsByTrip[tripKey] || [];
      const exists = list.includes(itemId);
      const nextList = exists ? list.filter((x) => x !== itemId) : [...list, itemId];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          nutritionBatchPrefs: {
            ...cur,
            checkedShoppingItemsByTrip: {
              ...cur.checkedShoppingItemsByTrip,
              [tripKey]: nextList,
            },
          },
          updatedAt: nowIso,
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const resetTripShoppingItems = useCallback((tripKey: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
        servingsMultiplier: 1,
        checkedShoppingItemsByTrip: {},
        selectedWeekOverride: null,
        supplementsCheckedByDate: {},
        cookedTrips: {},
        cookedStepsByTrip: {},
      };
      const nextMap = { ...cur.checkedShoppingItemsByTrip };
      delete nextMap[tripKey];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          nutritionBatchPrefs: {
            ...cur,
            checkedShoppingItemsByTrip: nextMap,
          },
          updatedAt: nowIso,
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const toggleDailySupplements2027 = useCallback(
    (date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      const curSup = stateRef.current.profile.nutritionBatchPrefs?.supplementsCheckedByDate?.[date];
      const willBeChecked = !curSup;
      setState((prev) => {
        const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
          servingsMultiplier: 1,
          checkedShoppingItemsByTrip: {},
          selectedWeekOverride: null,
          supplementsCheckedByDate: {},
          cookedTrips: {},
          cookedStepsByTrip: {},
        };
        const supMap = cur.supplementsCheckedByDate || {};
        const nextVal = !supMap[date];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            nutritionBatchPrefs: {
              ...cur,
              supplementsCheckedByDate: {
                ...supMap,
                [date]: nextVal,
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
      if (willBeChecked) {
        pushToast('+10 XP · Proteină 22g + Creatină 2.4g ✓', 'apothecary', 'wood');
      }
    },
    [guardFutureWrite, pushToast]
  );

  const toggleCookedTrip = useCallback(
    (tripKey: string) => {
      const nowIso = new Date().toISOString();
      const curCooked = stateRef.current.profile.nutritionBatchPrefs?.cookedTrips?.[tripKey];
      const willBeCooked = !curCooked;
      setState((prev) => {
        const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
          servingsMultiplier: 1,
          checkedShoppingItemsByTrip: {},
          selectedWeekOverride: null,
          supplementsCheckedByDate: {},
          cookedTrips: {},
          cookedStepsByTrip: {},
        };
        const cooked = cur.cookedTrips || {};
        const nextVal = !cooked[tripKey];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            nutritionBatchPrefs: {
              ...cur,
              cookedTrips: {
                ...cooked,
                [tripKey]: nextVal,
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
      if (willBeCooked) {
        pushToast('+25 XP · Lot Batch Cooking finalizat ✓', 'apothecary', 'wood');
      }
    },
    [pushToast]
  );

  const toggleCookedStep = useCallback((tripKey: string, stepId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const cur: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
        servingsMultiplier: 1,
        checkedShoppingItemsByTrip: {},
        selectedWeekOverride: null,
        supplementsCheckedByDate: {},
        cookedTrips: {},
        cookedStepsByTrip: {},
      };
      const map = cur.cookedStepsByTrip || {};
      const list = map[tripKey] || [];
      const exists = list.includes(stepId);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          nutritionBatchPrefs: {
            ...cur,
            cookedStepsByTrip: {
              ...map,
              [tripKey]: exists ? list.filter((x) => x !== stepId) : [...list, stepId],
            },
          },
          updatedAt: nowIso,
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const replaceFullState = useCallback(
    (next: CronicaState) => {
      prevLevelsRef.current = null;
      const stamped = { ...next, lastUpdatedAt: new Date().toISOString() };
      skipNextOutboxRef.current = true;
      setState(stamped);
      enqueueFullStateSnapshot(stamped)
        .then(() => refreshDiagnostics())
        .catch(() => {});
      pushToast('Date restaurate & pregătite pentru sync!', 'citadel', 'upgrade');
    },
    [pushToast, refreshDiagnostics]
  );

  // Pure helper: whenever any indirect or direct action validates a day with an active Rest Pass, auto-refund it!
  const applyRestPassAutoRefund = useCallback((log: DailyLog): { log: DailyLog; refunded: boolean } => {
    if (log.restPassUsed && !log.vacationMode && isDaySuccessful(log)) {
      return { log: { ...log, restPassUsed: false }, refunded: true };
    }
    return { log, refunded: false };
  }, []);

  const updateDailyLog = useCallback((patch: Partial<DailyLog>, date = getTodayISO()) => {
    if (guardFutureWrite(date)) return;
    const nowIso = new Date().toISOString();
    const curLog = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
    const previewRefunded = applyRestPassAutoRefund({ ...curLog, ...patch, updatedAt: nowIso }).refunded;
    setState((prev) => {
      const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
      const { log: nextLog } = applyRestPassAutoRefund({
        ...existing,
        ...patch,
        updatedAt: nowIso,
      });
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: nextLog,
        },
        lastUpdatedAt: nowIso,
      };
    });
    if (previewRefunded) {
      pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
    }
  }, [guardFutureWrite, applyRestPassAutoRefund, pushToast]);

  // --- v13.0 MAKE TIME (DAILY HIGHLIGHT + MONDAY WEEKLY OBJECTIVES) ---
  // Allow planning current week AND next week (so Sunday evening planning for Monday works seamlessly!)
  const guardFutureWeekWrite = useCallback(
    (weekStartISO: string): boolean => {
      const currentWeekStart = getWeekStartISO(todayRef.current);
      const nextWeekStart = addDaysISO(currentWeekStart, 7);
      if (weekStartISO > nextWeekStart) {
        pushToast('Poți planifica săptămâna curentă sau săptămâna următoare', undefined, 'scrolls');
        return true;
      }
      return false;
    },
    [pushToast]
  );

  const setDailyHighlight = useCallback(
    (
      input: {
        title: string;
        reason: MakeTimeReason;
        plannedMin?: number;
        linkedWeeklyGoalId?: string;
        laserNote?: string;
      },
      date = getTodayISO()
    ) => {
      if (guardFutureWrite(date)) return;
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const prevHl = existing.highlight;
        const nextHl: DailyHighlight = {
          title: trimmed,
          reason: input.reason,
          plannedMin: input.plannedMin ?? prevHl?.plannedMin ?? 60,
          linkedWeeklyGoalId: input.linkedWeeklyGoalId,
          laserNote: input.laserNote !== undefined ? input.laserNote.trim() || undefined : prevHl?.laserNote,
          done: prevHl ? prevHl.done : false,
          completedAt: prevHl?.completedAt,
          reflection: prevHl?.reflection,
          updatedAt: nowIso,
        };
        const ev = makeActivityEvent({
          category: 'deep_work',
          action: 'highlight_set',
          label: `Highlight ales: ${trimmed}`,
          date,
          xpDelta: 0,
          meta: { reason: input.reason },
          nowIso,
        });
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              highlight: nextHl,
              updatedAt: nowIso,
            },
          },
          activityEvents: [ev, ...(prev.activityEvents || [])].slice(0, 6000),
          lastUpdatedAt: nowIso,
        };
      });
      playGentleChime('step');
      pushToast('★ Highlight-ul zilei salvat!', 'guild', 'gold');
    },
    [guardFutureWrite, pushToast]
  );

  const toggleDailyHighlightDone = useCallback(
    (date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      let becameDone = false;
      setState((prev) => {
        const existing = prev.dailyLogs[date];
        if (!existing?.highlight) return prev;
        becameDone = !existing.highlight.done;
        const nextHl: DailyHighlight = {
          ...existing.highlight,
          done: becameDone,
          completedAt: becameDone ? nowIso : undefined,
          updatedAt: nowIso,
        };
        const nextEvents = becameDone
          ? [
              makeActivityEvent({
                category: 'deep_work',
                action: 'highlight_done',
                label: `Highlight finalizat: ${existing.highlight.title}`,
                date,
                xpDelta: 40,
                meta: { reason: existing.highlight.reason },
                nowIso,
              }),
              ...(prev.activityEvents || []),
            ].slice(0, 6000)
          : prev.activityEvents || [];
        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          highlight: nextHl,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          activityEvents: nextEvents,
          lastUpdatedAt: nowIso,
        };
      });
      if (becameDone) {
        playGentleChime('complete');
        pushToast('★ Highlight-ul zilei finalizat! (+40 XP)', 'guild', 'gold');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const updateDailyHighlightReflection = useCallback(
    (reflection: string, date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const existing = prev.dailyLogs[date];
        if (!existing?.highlight) return prev;
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              highlight: {
                ...existing.highlight,
                reflection: reflection.trim() || undefined,
                updatedAt: nowIso,
              },
              updatedAt: nowIso,
            },
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    [guardFutureWrite]
  );

  const clearDailyHighlight = useCallback(
    (date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const existing = prev.dailyLogs[date];
        if (!existing?.highlight) return prev;
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              highlight: undefined,
              updatedAt: nowIso,
            },
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    [guardFutureWrite]
  );

  const addWeeklyObjective = useCallback(
    (title: string, weekStartISO: string) => {
      if (guardFutureWeekWrite(weekStartISO)) return;
      const trimmed = title.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const mt: MakeTimeState = resolveMakeTimeState(prev.profile.makeTimeState);
        const existingPlan: WeeklyFocusPlan = mt.weeklyPlans[weekStartISO] || {
          weekStartISO,
          objectives: [],
          updatedAt: nowIso,
        };
        const newObj: WeeklyObjective = {
          id: uid('wobj'),
          title: trimmed,
          done: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          profile: {
            ...prev.profile,
            makeTimeState: {
              weeklyPlans: {
                ...mt.weeklyPlans,
                [weekStartISO]: {
                  ...existingPlan,
                  objectives: [...existingPlan.objectives, newObj],
                  updatedAt: nowIso,
                },
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
      playGentleChime('step');
    },
    [guardFutureWeekWrite]
  );

  const toggleWeeklyObjective = useCallback(
    (weekStartISO: string, objectiveId: string) => {
      if (guardFutureWeekWrite(weekStartISO)) return;
      const nowIso = new Date().toISOString();
      let becameDone = false;
      let doneTitle = '';
      setState((prev) => {
        const mt = resolveMakeTimeState(prev.profile.makeTimeState);
        const existingPlan = mt.weeklyPlans[weekStartISO];
        if (!existingPlan) return prev;
        const objectives = existingPlan.objectives.map((o) => {
          if (o.id !== objectiveId) return o;
          becameDone = !o.done;
          doneTitle = o.title;
          return {
            ...o,
            done: becameDone,
            completedAt: becameDone ? nowIso : undefined,
            updatedAt: nowIso,
          };
        });
        const nextEvents = becameDone
          ? [
              makeActivityEvent({
                category: 'deep_work',
                action: 'weekly_objective_done',
                label: `Obiectiv săptămânal bifat: ${doneTitle}`,
                date: todayRef.current,
                xpDelta: 25,
                meta: { weekStartISO },
                nowIso,
              }),
              ...(prev.activityEvents || []),
            ].slice(0, 6000)
          : prev.activityEvents || [];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            makeTimeState: {
              weeklyPlans: {
                ...mt.weeklyPlans,
                [weekStartISO]: {
                  ...existingPlan,
                  objectives,
                  updatedAt: nowIso,
                },
              },
            },
            updatedAt: nowIso,
          },
          activityEvents: nextEvents,
          lastUpdatedAt: nowIso,
        };
      });
      if (becameDone) {
        playGentleChime('complete');
        pushToast('Obiectiv săptămânal finalizat ✓ (+25 XP)', 'guild', 'gold');
      }
    },
    [guardFutureWeekWrite, pushToast]
  );

  const updateWeeklyObjective = useCallback(
    (weekStartISO: string, objectiveId: string, title: string) => {
      if (guardFutureWeekWrite(weekStartISO)) return;
      const trimmed = title.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const mt = resolveMakeTimeState(prev.profile.makeTimeState);
        const existingPlan = mt.weeklyPlans[weekStartISO];
        if (!existingPlan) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            makeTimeState: {
              weeklyPlans: {
                ...mt.weeklyPlans,
                [weekStartISO]: {
                  ...existingPlan,
                  objectives: existingPlan.objectives.map((o) =>
                    o.id === objectiveId ? { ...o, title: trimmed, updatedAt: nowIso } : o
                  ),
                  updatedAt: nowIso,
                },
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    [guardFutureWeekWrite]
  );

  const deleteWeeklyObjective = useCallback(
    (weekStartISO: string, objectiveId: string) => {
      if (guardFutureWeekWrite(weekStartISO)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const mt = resolveMakeTimeState(prev.profile.makeTimeState);
        const existingPlan = mt.weeklyPlans[weekStartISO];
        if (!existingPlan) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            makeTimeState: {
              weeklyPlans: {
                ...mt.weeklyPlans,
                [weekStartISO]: {
                  ...existingPlan,
                  objectives: existingPlan.objectives.filter((o) => o.id !== objectiveId),
                  updatedAt: nowIso,
                },
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    [guardFutureWeekWrite]
  );

  const setWeeklyPlanMeta = useCallback(
    (weekStartISO: string, patch: { theme?: string; weeklyReview?: string }) => {
      if (guardFutureWeekWrite(weekStartISO)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const mt = resolveMakeTimeState(prev.profile.makeTimeState);
        const existingPlan: WeeklyFocusPlan = mt.weeklyPlans[weekStartISO] || {
          weekStartISO,
          objectives: [],
          updatedAt: nowIso,
        };
        return {
          ...prev,
          profile: {
            ...prev.profile,
            makeTimeState: {
              weeklyPlans: {
                ...mt.weeklyPlans,
                [weekStartISO]: {
                  ...existingPlan,
                  ...(patch.theme !== undefined ? { theme: patch.theme.trim() || undefined } : {}),
                  ...(patch.weeklyReview !== undefined
                    ? { weeklyReview: patch.weeklyReview.trim() || undefined }
                    : {}),
                  updatedAt: nowIso,
                },
              },
            },
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
    },
    [guardFutureWeekWrite]
  );

  const toggleHabit = useCallback(
    (habitId: HabitId, date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      const mapReward: Record<HabitId, { label: string; b: BuildingId; t: FloatingToast['tone']; xp: number }> = {
        water_morning: { label: '+10 XP · 500 ml apă dimineața', b: 'apothecary', t: 'wood', xp: 10 },
        back_routine: { label: '+25 XP · Rutină spate completă', b: 'barracks', t: 'stone', xp: 25 },
        airplane_morning: { label: '+15 XP · Dimineață fără telefon', b: 'clocktower', t: 'wood', xp: 15 },
        menu_respected: { label: '+25 XP · Meniu LDL respectat', b: 'apothecary', t: 'wood', xp: 25 },
        no_junk: { label: '+25 XP · Zero junk food', b: 'apothecary', t: 'wood', xp: 25 },
        water_full: { label: '+15 XP · Țintă 2.25 L lichide atinsă!', b: 'apothecary', t: 'wood', xp: 15 },
        workout_cardio: { label: '+35 XP · Antrenament finalizat', b: 'barracks', t: 'stone', xp: 35 },
        deep_work: { label: '+40 XP · 3 ore de lucru complet', b: 'guild', t: 'gold', xp: 40 },
        phone_away_evening: { label: '+15 XP · Detox seară activ', b: 'clocktower', t: 'wood', xp: 15 },
        evening_skincare: { label: '+12 XP · Rutină îngrijire seară', b: 'clocktower', t: 'wood', xp: 12 },
        reading_15min: { label: '+20 XP · Lectură de seară', b: 'library', t: 'scrolls', xp: 20 },
      };

      const curExisting = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
      const willBeChecked = !curExisting.habits[habitId];
      const previewLog: DailyLog = {
        ...curExisting,
        habits: { ...curExisting.habits, [habitId]: willBeChecked },
        updatedAt: nowIso,
      };
      const willRefund = applyRestPassAutoRefund(previewLog).refunded;

      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const nextVal = !existing.habits[habitId];
        const nextWater =
          habitId === 'water_morning' && nextVal && existing.waterMl < 500
            ? 500
            : habitId === 'water_full' && nextVal && existing.waterMl < 2250
              ? 2250
              : existing.waterMl;

        let nextEvents = prev.activityEvents || [];
        if (nextVal) {
          const r = mapReward[habitId];
          nextEvents = prependEvent(
            nextEvents,
            makeActivityEvent({
              category: 'habit',
              action: `habit_${habitId}`,
              label: r.label,
              date,
              valueNum: 1,
              unit: 'obicei',
              xpDelta: r.xp,
              meta: { habitId },
              nowIso,
            })
          );
        }

        const { log: updatedLog } = applyRestPassAutoRefund({
          ...existing,
          waterMl: nextWater,
          habits: {
            ...existing.habits,
            [habitId]: nextVal,
          },
          updatedAt: nowIso,
        });

        return {
          ...prev,
          activityEvents: nextEvents,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: updatedLog,
          },
          lastUpdatedAt: nowIso,
        };
      });

      if (willBeChecked) {
        const r = mapReward[habitId];
        pushToast(r.label, r.b, r.t);
      }
      if (willRefund) {
        pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const setPlanMode = useCallback(
    (mode: 'A' | 'B', date = getTodayISO()) => {
      updateDailyLog({ planMode: mode, vacationMode: false }, date);
    },
    [updateDailyLog]
  );

  const toggleVacationMode = useCallback(
    (date = getTodayISO()) => {
      const nowIso = new Date().toISOString();
      const willBeVacation = !stateRef.current.dailyLogs[date]?.vacationMode;
      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const nextVal = !existing.vacationMode;
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              vacationMode: nextVal,
              restPassUsed: nextVal ? false : existing.restPassUsed,
              updatedAt: nowIso,
            },
          },
        };
      });
      pushToast(
        willBeVacation
          ? 'Mod concediu activ · streak și statistici protejate'
          : 'Mod concediu dezactivat',
        'citadel',
        'wood'
      );
    },
    [pushToast]
  );

  const setVacationRange = useCallback(
    (startDate: string, endDate: string, active = true) => {
      if (!startDate || !endDate) return;
      const from = startDate <= endDate ? startDate : endDate;
      const to = startDate <= endDate ? endDate : startDate;
      const span = Math.min(60, Math.max(0, daysBetweenISO(from, to)));
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const nextLogs = { ...prev.dailyLogs };
        for (let i = 0; i <= span; i++) {
          const d = addDaysISO(from, i);
          const existing = nextLogs[d] || createDefaultDailyLog(d);
          nextLogs[d] = {
            ...existing,
            vacationMode: active,
            restPassUsed: active ? false : existing.restPassUsed,
            updatedAt: nowIso,
          };
        }
        return {
          ...prev,
          dailyLogs: nextLogs,
        };
      });

      const daysCount = span + 1;
      pushToast(
        active
          ? `Concediu salvat: ${daysCount} ${daysCount === 1 ? 'zi' : 'zile'} protejate`
          : `Concediu anulat pentru ${daysCount} ${daysCount === 1 ? 'zi' : 'zile'}`,
        'citadel',
        'wood'
      );
    },
    [pushToast]
  );

  const toggleRestPass = useCallback(
    (date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      let toastMsg: { text: string; tone: FloatingToast['tone'] } | null = null;
      let playedSound: 'complete' | 'step' | null = null;

      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        if (existing.restPassUsed) {
          toastMsg = { text: 'Rest Pass anulat — returnat în inventar 🛡️', tone: 'scrolls' };
          playedSound = 'step';
          return {
            ...prev,
            dailyLogs: {
              ...prev.dailyLogs,
              [date]: {
                ...existing,
                restPassUsed: false,
                updatedAt: nowIso,
              },
            },
            lastUpdatedAt: nowIso,
          };
        }

        const check = canSpendRestPassOnDate(prev, date, todayRef.current);
        if (!check.allowed) {
          toastMsg = { text: check.reason || 'Nu ai un Rest Pass disponibil.', tone: 'scrolls' };
          return prev;
        }

        toastMsg = {
          text:
            date === todayRef.current
              ? '🛡️ Rest Pass activat azi — streak-ul tău supraviețuiește intact!'
              : '🛡️ Streak salvat cu 1 Rest Pass — seria ta continuă!',
          tone: 'upgrade',
        };
        playedSound = 'complete';
        const ev = makeActivityEvent({
          category: 'habit',
          action: 'rest_pass_used',
          label: `Rest Pass folosit pentru ${date}`,
          date,
          xpDelta: 0,
          nowIso,
        });
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...existing,
              restPassUsed: true,
              vacationMode: false,
              updatedAt: nowIso,
            },
          },
          activityEvents: prependEvent(prev.activityEvents || [], ev),
          lastUpdatedAt: nowIso,
        };
      });

      if (playedSound) playGentleChime(playedSound);
      if (toastMsg) {
        const msg = toastMsg as { text: string; tone: FloatingToast['tone'] };
        pushToast(msg.text, 'citadel', msg.tone);
      }
    },
    [guardFutureWrite, pushToast]
  );

  const addWater = useCallback(
    (deltaMl: number, date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      const curLog = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
      const previewNextMl = Math.max(0, Math.min(6000, (curLog.waterMl || 0) + deltaMl));
      const previewHabits = { ...curLog.habits };
      if (previewNextMl >= 500) previewHabits.water_morning = true;
      else if (deltaMl < 0 && curLog.waterMl >= 500) previewHabits.water_morning = false;
      if (previewNextMl >= 2250) previewHabits.water_full = true;
      else if (deltaMl < 0 && curLog.waterMl >= 2250) previewHabits.water_full = false;
      const willRefund = applyRestPassAutoRefund({ ...curLog, waterMl: previewNextMl, habits: previewHabits }).refunded;

      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const nextMl = Math.max(0, Math.min(6000, (existing.waterMl || 0) + deltaMl));
        const nextHabits = { ...existing.habits };
        if (nextMl >= 500) nextHabits.water_morning = true;
        else if (deltaMl < 0 && existing.waterMl >= 500) nextHabits.water_morning = false;
        if (nextMl >= 2250) nextHabits.water_full = true;
        else if (deltaMl < 0 && existing.waterMl >= 2250) nextHabits.water_full = false;
        let nextEvents = prev.activityEvents || [];
        if (deltaMl > 0) {
          nextEvents = prependEvent(
            nextEvents,
            makeActivityEvent({
              category: 'water',
              action: 'water_added',
              label: `+${deltaMl} ml apă (total ${(nextMl / 1000).toFixed(2)} L)`,
              date,
              valueNum: deltaMl,
              unit: 'ml',
              xpDelta: Math.round((deltaMl / 1000) * 7),
              nowIso,
            })
          );
        }
        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          waterMl: nextMl,
          habits: nextHabits,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          activityEvents: nextEvents,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });

      if (deltaMl > 0) {
        pushToast(`+${deltaMl} ml apă (${(previewNextMl / 1000).toFixed(2)} L)`, 'apothecary', 'wood');
      }
      if (willRefund) {
        pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const setWaterMl = useCallback(
    (targetMl: number, date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const clamped = Math.max(0, Math.min(6000, Math.round(targetMl)));
      const nowIso = new Date().toISOString();
      const curLog = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
      const previewDelta = clamped - (curLog.waterMl || 0);
      const previewHabits = {
        ...curLog.habits,
        water_morning: clamped >= 500,
        water_full: clamped >= 2250,
      };
      const willRefund = applyRestPassAutoRefund({ ...curLog, waterMl: clamped, habits: previewHabits }).refunded;

      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const delta = clamped - (existing.waterMl || 0);
        const nextHabits = { ...existing.habits };
        if (clamped >= 500) nextHabits.water_morning = true;
        else nextHabits.water_morning = false;
        if (clamped >= 2250) nextHabits.water_full = true;
        else nextHabits.water_full = false;
        let nextEvents = prev.activityEvents || [];
        if (delta > 0) {
          nextEvents = prependEvent(
            nextEvents,
            makeActivityEvent({
              category: 'water',
              action: 'water_set',
              label: `Apă înregistrată: ${(clamped / 1000).toFixed(2)} L`,
              date,
              valueNum: delta,
              unit: 'ml',
              xpDelta: Math.round((delta / 1000) * 7),
              nowIso,
            })
          );
        }
        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          waterMl: clamped,
          habits: nextHabits,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          activityEvents: nextEvents,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });

      if (previewDelta > 0) {
        pushToast(`Apă setată la ${(clamped / 1000).toFixed(2)} L`, 'apothecary', 'wood');
      }
      if (willRefund) {
        pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const toggleGregerItem = useCallback((itemId: string, date = getTodayISO()) => {
    if (guardFutureWrite(date)) return;
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
      const list = existing.gregerItems || [];
      const next = list.includes(itemId) ? list.filter((i) => i !== itemId) : [...list, itemId];
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: { ...existing, gregerItems: next, updatedAt: nowIso },
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const toggleMealCompleted = useCallback(
    (mealId: string, date = getTodayISO(), mealNutrition?: LoggedMealNutrition) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const list = existing.mealsCompleted || [];
        const isRemoving = list.includes(mealId);
        const next = isRemoving ? list.filter((i) => i !== mealId) : [...list, mealId];
        const nextHabits = { ...existing.habits };
        if (next.length >= 3) nextHabits.menu_respected = true;

        // Maintain exact per-meal nutritional snapshot & recalculate daily macro totals
        const nextNutritionMap: Record<string, LoggedMealNutrition> = {
          ...(existing.mealsNutritionLog || {}),
        };
        // Backfill any previously checked meals from fixed plan
        for (const k of next) {
          if (!nextNutritionMap[k] && k !== mealId) {
            const backfilled = resolveMealNutritionForKey(k, date);
            if (backfilled) nextNutritionMap[k] = backfilled;
          }
        }

        let addedEntry: LoggedMealNutrition | null = null;
        if (isRemoving) {
          delete nextNutritionMap[mealId];
        } else {
          const resolved = mealNutrition || resolveMealNutritionForKey(mealId, date);
          if (resolved) {
            addedEntry = { ...resolved, loggedAt: nowIso };
            nextNutritionMap[mealId] = addedEntry;
          }
        }

        const allEntries = Object.values(nextNutritionMap);
        const hasNut = allEntries.length > 0;
        const sumKcal = hasNut ? Math.round(allEntries.reduce((s, m) => s + m.kcal, 0)) : undefined;
        const sumProt = hasNut
          ? Math.round(allEntries.reduce((s, m) => s + m.proteina, 0))
          : undefined;
        const sumCarbs = hasNut
          ? Math.round(allEntries.reduce((s, m) => s + m.carbohidrati, 0))
          : undefined;
        const sumFat = hasNut
          ? Math.round(allEntries.reduce((s, m) => s + m.grasimiTotale, 0) * 10) / 10
          : undefined;
        const sumSat = hasNut
          ? Math.round(allEntries.reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10
          : undefined;
        const sumFiber = hasNut
          ? Math.round(allEntries.reduce((s, m) => s + m.fibre, 0) * 10) / 10
          : undefined;

        let nextEvents = prev.activityEvents || [];
        if (addedEntry) {
          nextEvents = prependEvent(
            nextEvents,
            makeActivityEvent({
              category: 'nutrition',
              action: 'meal_logged',
              label: `${addedEntry.slotLabel} — ${addedEntry.title} (${addedEntry.kcal} kcal · ${addedEntry.proteina}g P)`,
              date,
              valueNum: addedEntry.kcal,
              unit: 'kcal',
              xpDelta: 8,
              meta: {
                mealId: addedEntry.mealId,
                proteina: addedEntry.proteina,
                carbohidrati: addedEntry.carbohidrati,
                grasimiTotale: addedEntry.grasimiTotale,
                grasimiSaturate: addedEntry.grasimiSaturate,
                fibre: addedEntry.fibre,
              },
              nowIso,
            })
          );
        }

        // Auto-sync daily supplements pill when completing Gustare (which already contains Shake proteic + Creatină!)
        let nextProfile = prev.profile;
        if (!isRemoving && mealId === 'nut_gustare') {
          const curBatch: NutritionBatchPreferences = prev.profile.nutritionBatchPrefs || {
            servingsMultiplier: 1,
            checkedShoppingItemsByTrip: {},
            selectedWeekOverride: null,
            supplementsCheckedByDate: {},
            cookedTrips: {},
            cookedStepsByTrip: {},
          };
          if (!curBatch.supplementsCheckedByDate?.[date]) {
            nextProfile = {
              ...prev.profile,
              nutritionBatchPrefs: {
                ...curBatch,
                supplementsCheckedByDate: {
                  ...(curBatch.supplementsCheckedByDate || {}),
                  [date]: true,
                },
              },
              updatedAt: nowIso,
            };
          }
        }

        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          mealsCompleted: next,
          mealsNutritionLog: hasNut ? nextNutritionMap : undefined,
          caloriesEst: sumKcal,
          proteinGrams: sumProt,
          carbsGrams: sumCarbs,
          fatGrams: sumFat,
          saturatedFatGrams: sumSat,
          fiberGrams: sumFiber,
          habits: nextHabits,
          updatedAt: nowIso,
        });

        return {
          ...prev,
          profile: nextProfile,
          activityEvents: nextEvents,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });

      const curLog = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
      const wasChecked = (curLog.mealsCompleted || []).includes(mealId);
      if (!wasChecked) {
        const resolved = mealNutrition || resolveMealNutritionForKey(mealId, date);
        if (resolved) {
          pushToast(
            `${resolved.slotLabel}: +${resolved.kcal} kcal · ${resolved.proteina}g P`,
            'apothecary',
            'wood'
          );
        }
        const nextCount = (curLog.mealsCompleted || []).length + 1;
        const nextHabitsPreview = {
          ...curLog.habits,
          ...(nextCount >= 3 ? { menu_respected: true } : {}),
        };
        if (applyRestPassAutoRefund({ ...curLog, habits: nextHabitsPreview }).refunded) {
          pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
        }
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const logCustomMeal = useCallback(
    (
      entry: {
        title: string;
        targetSlotKey: 'extra' | 'nut_mic_dejun' | 'nut_pranz' | 'nut_gustare' | 'nut_cina';
        kcal: number;
        proteina: number;
        carbohidrati: number;
        grasimiTotale: number;
        grasimiSaturate: number;
        fibre: number;
        existingEntryKey?: string;
      },
      date = getTodayISO()
    ) => {
      if (guardFutureWrite(date)) return;
      const cleanTitle = entry.title.trim();
      if (!cleanTitle) return;
      const nowIso = new Date().toISOString();

      const slotNames: Record<string, string> = {
        nut_mic_dejun: 'Mic Dejun',
        nut_pranz: 'Prânz',
        nut_gustare: 'Gustare',
        nut_cina: 'Cină',
      };

      const isReplace = entry.targetSlotKey !== 'extra';
      const entryKey = isReplace
        ? entry.targetSlotKey
        : entry.existingEntryKey || uid('custom_meal');
      const isEditingExtra = Boolean(!isReplace && entry.existingEntryKey);
      const slotLabel = isReplace ? `${slotNames[entry.targetSlotKey] || 'Masă'} (înlocuit)` : 'Masă în plus';

      const mealObj: LoggedMealNutrition = {
        mealId: entryKey,
        title: cleanTitle,
        slotLabel,
        kcal: Math.max(0, Math.round(entry.kcal || 0)),
        proteina: Math.max(0, Math.round((entry.proteina || 0) * 10) / 10),
        carbohidrati: Math.max(0, Math.round((entry.carbohidrati || 0) * 10) / 10),
        grasimiTotale: Math.max(0, Math.round((entry.grasimiTotale || 0) * 10) / 10),
        grasimiSaturate: Math.max(0, Math.round((entry.grasimiSaturate || 0) * 10) / 10),
        fibre: Math.max(0, Math.round((entry.fibre || 0) * 10) / 10),
        loggedAt: nowIso,
        isCustom: true,
        replacesSlotKey: isReplace ? entry.targetSlotKey : undefined,
      };

      // Pre-compute saturated fat impact outside setState so toast fires cleanly once
      const curLog = stateRef.current.dailyLogs[date] || createDefaultDailyLog(date);
      const previewMap: Record<string, LoggedMealNutrition> = {
        ...(curLog.mealsNutritionLog || {}),
        [entryKey]: mealObj,
      };
      const previewSat = Math.round(Object.values(previewMap).reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10;
      const previewCompleted =
        isReplace && !(curLog.mealsCompleted || []).includes(entryKey)
          ? [...(curLog.mealsCompleted || []), entryKey]
          : curLog.mealsCompleted || [];
      const previewHabits = {
        ...curLog.habits,
        ...(previewCompleted.length >= 3 && previewSat <= 18 ? { menu_respected: true } : {}),
      };
      const willRefund = applyRestPassAutoRefund({ ...curLog, habits: previewHabits }).refunded;

      setState((prev) => {
        const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const curCompleted = existing.mealsCompleted || [];
        const nextCompleted =
          isReplace && !curCompleted.includes(entryKey)
            ? [...curCompleted, entryKey]
            : curCompleted;

        const nextNutritionMap: Record<string, LoggedMealNutrition> = {
          ...(existing.mealsNutritionLog || {}),
        };
        for (const k of nextCompleted) {
          if (!nextNutritionMap[k] && k !== entryKey) {
            const backfilled = resolveMealNutritionForKey(k, date);
            if (backfilled) nextNutritionMap[k] = backfilled;
          }
        }
        nextNutritionMap[entryKey] = mealObj;

        const allEntries = Object.values(nextNutritionMap);
        const sumKcal = Math.round(allEntries.reduce((s, m) => s + m.kcal, 0));
        const sumProt = Math.round(allEntries.reduce((s, m) => s + m.proteina, 0));
        const sumCarbs = Math.round(allEntries.reduce((s, m) => s + m.carbohidrati, 0));
        const sumFat = Math.round(allEntries.reduce((s, m) => s + m.grasimiTotale, 0) * 10) / 10;
        const sumSat = Math.round(allEntries.reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10;
        const sumFiber = Math.round(allEntries.reduce((s, m) => s + m.fibre, 0) * 10) / 10;

        // Honest LDL check: only auto-tick menu_respected if total saturated fat stays within <=18g!
        const nextHabits = { ...existing.habits };
        if (nextCompleted.length >= 3 && sumSat <= 18) nextHabits.menu_respected = true;

        const ev = makeActivityEvent({
          category: 'nutrition',
          action: isReplace ? 'meal_replaced_custom' : 'meal_extra_custom',
          label: `${slotLabel} — ${mealObj.title} (${mealObj.kcal} kcal · ${mealObj.proteina}g P)`,
          date,
          valueNum: mealObj.kcal,
          unit: 'kcal',
          xpDelta: isEditingExtra ? 0 : 6,
          meta: {
            mealId: mealObj.mealId,
            proteina: mealObj.proteina,
            carbohidrati: mealObj.carbohidrati,
            grasimiTotale: mealObj.grasimiTotale,
            grasimiSaturate: mealObj.grasimiSaturate,
            fibre: mealObj.fibre,
            isCustom: true,
          },
          nowIso,
        });

        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          mealsCompleted: nextCompleted,
          mealsNutritionLog: nextNutritionMap,
          caloriesEst: sumKcal,
          proteinGrams: sumProt,
          carbsGrams: sumCarbs,
          fatGrams: sumFat,
          saturatedFatGrams: sumSat,
          fiberGrams: sumFiber,
          habits: nextHabits,
          updatedAt: nowIso,
        });

        return {
          ...prev,
          activityEvents: prependEvent(prev.activityEvents || [], ev),
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });

      if (previewSat > 18 && mealObj.grasimiSaturate > 0) {
        pushToast(
          `${slotLabel}: ${mealObj.title} (+${mealObj.kcal} kcal · atenție: ${previewSat}g saturate)`,
          'apothecary',
          'wood'
        );
      } else {
        pushToast(
          isEditingExtra
            ? `Actualizat: ${mealObj.title} (${mealObj.kcal} kcal)`
            : `${slotLabel}: ${mealObj.title} (+${mealObj.kcal} kcal)`,
          'apothecary',
          'wood'
        );
      }
      if (willRefund) {
        pushToast('Zi validată — Rest Pass-ul tău s-a întors în inventar 🛡️', 'citadel', 'gold');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const removeCustomMeal = useCallback((entryKey: string, date = getTodayISO()) => {
    if (guardFutureWrite(date)) return;
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
      const nextCompleted = (existing.mealsCompleted || []).filter((k) => k !== entryKey);
      const nextNutritionMap: Record<string, LoggedMealNutrition> = {
        ...(existing.mealsNutritionLog || {}),
      };
      delete nextNutritionMap[entryKey];

      const allEntries = Object.values(nextNutritionMap);
      const hasNut = allEntries.length > 0;
      const sumKcal = hasNut ? Math.round(allEntries.reduce((s, m) => s + m.kcal, 0)) : undefined;
      const sumProt = hasNut ? Math.round(allEntries.reduce((s, m) => s + m.proteina, 0)) : undefined;
      const sumCarbs = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.carbohidrati, 0))
        : undefined;
      const sumFat = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.grasimiTotale, 0) * 10) / 10
        : undefined;
      const sumSat = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10
        : undefined;
      const sumFiber = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.fibre, 0) * 10) / 10
        : undefined;

      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...existing,
            mealsCompleted: nextCompleted,
            mealsNutritionLog: hasNut ? nextNutritionMap : undefined,
            caloriesEst: sumKcal,
            proteinGrams: sumProt,
            carbsGrams: sumCarbs,
            fatGrams: sumFat,
            saturatedFatGrams: sumSat,
            fiberGrams: sumFiber,
            updatedAt: nowIso,
          },
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const syncStrengthBoostNutrition = useCallback((active: boolean, date = getTodayISO()) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = prev.dailyLogs[date] || createDefaultDailyLog(date);
      const nextNutritionMap: Record<string, LoggedMealNutrition> = {
        ...(existing.mealsNutritionLog || {}),
      };
      for (const k of existing.mealsCompleted || []) {
        if (!nextNutritionMap[k]) {
          const backfilled = resolveMealNutritionForKey(k, date);
          if (backfilled) nextNutritionMap[k] = backfilled;
        }
      }
      if (active) {
        nextNutritionMap.nut_boost = { ...STRENGTH_BOOST_NUTRITION, loggedAt: nowIso };
      } else {
        delete nextNutritionMap.nut_boost;
      }

      const allEntries = Object.values(nextNutritionMap);
      const hasNut = allEntries.length > 0;
      const sumKcal = hasNut ? Math.round(allEntries.reduce((s, m) => s + m.kcal, 0)) : undefined;
      const sumProt = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.proteina, 0))
        : undefined;
      const sumCarbs = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.carbohidrati, 0))
        : undefined;
      const sumFat = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.grasimiTotale, 0) * 10) / 10
        : undefined;
      const sumSat = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10
        : undefined;
      const sumFiber = hasNut
        ? Math.round(allEntries.reduce((s, m) => s + m.fibre, 0) * 10) / 10
        : undefined;

      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...existing,
            mealsNutritionLog: hasNut ? nextNutritionMap : undefined,
            caloriesEst: sumKcal,
            proteinGrams: sumProt,
            carbsGrams: sumCarbs,
            fatGrams: sumFat,
            saturatedFatGrams: sumSat,
            fiberGrams: sumFiber,
            updatedAt: nowIso,
          },
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const addWorkout = useCallback(
    (entry: Omit<WorkoutEntry, 'id' | 'createdAt'>) => {
      if (guardFutureWrite(entry.date)) return;
      const nowIso = new Date().toISOString();
      const prBrokenNames = detectNewPersonalRecords(state.workouts, entry);
      const full: WorkoutEntry = {
        ...entry,
        id: uid('wrk'),
        prBrokenNames: prBrokenNames.length > 0 ? prBrokenNames : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const existing = prev.dailyLogs[entry.date] || createDefaultDailyLog(entry.date);
        const nextHabits = { ...existing.habits };
        if (entry.templateId === 'back_only') {
          nextHabits.back_routine = true;
        } else {
          nextHabits.workout_cardio = true;
          // Tip C (Cardio + Core & Elasticitate) or completed elasticity/cooldown also checks spine/back care!
          if (entry.sessionType === 'C' || entry.cooldownDone) {
            nextHabits.back_routine = true;
          }
        }

        // Advance non-calendar 2027 Session Queue (#1..#260) automatically when saving a numbered session
        let nextProfile = prev.profile;
        if (typeof entry.sessionNumber === 'number' && entry.sessionNumber >= 1 && entry.sessionNumber <= TOTAL_SESSIONS_2027) {
          const prog = resolveWorkoutProgramState(prev.profile.workoutProgramState);
          const completedSet = new Set(prog.completedSessionNumbers);
          completedSet.add(entry.sessionNumber);
          const completedSorted = Array.from(completedSet).sort((a, b) => a - b);

          let nextCur = prog.currentSessionNumber;
          if (entry.sessionNumber === prog.currentSessionNumber || completedSet.has(nextCur)) {
            let probe = Math.min(TOTAL_SESSIONS_2027, entry.sessionNumber + 1);
            while (probe < TOTAL_SESSIONS_2027 && completedSet.has(probe)) {
              probe++;
            }
            nextCur = probe;
          }

          nextProfile = {
            ...prev.profile,
            workoutProgramState: {
              ...prog,
              currentSessionNumber: nextCur,
              completedSessionNumbers: completedSorted,
            },
            updatedAt: nowIso,
          };
        }
        const memories =
          prBrokenNames.length > 0
            ? [
                {
                  id: uid('pr-mem'),
                  date: entry.date,
                  title: `Record Personal (PR): ${prBrokenNames.slice(0, 2).join(', ')}`,
                  location: prev.profile.cityName,
                  category: 'milestone' as const,
                  body: `Ai doborât recordul personal la ${prBrokenNames.join(', ')}!`,
                  autoGenerated: true,
                  updatedAt: nowIso,
                },
                ...prev.memories,
              ]
            : prev.memories;

        const wrkEvent = makeActivityEvent({
          category: 'workout',
          action: `workout_${entry.templateId}`,
          label: `${entry.title}${entry.totalVolumeKg > 0 ? ` · ${entry.totalVolumeKg} kg` : ''}`,
          date: entry.date,
          valueNum: entry.totalVolumeKg > 0 ? entry.totalVolumeKg : entry.durationMin,
          unit: entry.totalVolumeKg > 0 ? 'kg' : 'min',
          xpDelta: Math.round(55 + entry.totalVolumeKg * 0.018),
          meta: {
            templateId: entry.templateId,
            durationMin: entry.durationMin,
            kneePainFree: entry.kneePainFree,
            prCount: prBrokenNames.length,
          },
          nowIso,
        });

        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          habits: nextHabits,
          updatedAt: nowIso,
        });

        return {
          ...prev,
          profile: nextProfile,
          workouts: [full, ...prev.workouts],
          memories,
          activityEvents: prependEvent(prev.activityEvents, wrkEvent),
          dailyLogs: {
            ...prev.dailyLogs,
            [entry.date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });
      if (prBrokenNames.length > 0) {
        pushToast(`PR Nou: ${prBrokenNames[0]}!`, 'barracks', 'upgrade');
      } else {
        pushToast(
          entry.sessionNumber
            ? `Sesiunea #${entry.sessionNumber}/260 salvată · +75 XP!`
            : entry.totalVolumeKg > 0
              ? `+75 XP · ${entry.totalVolumeKg.toLocaleString('ro-RO')} kg ridicați!`
              : `+75 XP · ${entry.title} finalizat!`,
          'barracks',
          'stone'
        );
      }
    },
    [state.workouts, guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const updateWorkoutProgramState = useCallback((patch: Partial<WorkoutProgramState>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const current = resolveWorkoutProgramState(prev.profile.workoutProgramState);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          workoutProgramState: resolveWorkoutProgramState({ ...current, ...patch }),
          updatedAt: nowIso,
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const toggleRestDay = useCallback(
    (date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      const curProg = resolveWorkoutProgramState(stateRef.current.profile.workoutProgramState);
      const willBeRest = !curProg.restDaysLogged.includes(date);

      setState((prev) => {
        const current = resolveWorkoutProgramState(prev.profile.workoutProgramState);
        const exists = current.restDaysLogged.includes(date);
        const nextRest = exists
          ? current.restDaysLogged.filter((d) => d !== date)
          : [...current.restDaysLogged, date].sort();
        const existingLog = prev.dailyLogs[date] || createDefaultDailyLog(date);
        const hasMainWorkout = prev.workouts.some((w) => w.date === date && w.templateId !== 'back_only');
        const nextHabits = {
          ...existingLog.habits,
          // Official recovery day counts cleanly toward habit #7 so rest days never penalize the streak!
          workout_cardio: !exists ? true : hasMainWorkout,
        };
        const { log: nextLog } = applyRestPassAutoRefund({
          ...existingLog,
          habits: nextHabits,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          profile: {
            ...prev.profile,
            workoutProgramState: {
              ...current,
              restDaysLogged: nextRest,
            },
            updatedAt: nowIso,
          },
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });
      if (willBeRest) {
        pushToast('Zi de pauză asumată salvată (refacere optimă · obicei bifat ✓)', 'barracks', 'wood');
      }
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const logTennisKneeDrill = useCallback(
    (stable: boolean, date = getTodayISO()) => {
      if (guardFutureWrite(date)) return;
      const nowIso = new Date().toISOString();
      let toastText = stable
        ? 'Protecție Rotulă salvată (100% stabil ✓)'
        : 'Protecție Rotulă salvată (disconfort ușor — păstrăm faza)';
      setState((prev) => {
        const cur = resolveTennisKneeState(prev.profile.tennisKneeState);
        const outcome = applyTennisKneeDrillOutcome(cur, date, stable);
        if (outcome.advancedToPhase) {
          toastText = `Faza ${outcome.advancedToPhase}/4 deblocată la Protecție Rotulă!`;
        } else if (outcome.blockedByGate) {
          toastText = 'Păstrăm faza curentă — necesare 3 sesiuni consecutive 100% stabile pt. impact.';
        }
        const ev = makeActivityEvent({
          category: 'workout',
          action: 'tennis_knee_drill',
          label: `Protecție Rotulă Faza ${cur.currentPhase} (${stable ? '100% stabil' : 'disconfort ușor'})`,
          date,
          valueNum: 10,
          unit: 'min',
          xpDelta: 20,
          meta: { phase: cur.currentPhase, stable },
          nowIso,
        });
        return {
          ...prev,
          profile: {
            ...prev.profile,
            tennisKneeState: outcome.next,
            updatedAt: nowIso,
          },
          activityEvents: prependEvent(prev.activityEvents, ev),
          lastUpdatedAt: nowIso,
        };
      });
      pushToast(toastText, 'barracks', stable ? 'stone' : 'wood');
    },
    [pushToast]
  );

  const updateTennisKneeState = useCallback((patch: Partial<TennisKneeState>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const cur = resolveTennisKneeState(prev.profile.tennisKneeState);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          tennisKneeState: resolveTennisKneeState({
            ...cur,
            ...patch,
            greenLightTests: patch.greenLightTests
              ? { ...cur.greenLightTests, ...patch.greenLightTests }
              : cur.greenLightTests,
            onCourtStage: patch.onCourtStage
              ? { ...cur.onCourtStage, ...patch.onCourtStage }
              : cur.onCourtStage,
          }),
          updatedAt: nowIso,
        },
        lastUpdatedAt: nowIso,
      };
    });
  }, []);

  const deleteWorkout = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addBook = useCallback(
    (book: Omit<BookItem, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        books: [{ ...book, id: uid('book'), updatedAt: nowIso }, ...prev.books],
        lastUpdatedAt: nowIso,
      }));
      pushToast('Carte adăugată în Bibliotecă', 'library', 'scrolls');
    },
    [pushToast]
  );

  const updateBook = useCallback((id: string, patch: Partial<BookItem>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: nowIso } : b)),
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const deleteBook = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.filter((b) => b.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addBookChapterNote = useCallback(
    (bookId: string, chapter: string, text: string) => {
      if (!text.trim()) return;
      const nowIso = new Date().toISOString();
      const note = { id: uid('chn'), chapter: chapter.trim() || 'Notiță', text: text.trim(), date: getTodayISO() };
      setState((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === bookId ? { ...b, chapterNotes: [note, ...(b.chapterNotes || [])], updatedAt: nowIso } : b
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast('Notiță de capitol salvată în Bibliotecă', 'library', 'scrolls');
    },
    [pushToast]
  );

  const addBookQuote = useCallback(
    (bookId: string, text: string, page?: number) => {
      if (!text.trim()) return;
      const nowIso = new Date().toISOString();
      const q = { id: uid('qt'), text: text.trim(), page, date: getTodayISO() };
      setState((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === bookId ? { ...b, quotes: [q, ...(b.quotes || [])], updatedAt: nowIso } : b
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast('Citat favorit păstrat în Bibliotecă', 'library', 'scrolls');
    },
    [pushToast]
  );

  const deleteBookQuote = useCallback((bookId: string, quoteId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === bookId
          ? { ...b, quotes: (b.quotes || []).filter((q) => q.id !== quoteId), updatedAt: nowIso }
          : b
      ),
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const addCustomCampaign = useCallback(
    (c: Omit<CustomCampaign, 'id' | 'createdAt'>) => {
      const nowIso = new Date().toISOString();
      const full: CustomCampaign = { ...c, id: uid('camp'), createdAt: getTodayISO(), updatedAt: nowIso };
      setState((prev) => ({
        ...prev,
        customCampaigns: [full, ...prev.customCampaigns],
        lastUpdatedAt: nowIso,
      }));
      pushToast(`Campanie nouă pornită: ${c.title}`, 'citadel', 'gold');
    },
    [pushToast]
  );

  const toggleCustomCampaignMilestone = useCallback((campaignId: string, milestoneId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      customCampaigns: prev.customCampaigns.map((c) =>
        c.id !== campaignId
          ? c
          : {
              ...c,
              milestones: c.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m)),
              updatedAt: nowIso,
            }
      ),
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const deleteCustomCampaign = useCallback((campaignId: string) => {
    setState((prev) => ({
      ...prev,
      customCampaigns: prev.customCampaigns.filter((c) => c.id !== campaignId),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const logReadingSession = useCallback(
    (session: Omit<ReadingSession, 'id'>) => {
      if (guardFutureWrite(session.date)) return;
      const nowIso = new Date().toISOString();
      const full: ReadingSession = { ...session, id: uid('read'), updatedAt: nowIso };
      setState((prev) => {
        let finishedTitle: string | null = null;
        const books = prev.books.map((b) => {
          if (b.id !== session.bookId) return b;
          const nextPage = Math.min(b.totalPages, b.currentPage + session.pagesRead);
          const finishedNow = nextPage >= b.totalPages && b.status !== 'finished';
          if (finishedNow) finishedTitle = b.title;
          return {
            ...b,
            currentPage: nextPage,
            status: nextPage >= b.totalPages ? ('finished' as const) : ('reading' as const),
            startedAt: b.startedAt || session.date,
            finishedAt: nextPage >= b.totalPages ? session.date : b.finishedAt,
            updatedAt: nowIso,
          };
        });

        const existing = prev.dailyLogs[session.date] || createDefaultDailyLog(session.date);
        const memories = finishedTitle
          ? [
              {
                id: uid('mem-book'),
                date: session.date,
                title: `Carte finalizată: ${finishedTitle}`,
                location: prev.profile.cityName,
                category: 'milestone' as const,
                body: `Ai terminat integral „${finishedTitle}”! Un nou reper bifat în biblioteca ta.`,
                autoGenerated: true,
                updatedAt: nowIso,
              },
              ...prev.memories,
            ]
          : prev.memories;

        const readEv = makeActivityEvent({
          category: 'reading',
          action: 'reading_session',
          label: `Lectură „${session.bookTitle}” · ${session.pagesRead} pag (${session.durationMin} min)`,
          date: session.date,
          valueNum: session.pagesRead,
          unit: 'pag',
          xpDelta: Math.round(session.pagesRead * 1.6),
          meta: { durationMin: session.durationMin, finished: Boolean(finishedTitle) },
          nowIso,
        });

        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          habits: { ...existing.habits, reading_15min: true },
          updatedAt: nowIso,
        });

        return {
          ...prev,
          books,
          readingSessions: [full, ...prev.readingSessions],
          memories,
          activityEvents: prependEvent(prev.activityEvents, readEv),
          dailyLogs: {
            ...prev.dailyLogs,
            [session.date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });
      pushToast(`+${Math.round(session.pagesRead * 1.5)} XP · ${session.pagesRead} pagini citite`, 'library', 'scrolls');
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const deleteReadingSession = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const target = prev.readingSessions.find((r) => r.id === id);
        if (!target) return prev;
        const remaining = prev.readingSessions.filter((r) => r.id !== id);
        const books = prev.books.map((b) => {
          if (b.id !== target.bookId) return b;
          const nextPage = Math.max(0, b.currentPage - target.pagesRead);
          return {
            ...b,
            currentPage: nextPage,
            status: nextPage >= b.totalPages ? ('finished' as const) : ('reading' as const),
            updatedAt: nowIso,
          };
        });
        const existingLog = prev.dailyLogs[target.date];
        const stillReadThatDay = remaining.some((r) => r.date === target.date);
        const nextDailyLogs = existingLog
          ? {
              ...prev.dailyLogs,
              [target.date]: {
                ...existingLog,
                habits: {
                  ...existingLog.habits,
                  reading_15min: stillReadThatDay ? existingLog.habits.reading_15min : false,
                },
                updatedAt: nowIso,
              },
            }
          : prev.dailyLogs;
        return {
          ...prev,
          books,
          readingSessions: remaining,
          dailyLogs: nextDailyLogs,
          lastUpdatedAt: nowIso,
        };
      });
      pushToast('Sesiune de lectură ștearsă', 'library', 'scrolls');
    },
    [pushToast]
  );

  const addFacultyCourse = useCallback((course: Omit<FacultyCourse, 'id'>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      facultyCourses: [...prev.facultyCourses, { ...course, id: uid('fac'), updatedAt: nowIso }],
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const incrementFacultySession = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        facultyCourses: prev.facultyCourses.map((c) =>
          c.id === id ? { ...c, completedSessions: (c.completedSessions || 0) + 1, updatedAt: nowIso } : c
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast('+15 XP · Prezență facultate înregistrată', 'library', 'gold');
    },
    [pushToast]
  );

  const deleteFacultyCourse = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      facultyCourses: prev.facultyCourses.filter((c) => c.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addDeepWorkSession = useCallback(
    (session: Omit<DeepWorkSession, 'id' | 'createdAt'>) => {
      if (guardFutureWrite(session.date)) return;
      const nowIso = new Date().toISOString();
      const full: DeepWorkSession = {
        ...session,
        id: uid('dw'),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const existing = prev.dailyLogs[session.date] || createDefaultDailyLog(session.date);
        const totalTodayMin =
          prev.deepWorkSessions
            .filter((d) => d.date === session.date)
            .reduce((s, d) => s + d.durationMin, 0) + session.durationMin;
        const nextHabits = { ...existing.habits };
        const workTargetMin = existing.planMode === 'B' ? 45 : 180;
        if (totalTodayMin >= workTargetMin) nextHabits.deep_work = true;

        const dwEv = makeActivityEvent({
          category: 'deep_work',
          action: `deep_work_${session.category}`,
          label: `Lucru: ${session.durationMin} min`,
          date: session.date,
          valueNum: session.durationMin,
          unit: 'min',
          xpDelta: Math.round(session.durationMin * 0.65),
          meta: { category: session.category },
          nowIso,
        });

        const { log: nextLog } = applyRestPassAutoRefund({
          ...existing,
          habits: nextHabits,
          updatedAt: nowIso,
        });

        return {
          ...prev,
          deepWorkSessions: [full, ...prev.deepWorkSessions],
          activityEvents: prependEvent(prev.activityEvents, dwEv),
          dailyLogs: {
            ...prev.dailyLogs,
            [session.date]: nextLog,
          },
          lastUpdatedAt: nowIso,
        };
      });
      pushToast(`+${Math.round(session.durationMin * 0.5)} XP · ${session.durationMin} min lucru`, 'guild', 'gold');
    },
    [guardFutureWrite, applyRestPassAutoRefund, pushToast]
  );

  const deleteDeepWorkSession = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const target = prev.deepWorkSessions.find((s) => s.id === id);
        if (!target) return prev;
        const remaining = prev.deepWorkSessions.filter((s) => s.id !== id);
        const existingLog = prev.dailyLogs[target.date];
        const remainingMin = remaining
          .filter((s) => s.date === target.date)
          .reduce((sum, s) => sum + s.durationMin, 0);
        const workTarget = existingLog?.planMode === 'B' ? 45 : 180;
        const nextDailyLogs = existingLog
          ? {
              ...prev.dailyLogs,
              [target.date]: {
                ...existingLog,
                habits: {
                  ...existingLog.habits,
                  deep_work: remainingMin >= workTarget,
                },
                updatedAt: nowIso,
              },
            }
          : prev.dailyLogs;
        return {
          ...prev,
          deepWorkSessions: remaining,
          dailyLogs: nextDailyLogs,
          lastUpdatedAt: nowIso,
        };
      });
      pushToast('Sesiune de lucru ștearsă', 'guild', 'wood');
    },
    [pushToast]
  );

  const addOutreachContact = useCallback(
    (contact: Omit<OutreachContact, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        outreachContacts: [{ ...contact, id: uid('out'), updatedAt: nowIso }, ...prev.outreachContacts],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'outreach',
            action: 'outreach_added',
            label: `Outreach ${contact.contactType}: ${contact.name}`,
            date: contact.contactedAt || getTodayISO(),
            valueNum: contact.estimatedValueRon || 1,
            unit: contact.estimatedValueRon ? 'RON' : 'contact',
            xpDelta: 16,
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast('+15 XP · Contact adăugat în CRM', 'guild', 'gold');
    },
    [pushToast]
  );

  const updateOutreachStatus = useCallback(
    (id: string, status: OutreachContact['status'], valueRon?: number) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        outreachContacts: prev.outreachContacts.map((c) =>
          c.id === id
            ? {
                ...c,
                status,
                estimatedValueRon: valueRon !== undefined ? valueRon : c.estimatedValueRon,
                contactedAt: status !== 'de_contactat' ? c.contactedAt || getTodayISO() : c.contactedAt,
                updatedAt: nowIso,
              }
            : c
        ),
        lastUpdatedAt: nowIso,
      }));
      if (status === 'rezervat') {
        pushToast('Contract rezervat! +150 XP!', 'guild', 'upgrade');
      }
    },
    [pushToast]
  );

  const deleteOutreachContact = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      outreachContacts: prev.outreachContacts.filter((c) => c.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addFinancialEntry = useCallback(
    (entry: Omit<FinancialEntry, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        financialEntries: [{ ...entry, id: uid('fin'), updatedAt: nowIso }, ...prev.financialEntries],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'finance',
            action: entry.type,
            label: `${entry.description} (${entry.amountRon} RON)`,
            date: entry.date,
            valueNum: entry.amountRon,
            unit: 'RON',
            xpDelta: Math.round(entry.amountRon * 0.03),
            meta: { type: entry.type },
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast(`+${entry.amountRon.toLocaleString('ro-RO')} RON salvați în Finanțe`, 'guild', 'gold');
    },
    [pushToast]
  );

  const deleteFinancialEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      financialEntries: prev.financialEntries.filter((f) => f.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addMeasurement = useCallback(
    (m: Omit<BodyMeasurement, 'id'>) => {
      if (guardFutureWrite(m.date)) return;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        measurements: [{ ...m, id: uid('meas'), updatedAt: nowIso }, ...prev.measurements],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'measurement',
            action: 'body_measurement',
            label: `Măsurătoare corp${m.weightKg ? ` · ${m.weightKg} kg` : ''}${m.waistCm ? ` · ${m.waistCm} cm` : ''}`,
            date: m.date,
            valueNum: m.weightKg ?? m.waistCm ?? m.ldlCholesterol,
            unit: m.weightKg ? 'kg' : m.waistCm ? 'cm' : 'mg/dL',
            xpDelta: 40,
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      refreshDiagnostics();
      pushToast('Măsurătoare salvată în Arhivă', 'chronicle', 'gold');
    },
    [pushToast, refreshDiagnostics]
  );

  const deleteMeasurement = useCallback(
    (id: string) => {
      const target = stateRef.current.measurements.find((m) => m.id === id);
      if (target?.photoFrontPath) deletePhotoRecord(target.photoFrontPath, cloudUser?.id).catch(() => {});
      if (target?.photoSidePath) deletePhotoRecord(target.photoSidePath, cloudUser?.id).catch(() => {});
      setState((prev) => ({
        ...prev,
        measurements: prev.measurements.filter((m) => m.id !== id),
        lastUpdatedAt: new Date().toISOString(),
      }));
      refreshDiagnostics();
    },
    [cloudUser?.id, refreshDiagnostics]
  );

  const addMemory = useCallback(
    (m: Omit<ChronicleMemory, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        memories: [{ ...m, id: uid('mem'), updatedAt: nowIso }, ...prev.memories],
        lastUpdatedAt: nowIso,
      }));
      refreshDiagnostics();
      pushToast('Amintire salvată în Jurnal', 'chronicle', 'scrolls');
    },
    [pushToast, refreshDiagnostics]
  );

  const deleteMemory = useCallback(
    (id: string) => {
      const target = stateRef.current.memories.find((m) => m.id === id);
      if (target?.photoPath) deletePhotoRecord(target.photoPath, cloudUser?.id).catch(() => {});
      setState((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
        lastUpdatedAt: new Date().toISOString(),
      }));
      refreshDiagnostics();
    },
    [cloudUser?.id, refreshDiagnostics]
  );

  const addTravelEntries = useCallback(
    (entries: TravelLogEntry[]) => {
      if (entries.length === 0) return;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const existingIds = new Set(prev.travelEntries.map((t) => t.id));
        const fresh = entries
          .filter((e) => !existingIds.has(e.id))
          .map((e) => ({ ...e, updatedAt: e.updatedAt || nowIso }));
        return {
          ...prev,
          travelEntries: [...fresh, ...prev.travelEntries],
          lastUpdatedAt: nowIso,
        };
      });
      pushToast(`+${entries.length} trasee/locații în Harta Lumii`, 'chronicle', 'scrolls');
    },
    [pushToast]
  );

  const deleteTravelEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      travelEntries: prev.travelEntries.filter((t) => t.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const clearDemoTravel = useCallback(() => {
    setState((prev) => ({
      ...prev,
      travelEntries: prev.travelEntries.filter((t) => t.source !== 'demo'),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  // --- v2.0 Active City Builder Actions ---
  const placeConstruction = useCallback(
    (slotId: string, itemId: BuildableItemId): { ok: boolean; error?: string } => {
      const spec = getBuildableSpec(itemId);
      if (state.placedConstructions[slotId]) {
        return { ok: false, error: 'Acest lot este deja ocupat. Demolează-l întâi (rambursare 100%).' };
      }
      if (spec.unique) {
        const alreadyBuilt = Object.values(state.placedConstructions).some((c) => c.itemId === itemId);
        if (alreadyBuilt) {
          return { ok: false, error: `${spec.name} este deja construită în oraș.` };
        }
      }
      if (spec.minTennisReadiness && city.stats.tennisReadinessPercent < spec.minTennisReadiness) {
        return {
          ok: false,
          error: `Necesită minim ${spec.minTennisReadiness}% la bara „Revenire la Tenis” (actual: ${city.stats.tennisReadinessPercent}%).`,
        };
      }
      if (!canAfford(city.resources, spec.cost)) {
        return { ok: false, error: 'Resurse insuficiente în sold. Mai acumulează resurse reale!' };
      }

      const today = getTodayISO();
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        placedConstructions: {
          ...prev.placedConstructions,
          [slotId]: {
            slotId,
            itemId,
            level: 1,
            builtAtDate: today,
            costPaid: { ...spec.cost },
            updatedAt: nowIso,
          },
        },
        memories: spec.unique
          ? [
              {
                id: uid('build-mem'),
                date: today,
                title: `Inaugurare: ${spec.name}`,
                location: prev.profile.cityName,
                category: 'milestone',
                body: `Ai construit ${spec.name} din resursele câștigate prin disciplina ta zilnică!`,
                autoGenerated: true,
                updatedAt: nowIso,
              },
              ...prev.memories,
            ]
          : prev.memories,
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'building',
            action: 'construction_placed',
            label: `Construit: ${spec.name} (Lv 1)`,
            date: today,
            valueNum: 1,
            unit: 'lv',
            xpDelta: 30,
            meta: { itemId, slotId },
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast(`${spec.name} construită!`, 'citadel', 'upgrade');
      return { ok: true };
    },
    [state.placedConstructions, city.resources, city.stats.tennisReadinessPercent, pushToast]
  );

  const upgradeConstruction = useCallback(
    (slotId: string): { ok: boolean; error?: string } => {
      const existing = state.placedConstructions[slotId];
      if (!existing) return { ok: false, error: 'Construcția nu există.' };
      const spec = getBuildableSpec(existing.itemId);
      const curLv = (existing.level || 1) as 1 | 2 | 3;
      if (curLv >= spec.maxLevel) {
        return { ok: false, error: `${spec.name} a atins deja nivelul maxim (Lv ${spec.maxLevel})!` };
      }
      const upgradeCost = getUpgradeCost(spec, curLv);
      if (!canAfford(city.resources, upgradeCost)) {
        return { ok: false, error: 'Resurse insuficiente în sold pentru upgrade.' };
      }
      const nextLv = (curLv + 1) as 2 | 3;
      const nextTitle = getConstructionLevelName(spec, nextLv);
      const nowIso = new Date().toISOString();
      const today = getTodayISO();

      setState((prev) => ({
        ...prev,
        placedConstructions: {
          ...prev.placedConstructions,
          [slotId]: {
            ...existing,
            level: nextLv,
            costPaid: {
              wood: (existing.costPaid.wood || 0) + upgradeCost.wood,
              stone: (existing.costPaid.stone || 0) + upgradeCost.stone,
              gold: (existing.costPaid.gold || 0) + upgradeCost.gold,
              scrolls: (existing.costPaid.scrolls || 0) + upgradeCost.scrolls,
            },
            updatedAt: nowIso,
          },
        },
        memories: [
          {
            id: uid('upg-sec'),
            date: today,
            title: `Upgrade: ${nextTitle}`,
            location: prev.profile.cityName,
            category: 'milestone',
            body: `Ai modernizat ${spec.name} la Nivelul ${nextLv} cu resursele câștigate din disciplina ta!`,
            autoGenerated: true,
            updatedAt: nowIso,
          },
          ...prev.memories,
        ],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'building',
            action: 'construction_upgraded',
            label: `Upgrade: ${nextTitle}`,
            date: today,
            valueNum: nextLv,
            unit: 'lv',
            xpDelta: 45,
            meta: { itemId: existing.itemId, slotId, level: nextLv },
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast(`${nextTitle}!`, 'citadel', 'upgrade');
      return { ok: true };
    },
    [state.placedConstructions, city.resources, pushToast]
  );

  const removeConstruction = useCallback(
    (slotId: string) => {
      const existing = state.placedConstructions[slotId];
      if (!existing) return;
      const spec = getBuildableSpec(existing.itemId);
      setState((prev) => {
        const next = { ...prev.placedConstructions };
        delete next[slotId];
        return {
          ...prev,
          placedConstructions: next,
          lastUpdatedAt: new Date().toISOString(),
        };
      });
      pushToast(`${spec.name} demolată · 100% resurse returnate`, 'citadel', 'wood');
    },
    [state.placedConstructions, pushToast]
  );

  const unlockDistrict = useCallback(
    (districtId: DistrictId): { ok: boolean; error?: string } => {
      const spec = DISTRICTS.find((d) => d.id === districtId);
      if (!spec) return { ok: false, error: 'District invalid.' };
      if (districtId === 'central_meadow' || state.unlockedDistricts.some((d) => d.districtId === districtId)) {
        return { ok: false, error: 'Acest district este deja deblocat.' };
      }
      if (city.townHallLevel < spec.minTownHallLevel) {
        return {
          ok: false,
          error: `Necesită Citadela (Town Hall) Nivel ${spec.minTownHallLevel} (actual: TH ${city.townHallLevel}).`,
        };
      }
      if (!canAfford(city.resources, spec.cost)) {
        return { ok: false, error: 'Resurse insuficiente pentru expediția acestui district.' };
      }
      const today = getTodayISO();
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        unlockedDistricts: [
          ...prev.unlockedDistricts,
          { districtId, unlockedAtDate: today, costPaid: { ...spec.cost }, updatedAt: nowIso },
        ],
        memories: [
          {
            id: uid('dist-mem'),
            date: today,
            title: `Expansiune: ${spec.name}`,
            location: prev.profile.cityName,
            category: 'milestone',
            body: `Ceața s-a ridicat! Ai deblocat ${spec.name} și noi loturi de construcție în oraș.`,
            autoGenerated: true,
            updatedAt: nowIso,
          },
          ...prev.memories,
        ],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'building',
            action: 'district_unlocked',
            label: `District deblocat: ${spec.name}`,
            date: today,
            valueNum: 1,
            unit: 'district',
            xpDelta: 80,
            meta: { districtId },
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast(`${spec.name} deblocat!`, 'citadel', 'upgrade');
      return { ok: true };
    },
    [state.unlockedDistricts, city.townHallLevel, city.resources, pushToast]
  );

  const updatePhotoPackage = useCallback((id: string, patch: Partial<PhotoPackageItem>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      photoPackages: prev.photoPackages.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: nowIso } : p)),
      lastUpdatedAt: nowIso,
    }));
  }, []);

  const addPortfolioShot = useCallback(
    (shot: Omit<PortfolioShot, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        portfolioShots: [{ ...shot, id: uid('shot'), updatedAt: nowIso }, ...prev.portfolioShots],
        lastUpdatedAt: nowIso,
      }));
      refreshDiagnostics();
      pushToast('Fotografie adăugată în portofoliu', 'guild', 'gold');
    },
    [pushToast, refreshDiagnostics]
  );

  const deletePortfolioShot = useCallback(
    (id: string) => {
      const target = stateRef.current.portfolioShots.find((s) => s.id === id);
      if (target?.photoPath) deletePhotoRecord(target.photoPath, cloudUser?.id).catch(() => {});
      setState((prev) => ({
        ...prev,
        portfolioShots: prev.portfolioShots.filter((s) => s.id !== id),
        lastUpdatedAt: new Date().toISOString(),
      }));
      refreshDiagnostics();
    },
    [cloudUser?.id, refreshDiagnostics]
  );

  // --- v5.0 Taverna Experiences, Wax-Sealed Time Capsules & Chronicle Postscripts ---
  const addExperience = useCallback(
    (exp: Omit<CulturalExperience, 'id'>) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        experiences: [{ ...exp, id: uid('exp'), updatedAt: nowIso }, ...(prev.experiences || [])],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'culture',
            action: `culture_${exp.category}`,
            label: `Tavernă (${exp.category}): ${exp.title} (${exp.rating}★)`,
            date: exp.date,
            valueNum: exp.rating,
            unit: '★',
            xpDelta: 15,
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      refreshDiagnostics();
      pushToast(`Experiență salvată: ${exp.title}`, 'chronicle', 'scrolls');
    },
    [pushToast, refreshDiagnostics]
  );

  const deleteExperience = useCallback(
    (id: string) => {
      const target = (stateRef.current.experiences || []).find((e) => e.id === id);
      if (target?.photoPath) deletePhotoRecord(target.photoPath, cloudUser?.id).catch(() => {});
      setState((prev) => ({
        ...prev,
        experiences: (prev.experiences || []).filter((e) => e.id !== id),
        lastUpdatedAt: new Date().toISOString(),
      }));
      refreshDiagnostics();
    },
    [cloudUser?.id, refreshDiagnostics]
  );

  const addTimeCapsule = useCallback(
    (letter: Omit<TimeCapsuleLetter, 'id' | 'writtenAt' | 'snapshot' | 'openedAt'>) => {
      const nowIso = new Date().toISOString();
      const activeBook =
        stateRef.current.books.find((b) => b.status === 'reading') || stateRef.current.books[0];
      const full: TimeCapsuleLetter = {
        ...letter,
        id: uid('cap'),
        writtenAt: getTodayISO(),
        snapshot: {
          townHallLevel: city.townHallLevel,
          townHallTitle: city.townHallTitle,
          weightKg: city.stats.latestWeightKg,
          streak: city.currentStreak,
          population: city.population,
          activeBookTitle: activeBook?.title,
          totalWorkouts: city.stats.totalWorkouts,
          totalPagesRead: city.stats.totalPagesRead,
        },
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        timeCapsules: [full, ...(prev.timeCapsules || [])],
        lastUpdatedAt: nowIso,
      }));
      pushToast(`Scrisoare sigilată până la ${letter.unlockDate}!`, 'chronicle', 'gold');
    },
    [city, pushToast]
  );

  const unsealTimeCapsule = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      const target = (stateRef.current.timeCapsules || []).find((c) => c.id === id);
      if (!target || target.openedAt) return;
      setState((prev) => ({
        ...prev,
        timeCapsules: (prev.timeCapsules || []).map((c) =>
          c.id === id ? { ...c, openedAt: nowIso, updatedAt: nowIso } : c
        ),
        memories: [
          {
            id: uid('cap-open'),
            date: getTodayISO(),
            title: `Scrisoare desigilată: ${target.title}`,
            location: prev.profile.cityName,
            category: 'milestone' as const,
            body: `Ai deschis capsula timpului scrisă pe ${target.writtenAt} (streak: ${target.snapshot.streak} zile).`,
            autoGenerated: true,
            updatedAt: nowIso,
          },
          ...prev.memories,
        ],
        activityEvents: prependEvent(
          prev.activityEvents,
          makeActivityEvent({
            category: 'culture',
            action: 'capsule_unsealed',
            label: `Scrisoare desigilată: ${target.title}`,
            date: getTodayISO(),
            valueNum: 1,
            unit: 'capsulă',
            xpDelta: 50,
            nowIso,
          })
        ),
        lastUpdatedAt: nowIso,
      }));
      pushToast(`Sigiliu rupt: „${target.title}”`, 'chronicle', 'upgrade');
    },
    [pushToast]
  );

  const deleteTimeCapsule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timeCapsules: (prev.timeCapsules || []).filter((c) => c.id !== id),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const saveChroniclePostscript = useCallback(
    (periodKey: string, note: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const nextMap = { ...(prev.profile.chroniclePostscripts || {}) };
        if (note.trim()) nextMap[periodKey] = note.trim();
        else delete nextMap[periodKey];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            chroniclePostscripts: nextMap,
            updatedAt: nowIso,
          },
          lastUpdatedAt: nowIso,
        };
      });
      pushToast('Însemnare păstrată în Cronică', 'chronicle', 'scrolls');
    },
    [pushToast]
  );

  const logActivityEvent = useCallback(
    (ev: {
      category: ActivityEventCategory;
      action: string;
      label: string;
      date?: string;
      valueNum?: number;
      unit?: string;
      xpDelta?: number;
      meta?: Record<string, string | number | boolean>;
    }) => {
      const nowIso = new Date().toISOString();
      const built = makeActivityEvent({ ...ev, nowIso });
      setState((prev) => ({
        ...prev,
        activityEvents: prependEvent(prev.activityEvents, built),
        lastUpdatedAt: nowIso,
      }));
    },
    []
  );

  const signInCloud = useCallback(async (email: string, password: string): Promise<string | null> => {
    const sb = getSupabaseClient();
    if (!sb) return 'Supabase nu este configurat în variabilele de mediu.';
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const signUpCloud = useCallback(async (email: string, password: string): Promise<string | null> => {
    const sb = getSupabaseClient();
    if (!sb) return 'Supabase nu este configurat în variabilele de mediu.';
    const emailRedirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await sb.auth.signUp({
      email,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    return error ? error.message : null;
  }, []);

  const signOutCloud = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.auth.signOut();
    setCloudUser(null);
    setSyncStatus('local');
  }, []);

  const syncNow = useCallback(async () => {
    if (!cloudUser) return;
    await executeRowSync(cloudUser.id, true);
  }, [cloudUser, executeRowSync]);

  const value: CronicaContextValue = {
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
    activeLog,
    isEditingPastDate,
    isViewingFutureDate,
    officialStartDate,
    isTestMode,
    resetTestDataForOfficialStart,
    setActiveDate,
    resetToToday,
    toasts,
    cloudUser,
    cloudConfigured: isSupabaseConfigured,
    syncStatus,
    syncError,
    outboxStats,
    photoStats,
    refreshDiagnostics,
    updateProfile,
    togglePrepChecklist,
    togglePhotoPlanItem,
    toggleShoppingItem,
    resetShoppingList,
    toggleMealPrepItem,
    updateNutritionBatchPrefs,
    toggleTripShoppingItem,
    resetTripShoppingItems,
    toggleDailySupplements2027,
    toggleCookedTrip,
    toggleCookedStep,
    replaceFullState,
    getLogForDate,
    toggleHabit,
    setPlanMode,
    toggleVacationMode,
    setVacationRange,
    toggleRestPass,
    addWater,
    setWaterMl,
    toggleGregerItem,
    toggleMealCompleted,
    logCustomMeal,
    removeCustomMeal,
    syncStrengthBoostNutrition,
    updateDailyLog,
    setDailyHighlight,
    toggleDailyHighlightDone,
    updateDailyHighlightReflection,
    clearDailyHighlight,
    addWeeklyObjective,
    toggleWeeklyObjective,
    updateWeeklyObjective,
    deleteWeeklyObjective,
    setWeeklyPlanMeta,
    addWorkout,
    deleteWorkout,
    updateWorkoutProgramState,
    toggleRestDay,
    logTennisKneeDrill,
    updateTennisKneeState,
    addBook,
    updateBook,
    deleteBook,
    addBookChapterNote,
    addBookQuote,
    deleteBookQuote,
    logReadingSession,
    deleteReadingSession,
    addFacultyCourse,
    incrementFacultySession,
    deleteFacultyCourse,
    addCustomCampaign,
    toggleCustomCampaignMilestone,
    deleteCustomCampaign,
    addDeepWorkSession,
    deleteDeepWorkSession,
    addOutreachContact,
    updateOutreachStatus,
    deleteOutreachContact,
    addFinancialEntry,
    deleteFinancialEntry,
    addMeasurement,
    deleteMeasurement,
    addMemory,
    deleteMemory,
    addTravelEntries,
    deleteTravelEntry,
    clearDemoTravel,
    placeConstruction,
    upgradeConstruction,
    removeConstruction,
    unlockDistrict,
    updatePhotoPackage,
    addPortfolioShot,
    deletePortfolioShot,
    addExperience,
    deleteExperience,
    addTimeCapsule,
    unsealTimeCapsule,
    deleteTimeCapsule,
    saveChroniclePostscript,
    logActivityEvent,
    signInCloud,
    signUpCloud,
    signOutCloud,
    syncNow,
  };

  return <CronicaContext.Provider value={value}>{children}</CronicaContext.Provider>;
};

export function useCronica(): CronicaContextValue {
  const ctx = useContext(CronicaContext);
  if (!ctx) throw new Error('useCronica must be used inside CronicaProvider');
  return ctx;
}
