import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Dumbbell,
  ExternalLink,
  Minus,
  Moon,
  Plus,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import { getPosturePhaseConfig } from '../../../data/posturePlan2027';
import {
  getTennisKneePhaseConfig,
  resolveTennisKneeState,
} from '../../../data/tennisKneePlan';
import {
  computeSessionPrescriptions2027,
  getPhaseForSession,
  getSessionPlan2027,
  projectFutureWorkoutForDate,
  resolveWorkoutProgramState,
} from '../../../data/workoutPlan2027';
import { addDaysISO, daysBetweenISO } from '../../../engine/cityEngine';
import { calculatePlateLoading } from '../../../engine/plateCalculator';
import { playGentleChime } from '../../../lib/chime';
import type { ExerciseVisualGuide } from '../../../data/exerciseGuides';
import type { DailyLog, LoggedExercise } from '../../../types/cronica';
import {
  ExerciseGuideModal,
  ExerciseGuideThumbButton,
} from '../../barracks/ExerciseGuideModal';
import { SmoothCollapse } from '../SmoothCollapse';
import type { AppTabId } from '../TodayDashboard';

interface DailyFitnessBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  isFuture?: boolean;
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

export const DailyFitnessBlock: React.FC<DailyFitnessBlockProps> = ({
  activeDate,
  activeLog,
  isFuture = false,
  onOpenTab,
}) => {
  const { state, todayISO, officialStartDate, addWorkout, toggleHabit, toggleRestDay, logTennisKneeDrill } = useCronica();

  const [openRow, setOpenRow] = useState<'back' | 'workout' | 'knee' | null>(null);
  const [backChecked, setBackChecked] = useState<Record<string, boolean>>({});
  const [kneeChecked, setKneeChecked] = useState<Record<string, boolean>>({});
  const [workoutExChecked, setWorkoutExChecked] = useState<Record<string, boolean>>({});
  const [weightOverrides, setWeightOverrides] = useState<Record<string, number>>({});
  const [repsOverrides, setRepsOverrides] = useState<Record<string, number>>({});
  const [swappedSessionNum, setSwappedSessionNum] = useState<number | null>(null);
  const [showSwapPicker, setShowSwapPicker] = useState(false);
  const [kneePainFree, setKneePainFree] = useState(true);

  // Reset local day-specific exercise checkmarks whenever user switches dates on the week strip!
  useEffect(() => {
    setBackChecked({});
    setKneeChecked({});
    setSwappedSessionNum(null);
    setShowSwapPicker(false);
  }, [activeDate]);
  const [activeGuide, setActiveGuide] = useState<{
    guide: ExerciseVisualGuide;
    title?: string;
  } | null>(null);

  const [timerLabel, setTimerLabel] = useState<string | null>(null);
  const [timerSecLeft, setTimerSecLeft] = useState(0);

  useEffect(() => {
    if (timerSecLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimerSecLeft((s) => {
        if (s <= 1) {
          playGentleChime('step');
          setTimerLabel(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerSecLeft]);

  const startHoldTimer = (label: string, sec: number) => {
    setTimerLabel(label);
    setTimerSecLeft(sec);
    playGentleChime('step');
  };

  const programState = useMemo(
    () => resolveWorkoutProgramState(state.profile.workoutProgramState),
    [state.profile.workoutProgramState]
  );

  const equipmentConfig = useMemo(
    () => ({
      dumbbellHandleKg: programState.dumbbellHandleKg,
      ezBarKg: programState.ezBarKg,
    }),
    [programState.dumbbellHandleKg, programState.ezBarKg]
  );

  // Project upcoming workout session (#1..#260) realistically when previewing a future date!
  const futureProjection = useMemo(
    () =>
      isFuture
        ? projectFutureWorkoutForDate(
            activeDate,
            todayISO,
            programState,
            state.workouts,
            state.dailyLogs,
            addDaysISO,
            daysBetweenISO,
            officialStartDate
          )
        : null,
    [isFuture, activeDate, todayISO, programState, state.workouts, state.dailyLogs, officialStartDate]
  );

  const displayedSessionNumber = futureProjection
    ? futureProjection.sessionNumber
    : swappedSessionNum ?? programState.currentSessionNumber;
  const isProjectedFutureRest = Boolean(futureProjection?.isProjectedRestDay);

  // Sessions in the current 5-session weekly cycle so user can freely swap session order!
  const cycleSessionOptions = useMemo(() => {
    const baseNum = programState.currentSessionNumber;
    const cycleStart = Math.floor((baseNum - 1) / 5) * 5 + 1;
    return Array.from({ length: 5 }, (_, i) => cycleStart + i)
      .filter((n) => n >= 1 && n <= 260)
      .map((n) => getSessionPlan2027(n));
  }, [programState.currentSessionNumber]);

  const currentPhase = useMemo(
    () => getPhaseForSession(displayedSessionNumber).phase,
    [displayedSessionNumber]
  );

  const postureConfig = useMemo(() => getPosturePhaseConfig(currentPhase), [currentPhase]);
  const postureExercises = useMemo(() => {
    if (!isFuture && activeLog.planMode === 'B') {
      return postureConfig.exercises.filter((e) => e.includedInPlanB);
    }
    return postureConfig.exercises;
  }, [postureConfig, activeLog.planMode, isFuture]);
  const postureDurationMin =
    !isFuture && activeLog.planMode === 'B'
      ? postureConfig.planBDurationMin
      : postureConfig.planADurationMin;

  const backDoneOnDate = useMemo(
    () =>
      !isFuture &&
      Boolean(
        activeLog.habits.back_routine ||
          state.workouts.some((w) => w.date === activeDate && w.templateId === 'back_only')
      ),
    [isFuture, activeLog.habits.back_routine, state.workouts, activeDate]
  );

  const sessionPlan = useMemo(
    () => getSessionPlan2027(displayedSessionNumber),
    [displayedSessionNumber]
  );

  const prescriptions = useMemo(
    () => computeSessionPrescriptions2027(sessionPlan, state.workouts, equipmentConfig),
    [sessionPlan, state.workouts, equipmentConfig]
  );

  const [fitronicLevel, setFitronicLevel] = useState<number>(sessionPlan.defaultTreadmillLevel || 6);
  const [fitronicKm, setFitronicKm] = useState<number>(sessionPlan.defaultTreadmillKm || 2.5);

  useEffect(() => {
    setFitronicLevel(sessionPlan.defaultTreadmillLevel || 6);
    setFitronicKm(sessionPlan.defaultTreadmillKm || 2.5);
    setWeightOverrides({});
    setRepsOverrides({});
    setWorkoutExChecked({});
  }, [sessionPlan.sessionNumber, sessionPlan.defaultTreadmillLevel, sessionPlan.defaultTreadmillKm]);

  const dateMainWorkout = useMemo(
    () => state.workouts.find((w) => w.date === activeDate && w.templateId !== 'back_only') || null,
    [state.workouts, activeDate]
  );
  const isRestDayOnDate = programState.restDaysLogged.includes(activeDate);
  const workoutDoneOrRest = Boolean(
    dateMainWorkout || isRestDayOnDate || activeLog.habits.workout_cardio
  );

  const tennisState = useMemo(
    () => resolveTennisKneeState(state.profile.tennisKneeState),
    [state.profile.tennisKneeState]
  );
  const tennisConfig = useMemo(
    () => getTennisKneePhaseConfig(tennisState.currentPhase),
    [tennisState.currentPhase]
  );
  const kneeDoneOnDate = useMemo(
    () => tennisState.recentStabilityLog.some((e) => e.date === activeDate),
    [tennisState.recentStabilityLog, activeDate]
  );

  const handleFinishBackRoutine = () => {
    const alreadyLoggedEntry = state.workouts.some(
      (w) => w.date === activeDate && w.templateId === 'back_only'
    );
    if (!alreadyLoggedEntry) {
      addWorkout({
        date: activeDate,
        templateId: 'back_only',
        title: `Postură Faza ${currentPhase} · Plan ${activeLog.planMode}`,
        durationMin: postureDurationMin,
        totalVolumeKg: 0,
        kneePainFree: true,
        exercises: [],
        notes: `${postureExercises.length} exerciții din Dashboard Azi`,
      });
    } else if (!activeLog.habits.back_routine) {
      toggleHabit('back_routine', activeDate);
    }
    playGentleChime('complete');
    setOpenRow(null);
  };

  const handleFinishMainWorkout = () => {
    const loggedExercises: LoggedExercise[] = prescriptions.map((p) => {
      const platesKg =
        weightOverrides[p.spec.id] !== undefined
          ? weightOverrides[p.spec.id]
          : p.suggestedPlatesKg;
      const actualReps =
        repsOverrides[p.spec.id] !== undefined
          ? repsOverrides[p.spec.id]
          : p.spec.repsMin;
      const reachedTopReps = actualReps >= p.spec.repsMax;
      return {
        exerciseId: p.spec.id,
        name: p.spec.name,
        targetSets: p.prescribedSets,
        targetReps: p.spec.repsLabel,
        readyToProgress: reachedTopReps,
        sets: Array.from({ length: p.prescribedSets }, (_, i) => ({
          setNumber: i + 1,
          weightKg: platesKg,
          reps: actualReps,
          done: true,
        })),
      };
    });

    const totalVolumeKg = loggedExercises.reduce((sum, ex, idx) => {
      const spec = sessionPlan.exercises[idx];
      if (!spec || spec.equipment === 'treadmill') return sum;
      return (
        sum +
        ex.sets.reduce((sSum, s) => {
          const plateInfo = calculatePlateLoading(spec.equipment, s.weightKg, equipmentConfig);
          const sideMul = spec.perSide ? 2 : 1;
          return sSum + plateInfo.tonnageLoadKg * s.reps * sideMul;
        }, 0)
      );
    }, 0);

    addWorkout({
      date: activeDate,
      templateId: sessionPlan.legacyTemplateId,
      title: `S#${sessionPlan.sessionNumber} · ${sessionPlan.shortTitle}`,
      durationMin: sessionPlan.estimatedMin,
      totalVolumeKg: Math.round(totalVolumeKg),
      treadmillKm: sessionPlan.hasTreadmill ? fitronicKm : 0,
      treadmillIncline: sessionPlan.hasTreadmill ? fitronicLevel : 0,
      kneePainFree,
      exercises: loggedExercises,
      sessionNumber: sessionPlan.sessionNumber,
      sessionType: sessionPlan.sessionType,
      cycleNumber: sessionPlan.cycleNumber,
      phaseNumber: sessionPlan.phase.phase,
      isDeload: sessionPlan.isDeload,
      warmupDone: true,
      cooldownDone: true,
    });

    playGentleChime('complete');
    setSwappedSessionNum(null);
    setShowSwapPicker(false);
    setOpenRow(null);
  };

  const handleLogQuickCardioOnly = () => {
    addWorkout({
      date: activeDate,
      templateId: 'treadmill',
      title: `Cardio Bandă · ${fitronicKm} km (Nivel ${fitronicLevel})`,
      durationMin: 30,
      totalVolumeKg: 0,
      treadmillKm: fitronicKm,
      treadmillIncline: fitronicLevel,
      kneePainFree,
      exercises: [],
      notes: 'Sesiune doar cardio din Dashboard Azi (coada de forță rămâne intactă)',
    });
    playGentleChime('complete');
    setShowSwapPicker(false);
    setOpenRow(null);
  };

  const movementCountDone =
    (backDoneOnDate ? 1 : 0) + (workoutDoneOrRest ? 1 : 0) + (kneeDoneOnDate ? 1 : 0);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#7D8984]">
            Mișcare
          </h2>
          <div className="flex items-center gap-1">
            {[backDoneOnDate, workoutDoneOrRest, kneeDoneOnDate].map((ok, i) => (
              <span
                key={i}
                className={`h-1.5 w-4 rounded-full transition-all duration-500 ${
                  ok
                    ? 'bg-gradient-to-r from-[#E06D53] to-[#38A169]'
                    : 'bg-black/[0.08] dark:bg-white/12'
                }`}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab('fitness')}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#D15B41] transition hover:opacity-80 dark:text-[#F08D76]"
        >
          <span>Sală completă</span>
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      {timerSecLeft > 0 && (
        <div className="animate-ios-pop flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#E06D53]/15 to-[#E09132]/15 px-3.5 py-2 text-xs text-[#B54B34] dark:text-[#F08D76]">
          <span className="inline-flex items-center gap-1.5 font-bold tabular-nums">
            <Timer className="h-3.5 w-3.5 animate-pulse" />
            {timerLabel}: {Math.floor(timerSecLeft / 60)}:
            {String(timerSecLeft % 60).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => {
              setTimerSecLeft(0);
              setTimerLabel(null);
            }}
            className="font-bold underline"
          >
            Oprește
          </button>
        </div>
      )}

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FBF1EC]/92 via-[#F7F4EC]/90 to-[#F9F2E8]/90 dark:divide-white/10 dark:border-[#F58C73]/22 dark:from-[#2C1C23]/90 dark:via-[#18252F]/88 dark:to-[#13232B]/88">
        {/* Vibrant Terracotta-Coral Top Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#E06D53] via-[#F29C7E] to-[#E09132]" />

        {/* ROW 1: BACK / POSTURE ROUTINE */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <button
              type="button"
              disabled={isFuture}
              onClick={() => {
                if (!isFuture) toggleHabit('back_routine', activeDate);
              }}
              aria-label="Bifează rutina de spate"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 disabled:cursor-default disabled:opacity-55 ${
                backDoneOnDate
                  ? 'animate-check-pop border-[#38A169] bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.3)]'
                  : 'border-[#D3CEC2] hover:border-[#38A169] dark:border-[#58655E]'
              }`}
            >
              {backDoneOnDate && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'back' ? null : 'back'))}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div
                  className={`truncate text-[14px] font-bold ${
                    backDoneOnDate
                      ? 'text-[#7D8984] line-through'
                      : 'text-[#18221F] dark:text-white'
                  }`}
                >
                  Rutina de Spate
                </div>
                <div className="truncate text-xs text-[#7D8984]">
                  Plan {activeLog.planMode} · {postureExercises.length} exerciții · ~
                  {postureDurationMin} min · Faza {currentPhase}
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                  openRow === 'back' ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <SmoothCollapse open={openRow === 'back'}>
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="divide-y divide-black/[0.05] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/5 dark:bg-[#12222B]/90">
                {postureExercises.map((ex) => {
                  const done = Boolean(backChecked[ex.id]);
                  const presc =
                    activeLog.planMode === 'B' && ex.planBPrescription
                      ? ex.planBPrescription
                      : ex.prescription;
                  return (
                    <div key={ex.id} className="flex items-start gap-2.5 py-2.5">
                      {!isFuture && (
                        <button
                          type="button"
                          onClick={() =>
                            setBackChecked((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                          }
                          className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                            done
                              ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                              : 'border-[#D3CEC2] dark:border-[#58655E]'
                          }`}
                        >
                          {done && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                      )}
                      <ExerciseGuideThumbButton
                        exerciseId={ex.id}
                        exerciseName={ex.name}
                        size="sm"
                        onOpen={(guide, title) => setActiveGuide({ guide, title })}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              !isFuture && done
                                ? 'text-[#7D8984] line-through'
                                : 'text-[#18221F] dark:text-white'
                            }`}
                          >
                            {ex.order}. {ex.name}
                          </span>
                          <span className="shrink-0 text-[11px] font-bold text-[#2E856E] tabular-nums dark:text-[#52BFA0]">
                            {presc}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[#7D8984]">
                          {ex.cue}
                        </div>
                        {!isFuture && ex.timerSec && (
                          <button
                            type="button"
                            onClick={() => startHoldTimer(ex.name, ex.timerSec!)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#2E856E]/10 px-2.5 py-0.5 text-[10.5px] font-bold text-[#2E856E] dark:bg-[#52BFA0]/18 dark:text-[#52BFA0]"
                          >
                            <Timer className="h-3 w-3" /> Timer {ex.timerSec}s
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isFuture ? (
                <div className="mt-2.5 text-center text-[11px] font-medium text-[#1D6E8A] dark:text-[#7FD3EE]">
                  Mod previzualizare · apasă pe orice miniatură pentru a vedea animația exercițiului.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishBackRoutine}
                  className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                    backDoneOnDate
                      ? 'bg-[#38A169]/15 text-[#227248] dark:text-[#61CF93]'
                      : 'bg-gradient-to-r from-[#2E856E] to-[#38A169] text-white shadow-sm'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  {backDoneOnDate ? 'Rutina de spate salvată ✓' : 'Finalizează rutina de spate ✓'}
                </button>
              )}
            </div>
          </SmoothCollapse>
        </div>

        {/* ROW 2: TODAY'S MAIN WORKOUT (#1..#260) */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'workout' ? null : 'workout'))}
              aria-label="Deschide antrenamentul de azi"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
                !isFuture && (dateMainWorkout || activeLog.habits.workout_cardio)
                  ? 'animate-check-pop bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.3)]'
                  : isRestDayOnDate || isProjectedFutureRest
                    ? 'bg-gradient-to-br from-[#7269C4] to-[#9D95E8] text-white shadow-xs'
                    : 'bg-gradient-to-br from-[#E06D53] to-[#F29C7E] text-white shadow-[0_4px_12px_rgba(224,109,83,0.34)]'
              }`}
            >
              {!isFuture && (dateMainWorkout || activeLog.habits.workout_cardio) ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : isRestDayOnDate || isProjectedFutureRest ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Dumbbell className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'workout' ? null : 'workout'))}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div
                  className={`truncate text-[14px] font-bold ${
                    !isFuture && dateMainWorkout
                      ? 'text-[#7D8984] line-through'
                      : 'text-[#18221F] dark:text-white'
                  }`}
                >
                  {!isFuture && dateMainWorkout
                    ? `${dateMainWorkout.title} · Finalizat ✓`
                    : isFuture && isProjectedFutureRest
                      ? 'Zi de recuperare & gătit (estimat)'
                      : isRestDayOnDate
                        ? 'Zi de pauză activă'
                        : `#${sessionPlan.sessionNumber} · ${sessionPlan.shortTitle}${isFuture ? ' (estimat)' : ''}`}
                </div>
                <div className="truncate text-xs text-[#7D8984] tabular-nums">
                  {!isFuture && dateMainWorkout
                    ? `${dateMainWorkout.durationMin} min${dateMainWorkout.totalVolumeKg > 0 ? ` · ${dateMainWorkout.totalVolumeKg} kg volum` : ''}`
                    : isFuture && isProjectedFutureRest
                      ? `Următoarea sesiune: #${sessionPlan.sessionNumber} ${sessionPlan.shortTitle} (apasă pt. previzualizare)`
                      : isRestDayOnDate
                        ? `Următoarea sesiune: #${sessionPlan.sessionNumber} ${sessionPlan.shortTitle}`
                        : `${prescriptions.length} exerciții · ~${sessionPlan.estimatedMin} min · Faza ${sessionPlan.phase.phase}${sessionPlan.isDeload ? ' · Deload' : ''}`}
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                  openRow === 'workout' ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <SmoothCollapse open={openRow === 'workout'}>
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              {dateMainWorkout ? (
                <div className="rounded-2xl bg-[#38A169]/12 p-3.5 text-xs text-[#227248] dark:bg-[#61CF93]/15 dark:text-[#61CF93]">
                  <div className="font-bold">
                    ✓ {dateMainWorkout.title} a fost salvat în jurnal și sincronizat în Sală & Statistici.
                  </div>
                  <div className="mt-1 opacity-85">
                    Următoarea sesiune din plan este #{sessionPlan.sessionNumber} ({sessionPlan.shortTitle}).
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Flexible Session Swap / Cardio-Only Bar */}
                  {!isFuture && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#56635E] dark:text-[#9CB8B1]">
                          Sesiunea #{sessionPlan.sessionNumber} · {sessionPlan.shortTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowSwapPicker((v) => !v)}
                          className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[10.5px] font-bold text-[#18221F] transition hover:bg-black/10 dark:bg-white/10 dark:text-[#D5E6E1]"
                        >
                          {showSwapPicker ? 'Închide opțiuni' : 'Schimbă sesiunea / Doar cardio'}
                        </button>
                      </div>

                      {showSwapPicker && (
                        <div className="animate-ios-pop space-y-2 rounded-2xl border border-black/[0.06] bg-[#FAF7F0]/90 p-2.5 dark:border-white/10 dark:bg-[#10212A]/90">
                          <div className="flex flex-wrap gap-1.5">
                            {cycleSessionOptions.map((opt) => {
                              const alreadyDone = programState.completedSessionNumbers.includes(
                                opt.sessionNumber
                              );
                              const activeOpt = opt.sessionNumber === sessionPlan.sessionNumber;
                              return (
                                <button
                                  key={opt.sessionNumber}
                                  type="button"
                                  onClick={() => {
                                    setSwappedSessionNum(opt.sessionNumber);
                                    setShowSwapPicker(false);
                                  }}
                                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                                    activeOpt
                                      ? 'bg-[#E06D53] text-white'
                                      : alreadyDone
                                        ? 'bg-[#38A169]/15 text-[#227248] dark:text-[#61CF93]'
                                        : 'bg-black/[0.05] text-[#18221F] hover:bg-black/10 dark:bg-white/10 dark:text-[#D5E6E1]'
                                  }`}
                                >
                                  #{opt.sessionNumber} {opt.shortTitle}
                                  {alreadyDone ? ' ✓' : ''}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={handleLogQuickCardioOnly}
                            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#2F95B8]/16 py-1.5 text-[11px] font-bold text-[#1D6E8A] transition hover:bg-[#2F95B8]/24 dark:bg-[#59CCF0]/18 dark:text-[#7FD3EE]"
                          >
                            Loghează doar Cardio / Bandă azi (fără să sari sesiunea de forță)
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="divide-y divide-black/[0.05] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/5 dark:bg-[#12222B]/90">
                    {prescriptions.map((p) => {
                      const done = Boolean(workoutExChecked[p.spec.id]);
                      const currentPlatesKg =
                        weightOverrides[p.spec.id] !== undefined
                          ? weightOverrides[p.spec.id]
                          : p.suggestedPlatesKg;
                      const livePlatePlan = calculatePlateLoading(
                        p.spec.equipment,
                        currentPlatesKg,
                        equipmentConfig
                      );
                      const isWeighted =
                        p.spec.equipment === 'two-dumbbells' ||
                        p.spec.equipment === 'one-dumbbell' ||
                        p.spec.equipment === 'ez-bar';

                      return (
                        <div key={p.spec.id} className="flex items-start gap-2.5 py-2.5">
                          {!isFuture && (
                            <button
                              type="button"
                              onClick={() =>
                                setWorkoutExChecked((prev) => ({
                                  ...prev,
                                  [p.spec.id]: !prev[p.spec.id],
                                }))
                              }
                              className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                                done
                                  ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                                  : 'border-[#D3CEC2] dark:border-[#58655E]'
                              }`}
                            >
                              {done && <Check className="h-3 w-3 stroke-[3]" />}
                            </button>
                          )}

                          <ExerciseGuideThumbButton
                            exerciseId={p.spec.id}
                            exerciseName={p.spec.name}
                            size="sm"
                            onOpen={(guide, title) => setActiveGuide({ guide, title })}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={`text-xs font-semibold ${
                                  !isFuture && done
                                    ? 'text-[#7D8984] line-through'
                                    : 'text-[#18221F] dark:text-white'
                                }`}
                              >
                                {p.spec.name}
                              </span>
                              <span className="shrink-0 text-[11px] font-bold text-[#E06D53] tabular-nums dark:text-[#F08D76]">
                                {p.prescribedSets}×{p.spec.repsLabel}
                              </span>
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#7D8984]">
                              <span>Bancă: {p.spec.benchAngle}</span>
                              <span>·</span>
                              <span>{livePlatePlan.badgeText}</span>
                              {p.progressionBadge && (
                                <span className="font-semibold text-[#227248] dark:text-[#61CF93]">
                                  · {p.progressionBadge}
                                </span>
                              )}
                            </div>

                            {!isFuture && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                {isWeighted && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10.5px] text-[#7D8984]">Discuri:</span>
                                    <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] px-1.5 py-0.5 dark:bg-white/10">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setWeightOverrides((prev) => ({
                                            ...prev,
                                            [p.spec.id]: Math.max(0, currentPlatesKg - 2),
                                          }))
                                        }
                                        aria-label="Scade 2 kg discuri"
                                        className="flex h-5 w-5 items-center justify-center rounded-full text-[#56635E] hover:bg-black/10 dark:text-[#CFD7D2]"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <span className="min-w-[40px] text-center text-[11px] font-bold text-[#18221F] tabular-nums dark:text-white">
                                        {currentPlatesKg} kg
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setWeightOverrides((prev) => ({
                                            ...prev,
                                            [p.spec.id]: Math.min(
                                              livePlatePlan.maxPlatesKg,
                                              currentPlatesKg + 2
                                            ),
                                          }))
                                        }
                                        aria-label="Adaugă 2 kg discuri"
                                        className="flex h-5 w-5 items-center justify-center rounded-full text-[#56635E] hover:bg-black/10 dark:text-[#CFD7D2]"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>
                                    <span className="text-[10px] text-[#7D8984] tabular-nums">
                                      ({livePlatePlan.totalLoadKg}kg)
                                    </span>
                                  </div>
                                )}

                                {p.spec.equipment !== 'treadmill' && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10.5px] text-[#7D8984]">Rep:</span>
                                    <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] px-1.5 py-0.5 dark:bg-white/10">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const curRep =
                                            repsOverrides[p.spec.id] ?? p.spec.repsMin;
                                          setRepsOverrides((prev) => ({
                                            ...prev,
                                            [p.spec.id]: Math.max(1, curRep - 1),
                                          }));
                                        }}
                                        aria-label="Scade 1 repetare"
                                        className="flex h-5 w-5 items-center justify-center rounded-full text-[#56635E] hover:bg-black/10 dark:text-[#CFD7D2]"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <span
                                        className={`min-w-[26px] text-center text-[11px] font-bold tabular-nums ${
                                          (repsOverrides[p.spec.id] ?? p.spec.repsMin) >=
                                          p.spec.repsMax
                                            ? 'text-[#227248] dark:text-[#61CF93]'
                                            : 'text-[#18221F] dark:text-white'
                                        }`}
                                      >
                                        {repsOverrides[p.spec.id] ?? p.spec.repsMin}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const curRep =
                                            repsOverrides[p.spec.id] ?? p.spec.repsMin;
                                          setRepsOverrides((prev) => ({
                                            ...prev,
                                            [p.spec.id]: Math.min(50, curRep + 1),
                                          }));
                                        }}
                                        aria-label="Adaugă 1 repetare"
                                        className="flex h-5 w-5 items-center justify-center rounded-full text-[#56635E] hover:bg-black/10 dark:text-[#CFD7D2]"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {sessionPlan.hasTreadmill && (
                    <div className="rounded-2xl bg-[#FAF7F0]/90 p-3 text-xs dark:bg-[#12222B]/90">
                      <div className="font-bold text-[#18221F] dark:text-white">
                        Bandă Fitronic D6000
                      </div>
                      {sessionPlan.treadmillPrescription && (
                        <div className="mt-0.5 text-[11px] text-[#7D8984]">
                          {sessionPlan.treadmillPrescription}
                        </div>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <label className="flex items-center justify-between rounded-xl bg-black/[0.04] px-2.5 py-1.5 dark:bg-white/10">
                          <span className="text-[11px] text-[#7D8984]">Nivel (1–20)</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={fitronicLevel}
                            onChange={(e) =>
                              setFitronicLevel(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                            }
                            className="w-12 bg-transparent text-right font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-xl bg-black/[0.04] px-2.5 py-1.5 dark:bg-white/10">
                          <span className="text-[11px] text-[#7D8984]">Distanță (km)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={30}
                            value={fitronicKm}
                            onChange={(e) => setFitronicKm(Math.max(0, Number(e.target.value) || 0))}
                            className="w-12 bg-transparent text-right font-bold text-[#18221F] outline-none tabular-nums dark:text-white"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {isFuture ? (
                    <div className="rounded-2xl bg-[#2F95B8]/10 px-3.5 py-2.5 text-center text-[11px] font-medium text-[#1D6E8A] dark:bg-[#5CC3E3]/14 dark:text-[#7FD3EE]">
                      {isProjectedFutureRest
                        ? `Duminica și Miercurea sunt zile estimate de recuperare & gătit — următoarea sesiune va fi #${sessionPlan.sessionNumber} (${sessionPlan.shortTitle}).`
                        : `Estimare bazată pe ritmul de 5 antrenamente/săptămână · poți previzualiza animația oricărui exercițiu.`}
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setKneePainFree((v) => !v)}
                        className="flex items-center gap-2 text-xs text-[#56635E] dark:text-[#9AA7A1]"
                      >
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            kneePainFree
                              ? 'border-[#38A169] bg-[#38A169] text-white'
                              : 'border-[#D3CEC2] dark:border-[#58655E]'
                          }`}
                        >
                          {kneePainFree && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span>Genunchi & rotule fără durere azi</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleFinishMainWorkout}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E06D53] to-[#D15B41] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(224,109,83,0.3)] transition hover:brightness-105 active:scale-[0.98]"
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          Finalizează Sesiunea #{sessionPlan.sessionNumber}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleRestDay(activeDate);
                            setOpenRow(null);
                          }}
                          className={`rounded-full px-3.5 py-2.5 text-xs font-bold transition active:scale-95 ${
                            isRestDayOnDate
                              ? 'bg-[#7269C4]/18 text-[#5B52A8] dark:text-[#9E96EB]'
                              : 'bg-black/[0.05] text-[#56635E] hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]'
                          }`}
                        >
                          {isRestDayOnDate ? 'Anulează pauza' : 'Zi de pauză'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenTab('fitness')}
                        className="flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-[#7D8984] hover:text-[#2E856E]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Deschide cronometru de pauze & ghid vizual în Sală →
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </SmoothCollapse>
        </div>

        {/* ROW 3: TENNIS KNEE / PATELLA PROTECTION */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'knee' ? null : 'knee'))}
              aria-label="Deschide protocolul rotulă"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
                kneeDoneOnDate
                  ? 'animate-check-pop bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.3)]'
                  : 'bg-[#2E856E]/12 text-[#2E856E] dark:bg-[#52BFA0]/18 dark:text-[#52BFA0]'
              }`}
            >
              {kneeDoneOnDate ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'knee' ? null : 'knee'))}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div
                  className={`truncate text-[14px] font-bold ${
                    kneeDoneOnDate
                      ? 'text-[#7D8984] line-through'
                      : 'text-[#18221F] dark:text-white'
                  }`}
                >
                  Protecție Rotulă · Tenis
                </div>
                <div className="truncate text-xs text-[#7D8984]">
                  Faza {tennisConfig.phase} · {tennisConfig.drills.length} exerciții ·{' '}
                  {tennisConfig.shortTitle}
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                  openRow === 'knee' ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <SmoothCollapse open={openRow === 'knee'}>
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="divide-y divide-black/[0.05] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/5 dark:bg-[#12222B]/90">
                {tennisConfig.drills.map((drill) => {
                  const done = Boolean(kneeChecked[drill.id]);
                  return (
                    <div key={drill.id} className="flex items-start gap-2.5 py-2.5">
                      {!isFuture && (
                        <button
                          type="button"
                          onClick={() =>
                            setKneeChecked((prev) => ({ ...prev, [drill.id]: !prev[drill.id] }))
                          }
                          className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                            done
                              ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                              : 'border-[#D3CEC2] dark:border-[#58655E]'
                          }`}
                        >
                          {done && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                      )}
                      <ExerciseGuideThumbButton
                        exerciseId={drill.id}
                        exerciseName={drill.name}
                        size="sm"
                        onOpen={(guide, title) => setActiveGuide({ guide, title })}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              !isFuture && done
                                ? 'text-[#7D8984] line-through'
                                : 'text-[#18221F] dark:text-white'
                            }`}
                          >
                            {drill.order}. {drill.name}
                          </span>
                          <span className="shrink-0 text-[11px] font-bold text-[#2E856E] tabular-nums dark:text-[#52BFA0]">
                            {drill.prescription}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[#7D8984]">
                          {drill.cue}
                        </div>
                        {!isFuture && drill.timerSec && (
                          <button
                            type="button"
                            onClick={() => startHoldTimer(drill.name, drill.timerSec!)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#2E856E]/10 px-2.5 py-0.5 text-[10.5px] font-bold text-[#2E856E] dark:bg-[#52BFA0]/18 dark:text-[#52BFA0]"
                          >
                            <Timer className="h-3 w-3" /> Timer {drill.timerSec}s
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isFuture ? (
                <div className="mt-2.5 text-center text-[11px] font-medium text-[#1D6E8A] dark:text-[#7FD3EE]">
                  Mod previzualizare · apasă pe orice miniatură pentru animație.
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      logTennisKneeDrill(true, activeDate);
                      playGentleChime('complete');
                      setOpenRow(null);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {kneeDoneOnDate ? 'Rotule stabile salvat ✓' : 'Rotule stabile · Salvează ✓'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logTennisKneeDrill(false, activeDate);
                      setOpenRow(null);
                    }}
                    className="rounded-full bg-black/[0.05] px-3 py-2.5 text-xs font-semibold text-[#56635E] dark:bg-white/10 dark:text-[#CFD7D2]"
                  >
                    Ușor disconfort
                  </button>
                </div>
              )}
            </div>
          </SmoothCollapse>
        </div>

        {/* Subtle Completed Counter Footer when all 3 are done */}
        {movementCountDone === 3 && (
          <div className="bg-[#38A169]/10 px-4 py-2 text-center text-[11px] font-bold text-[#227248] dark:text-[#61CF93]">
            ✓ Tot blocul de mișcare de azi este complet!
          </div>
        )}
      </div>

      <ExerciseGuideModal
        guide={activeGuide?.guide ?? null}
        displayTitle={activeGuide?.title}
        onClose={() => setActiveGuide(null)}
      />
    </section>
  );
};
