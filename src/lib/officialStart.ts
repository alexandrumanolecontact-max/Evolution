import type { CronicaState, DailyLog, WeeklyFocusPlan } from '../types/cronica';

/**
 * Official launch date when serious daily tracking & statistics begin.
 * Everything logged before 2027-01-04 is treated as Test Mode (free exploration),
 * and on 2027-01-04 (or via manual reset) all pre-launch test logs are cleanly purged
 * while preserving user profile, plans, books, faculty schedule, and 2027 prep checklist.
 */
export const OFFICIAL_START_DATE_2027 = '2027-01-04';
export const FIRST_BATCH_PREP_DATE_2027 = '2027-01-03'; // Sunday Jan 3: shopping & cook for Mon Jan 4!

export function getOfficialStartDate(state: CronicaState): string {
  return state.profile.officialStartDate || OFFICIAL_START_DATE_2027;
}

export function isPreLaunchTestMode(
  todayISO: string,
  officialStartDate = OFFICIAL_START_DATE_2027
): boolean {
  return todayISO < officialStartDate;
}

/**
 * Counts how many pre-launch test records currently exist (for UI visibility in Settings / Banner).
 */
export function countPreLaunchTestEntries(
  state: CronicaState,
  officialStartDate = OFFICIAL_START_DATE_2027
): {
  testDaysCount: number;
  testWorkoutsCount: number;
  testSessionsCount: number;
  totalTestItems: number;
} {
  const testDaysCount = Object.values(state.dailyLogs).filter((log) => {
    if (log.date >= officialStartDate) return false;
    const hasHabits = Object.values(log.habits || {}).some(Boolean);
    return (
      hasHabits ||
      (log.waterMl || 0) > 0 ||
      (log.mealsCompleted || []).length > 0 ||
      Boolean(log.sleepHours) ||
      Boolean(log.vacationMode) ||
      Boolean(log.restPassUsed) ||
      Boolean(log.highlight?.title) ||
      Boolean(log.notes)
    );
  }).length;

  const testWorkoutsCount = state.workouts.filter((w) => w.date < officialStartDate).length;
  const testMeasurementsCount = state.measurements.filter(
    (m) => m.date < officialStartDate && m.id !== 'meas-baseline'
  ).length;
  const testWeeklyPlansCount = Object.values(
    state.profile.makeTimeState?.weeklyPlans || {}
  ).filter((w) => w.weekStartISO < officialStartDate && (w.objectives.length > 0 || Boolean(w.theme))).length;
  const testSessionsCount =
    state.deepWorkSessions.filter((s) => s.date < officialStartDate).length +
    state.readingSessions.filter((r) => r.date < officialStartDate).length +
    testWeeklyPlansCount +
    testMeasurementsCount;

  return {
    testDaysCount,
    testWorkoutsCount,
    testSessionsCount,
    totalTestItems: testDaysCount + testWorkoutsCount + testSessionsCount,
  };
}

/**
 * Cleanly removes all pre-launch test execution logs (< officialStartDate) so the
 * official start on 2027-01-04 begins at Session #1, Day 1/30, 0 streak, clean stats,
 * while keeping 100% of user profile, books, faculty schedule, prepChecklist,
 * equipment weights, reminders, and any pre-planned vacation days >= 2027-01-04.
 */
export function purgeTestDataForOfficialStart(
  state: CronicaState,
  officialStartDate = OFFICIAL_START_DATE_2027,
  markLaunched = false
): CronicaState {
  const nowIso = new Date().toISOString();

  const keptDailyLogs: Record<string, DailyLog> = {};
  for (const [date, log] of Object.entries(state.dailyLogs)) {
    if (date >= officialStartDate) {
      keptDailyLogs[date] = log;
    }
  }

  const prevProg = state.profile.workoutProgramState;
  const prevBatch = state.profile.nutritionBatchPrefs;

  const keptShoppingByTrip: Record<string, string[]> = {};
  for (const [tripKey, ids] of Object.entries(prevBatch?.checkedShoppingItemsByTrip || {})) {
    // Keep 2027+ trips (including 2027-W01-SUN on Jan 3!)
    if (tripKey >= '2027-') {
      keptShoppingByTrip[tripKey] = ids;
    }
  }

  const keptCookedTrips: Record<string, boolean> = {};
  for (const [tripKey, val] of Object.entries(prevBatch?.cookedTrips || {})) {
    if (tripKey >= '2027-') keptCookedTrips[tripKey] = val;
  }

  const keptCookedSteps: Record<string, string[]> = {};
  for (const [tripKey, ids] of Object.entries(prevBatch?.cookedStepsByTrip || {})) {
    if (tripKey >= '2027-') keptCookedSteps[tripKey] = ids;
  }

  const keptSupplements: Record<string, boolean> = {};
  for (const [d, val] of Object.entries(prevBatch?.supplementsCheckedByDate || {})) {
    if (d >= officialStartDate) keptSupplements[d] = val;
  }

  const prevTk = state.profile.tennisKneeState;

  const keptWeeklyPlans: Record<string, WeeklyFocusPlan> = {};
  for (const [weekStart, plan] of Object.entries(state.profile.makeTimeState?.weeklyPlans || {})) {
    if (weekStart >= officialStartDate) {
      keptWeeklyPlans[weekStart] = plan;
    }
  }

  return {
    ...state,
    dailyLogs: keptDailyLogs,
    workouts: state.workouts.filter((w) => w.date >= officialStartDate),
    deepWorkSessions: state.deepWorkSessions.filter((s) => s.date >= officialStartDate),
    readingSessions: state.readingSessions.filter((r) => r.date >= officialStartDate),
    measurements: state.measurements
      .filter((m) => m.id === 'meas-baseline' || m.date >= officialStartDate)
      .map((m) =>
        m.id === 'meas-baseline'
          ? { ...m, date: officialStartDate, updatedAt: nowIso }
          : m
      ),
    activityEvents: (state.activityEvents || []).filter(
      (ev) => (ev.occurredAt || '').slice(0, 10) >= officialStartDate
    ),
    facultyCourses: state.facultyCourses.map((c) => ({
      ...c,
      completedSessions: 0,
      updatedAt: nowIso,
    })),
    profile: {
      ...state.profile,
      challengeStartDate: officialStartDate,
      officialStartDate,
      officialLaunchResetDone: markLaunched ? true : Boolean(state.profile.officialLaunchResetDone),
      workoutProgramState: {
        currentSessionNumber: 1,
        completedSessionNumbers: [],
        restDaysLogged: (prevProg?.restDaysLogged || []).filter((d) => d >= officialStartDate),
        dumbbellHandleKg: prevProg?.dumbbellHandleKg ?? 1.5,
        ezBarKg: prevProg?.ezBarKg ?? 5.5,
      },
      tennisKneeState: {
        currentPhase: 1,
        completedDrillsCount: 0,
        recentStabilityLog: (prevTk?.recentStabilityLog || []).filter(
          (e) => e.date >= officialStartDate
        ),
        greenLightTests: {
          lateral_step_down: false,
          single_leg_wall_sit: false,
          single_leg_hop_stick: false,
          lateral_skater_stick: false,
        },
        onCourtStage: {
          s19_20_mini: false,
          s21_22_rally: false,
          s23_24_match: false,
        },
      },
      nutritionBatchPrefs: {
        servingsMultiplier: prevBatch?.servingsMultiplier === 2 ? 2 : 1,
        checkedShoppingItemsByTrip: keptShoppingByTrip,
        selectedWeekOverride: null,
        supplementsCheckedByDate: keptSupplements,
        cookedTrips: keptCookedTrips,
        cookedStepsByTrip: keptCookedSteps,
      },
      makeTimeState: {
        weeklyPlans: keptWeeklyPlans,
      },
      updatedAt: nowIso,
    },
    lastUpdatedAt: nowIso,
  };
}
