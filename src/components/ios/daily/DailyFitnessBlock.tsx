import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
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
  resolveWorkoutProgramState,
} from '../../../data/workoutPlan2027';
import { calculatePlateLoading } from '../../../engine/plateCalculator';
import { playGentleChime } from '../../../lib/chime';
import type { DailyLog, LoggedExercise } from '../../../types/cronica';
import type { AppTabId } from '../TodayDashboard';

interface DailyFitnessBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

export const DailyFitnessBlock: React.FC<DailyFitnessBlockProps> = ({
  activeDate,
  activeLog,
  onOpenTab,
}) => {
  const {
    state,
    addWorkout,
    toggleHabit,
    toggleRestDay,
    logTennisKneeDrill,
  } = useCronica();

  const [openRow, setOpenRow] = useState<'back' | 'workout' | 'knee' | null>(null);

  // Local lightweight check states for in-place execution
  const [backChecked, setBackChecked] = useState<Record<string, boolean>>({});
  const [kneeChecked, setKneeChecked] = useState<Record<string, boolean>>({});
  const [workoutExChecked, setWorkoutExChecked] = useState<Record<string, boolean>>({});
  const [weightOverrides, setWeightOverrides] = useState<Record<string, number>>({});
  const [kneePainFree, setKneePainFree] = useState(true);

  // Shared subtle step countdown timer (for posture holds & knee holds)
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

  const currentPhase = useMemo(
    () => getPhaseForSession(programState.currentSessionNumber).phase,
    [programState.currentSessionNumber]
  );

  // 1. Back / Posture routine data (auto-syncs with Plan A / Plan B!)
  const postureConfig = useMemo(() => getPosturePhaseConfig(currentPhase), [currentPhase]);
  const postureExercises = useMemo(() => {
    if (activeLog.planMode === 'B') {
      return postureConfig.exercises.filter((e) => e.includedInPlanB);
    }
    return postureConfig.exercises;
  }, [postureConfig, activeLog.planMode]);
  const postureDurationMin =
    activeLog.planMode === 'B' ? postureConfig.planBDurationMin : postureConfig.planADurationMin;

  const backDoneOnDate = useMemo(
    () =>
      Boolean(
        activeLog.habits.back_routine ||
          state.workouts.some((w) => w.date === activeDate && w.templateId === 'back_only')
      ),
    [activeLog.habits.back_routine, state.workouts, activeDate]
  );

  // 2. Main 2027 Session (#1..#260) data
  const sessionPlan = useMemo(
    () => getSessionPlan2027(programState.currentSessionNumber),
    [programState.currentSessionNumber]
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

  // 3. Tennis Knee Stabilization data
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
      return {
        exerciseId: p.spec.id,
        name: p.spec.name,
        targetSets: p.prescribedSets,
        targetReps: p.spec.repsLabel,
        readyToProgress: true,
        sets: Array.from({ length: p.prescribedSets }, (_, i) => ({
          setNumber: i + 1,
          weightKg: platesKg,
          reps: p.spec.repsMax,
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
    setOpenRow(null);
  };

  const movementCountDone =
    (backDoneOnDate ? 1 : 0) + (workoutDoneOrRest ? 1 : 0) + (kneeDoneOnDate ? 1 : 0);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
          Mișcare · {movementCountDone}/3
        </h2>
        <button
          type="button"
          onClick={() => onOpenTab('fitness')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#007AFF] dark:text-[#409CFF]"
        >
          <span>Sală completă</span>
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      {/* Subtle floating hold timer pill when running inside any movement row */}
      {timerSecLeft > 0 && (
        <div className="flex items-center justify-between rounded-2xl bg-[#007AFF]/10 px-3.5 py-2 text-xs text-[#007AFF] dark:bg-[#007AFF]/20 dark:text-[#64D2FF]">
          <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
            <Timer className="h-3.5 w-3.5" />
            {timerLabel}: {Math.floor(timerSecLeft / 60)}:
            {String(timerSecLeft % 60).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => {
              setTimerSecLeft(0);
              setTimerLabel(null);
            }}
            className="font-semibold underline"
          >
            Oprește
          </button>
        </div>
      )}

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        {/* ROW 1: BACK / POSTURE ROUTINE */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <button
              type="button"
              onClick={() => toggleHabit('back_routine', activeDate)}
              aria-label="Bifează rutina de spate"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
                backDoneOnDate
                  ? 'border-[#34C759] bg-[#34C759] text-white'
                  : 'border-[#D1D1D6] dark:border-[#636366]'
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
                  className={`truncate text-[14px] font-semibold ${
                    backDoneOnDate
                      ? 'text-[#86868B] line-through'
                      : 'text-[#1D1D1F] dark:text-white'
                  }`}
                >
                  Rutina de Spate
                </div>
                <div className="truncate text-xs text-[#86868B]">
                  Plan {activeLog.planMode} · {postureExercises.length} exerciții · ~
                  {postureDurationMin} min · Faza {currentPhase}
                </div>
              </div>
              {openRow === 'back' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#86868B]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#86868B]" />
              )}
            </button>
          </div>

          {openRow === 'back' && (
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="divide-y divide-black/[0.05] rounded-2xl bg-white/85 px-3 dark:divide-white/5 dark:bg-[#1C1C1E]">
                {postureExercises.map((ex) => {
                  const done = Boolean(backChecked[ex.id]);
                  const presc =
                    activeLog.planMode === 'B' && ex.planBPrescription
                      ? ex.planBPrescription
                      : ex.prescription;
                  return (
                    <div key={ex.id} className="flex items-start gap-2.5 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setBackChecked((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                        }
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                          done
                            ? 'border-[#34C759] bg-[#34C759] text-white'
                            : 'border-[#D1D1D6] dark:border-[#636366]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              done
                                ? 'text-[#86868B] line-through'
                                : 'text-[#1D1D1F] dark:text-white'
                            }`}
                          >
                            {ex.order}. {ex.name}
                          </span>
                          <span className="shrink-0 text-[11px] font-semibold text-[#007AFF] tabular-nums dark:text-[#64D2FF]">
                            {presc}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[#86868B]">
                          {ex.cue}
                        </div>
                        {ex.timerSec && (
                          <button
                            type="button"
                            onClick={() => startHoldTimer(ex.name, ex.timerSec!)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1D1D1F] dark:bg-white/10 dark:text-white"
                          >
                            <Timer className="h-3 w-3" /> Timer {ex.timerSec}s
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleFinishBackRoutine}
                className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
                  backDoneOnDate
                    ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                    : 'bg-[#007AFF] text-white hover:bg-[#0066D6]'
                }`}
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                {backDoneOnDate ? 'Rutina de spate salvată ✓' : 'Finalizează rutina de spate ✓'}
              </button>
            </div>
          )}
        </div>

        {/* ROW 2: TODAY'S MAIN WORKOUT (#1..#260) */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <button
              type="button"
              onClick={() =>
                setOpenRow((r) => (r === 'workout' ? null : 'workout'))
              }
              aria-label="Deschide antrenamentul de azi"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                dateMainWorkout || activeLog.habits.workout_cardio
                  ? 'border-[#34C759] bg-[#34C759] text-white'
                  : isRestDayOnDate
                    ? 'border-[#5856D6] bg-[#5856D6] text-white'
                    : 'border-[#FA114F]/60 text-[#FA114F]'
              }`}
            >
              {dateMainWorkout || activeLog.habits.workout_cardio ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : isRestDayOnDate ? (
                <Moon className="h-3 w-3" />
              ) : (
                <Dumbbell className="h-3 w-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'workout' ? null : 'workout'))}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div
                  className={`truncate text-[14px] font-semibold ${
                    dateMainWorkout
                      ? 'text-[#86868B] line-through'
                      : 'text-[#1D1D1F] dark:text-white'
                  }`}
                >
                  {dateMainWorkout
                    ? `${dateMainWorkout.title} · Finalizat ✓`
                    : isRestDayOnDate
                      ? 'Zi de pauză activă'
                      : `#${sessionPlan.sessionNumber} · ${sessionPlan.shortTitle}`}
                </div>
                <div className="truncate text-xs text-[#86868B] tabular-nums">
                  {dateMainWorkout
                    ? `${dateMainWorkout.durationMin} min${dateMainWorkout.totalVolumeKg > 0 ? ` · ${dateMainWorkout.totalVolumeKg} kg volum` : ''}`
                    : isRestDayOnDate
                      ? `Următoarea sesiune: #${sessionPlan.sessionNumber} ${sessionPlan.shortTitle}`
                      : `${prescriptions.length} exerciții · ~${sessionPlan.estimatedMin} min · Faza ${sessionPlan.phase.phase}${sessionPlan.isDeload ? ' · Deload' : ''}`}
                </div>
              </div>
              {openRow === 'workout' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#86868B]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#86868B]" />
              )}
            </button>
          </div>

          {openRow === 'workout' && (
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              {dateMainWorkout ? (
                <div className="rounded-2xl bg-[#34C759]/10 p-3.5 text-xs text-[#1E7E34] dark:bg-[#30D158]/15 dark:text-[#30D158]">
                  <div className="font-semibold">
                    ✓ {dateMainWorkout.title} a fost salvat în jurnal și sincronizat în Sală & Statistici.
                  </div>
                  <div className="mt-1 opacity-85">
                    Următoarea sesiune din plan este #{sessionPlan.sessionNumber} ({sessionPlan.shortTitle}).
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Prescribed Exercises List with editable kg */}
                  <div className="divide-y divide-black/[0.05] rounded-2xl bg-white/85 px-3 dark:divide-white/5 dark:bg-[#1C1C1E]">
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
                          <button
                            type="button"
                            onClick={() =>
                              setWorkoutExChecked((prev) => ({
                                ...prev,
                                [p.spec.id]: !prev[p.spec.id],
                              }))
                            }
                            className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                              done
                                ? 'border-[#34C759] bg-[#34C759] text-white'
                                : 'border-[#D1D1D6] dark:border-[#636366]'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={`text-xs font-semibold ${
                                  done
                                    ? 'text-[#86868B] line-through'
                                    : 'text-[#1D1D1F] dark:text-white'
                                }`}
                              >
                                {p.spec.name}
                              </span>
                              <span className="shrink-0 text-[11px] font-semibold text-[#FA114F] tabular-nums">
                                {p.prescribedSets}×{p.spec.repsLabel}
                              </span>
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#86868B]">
                              <span>Bancă: {p.spec.benchAngle}</span>
                              <span>·</span>
                              <span>{livePlatePlan.badgeText}</span>
                              {p.progressionBadge && (
                                <span className="font-semibold text-[#248A3D] dark:text-[#30D158]">
                                  · {p.progressionBadge}
                                </span>
                              )}
                            </div>

                            {isWeighted && (
                              <div className="mt-1.5 flex items-center gap-2">
                                <span className="text-[10.5px] text-[#86868B]">Discuri:</span>
                                <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-1.5 py-0.5 dark:bg-white/10">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setWeightOverrides((prev) => ({
                                        ...prev,
                                        [p.spec.id]: Math.max(0, currentPlatesKg - 2),
                                      }))
                                    }
                                    aria-label="Scade 2 kg discuri"
                                    className="flex h-5 w-5 items-center justify-center rounded-full text-[#6E6E73] hover:bg-black/10 dark:text-[#D1D1D6]"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="min-w-[44px] text-center text-[11px] font-bold text-[#1D1D1F] tabular-nums dark:text-white">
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
                                    className="flex h-5 w-5 items-center justify-center rounded-full text-[#6E6E73] hover:bg-black/10 dark:text-[#D1D1D6]"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                                <span className="text-[10.5px] text-[#86868B] tabular-nums">
                                  (total {livePlatePlan.totalLoadKg} kg)
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Treadmill Fitronic D6000 inline controls if session includes treadmill */}
                  {sessionPlan.hasTreadmill && (
                    <div className="rounded-2xl bg-white/85 p-3 text-xs dark:bg-[#1C1C1E]">
                      <div className="font-semibold text-[#1D1D1F] dark:text-white">
                        Bandă Fitronic D6000
                      </div>
                      {sessionPlan.treadmillPrescription && (
                        <div className="mt-0.5 text-[11px] text-[#86868B]">
                          {sessionPlan.treadmillPrescription}
                        </div>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <label className="flex items-center justify-between rounded-xl bg-black/[0.04] px-2.5 py-1.5 dark:bg-white/10">
                          <span className="text-[11px] text-[#86868B]">Nivel (1–20)</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={fitronicLevel}
                            onChange={(e) =>
                              setFitronicLevel(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                            }
                            className="w-12 bg-transparent text-right font-bold text-[#1D1D1F] outline-none tabular-nums dark:text-white"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-xl bg-black/[0.04] px-2.5 py-1.5 dark:bg-white/10">
                          <span className="text-[11px] text-[#86868B]">Distanță (km)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={30}
                            value={fitronicKm}
                            onChange={(e) => setFitronicKm(Math.max(0, Number(e.target.value) || 0))}
                            className="w-12 bg-transparent text-right font-bold text-[#1D1D1F] outline-none tabular-nums dark:text-white"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Knee comfort checkbox */}
                  <button
                    type="button"
                    onClick={() => setKneePainFree((v) => !v)}
                    className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#AEAEB2]"
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded border ${
                        kneePainFree
                          ? 'border-[#34C759] bg-[#34C759] text-white'
                          : 'border-[#D1D1D6] dark:border-[#636366]'
                      }`}
                    >
                      {kneePainFree && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span>Genunchi & rotule fără durere azi</span>
                  </button>

                  {/* Primary Action + Quiet Rest Day */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleFinishMainWorkout}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0066D6] active:scale-[0.98]"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      Finalizează Sesiunea #{sessionPlan.sessionNumber} ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleRestDay(activeDate);
                        setOpenRow(null);
                      }}
                      className={`rounded-full px-3.5 py-2.5 text-xs font-semibold transition active:scale-95 ${
                        isRestDayOnDate
                          ? 'bg-[#5856D6]/15 text-[#5856D6] dark:text-[#7D7AFF]'
                          : 'bg-black/[0.05] text-[#6E6E73] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]'
                      }`}
                    >
                      {isRestDayOnDate ? 'Anulează pauza' : 'Zi de pauză'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTab('fitness')}
                    className="flex w-full items-center justify-center gap-1 text-[11px] font-medium text-[#86868B] hover:text-[#007AFF]"
                  >
                    <Sparkles className="h-3 w-3" />
                    Deschide cronometru de pauze & ghid vizual în Sală →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ROW 3: TENNIS KNEE / PATELLA PROTECTION */}
        <div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'knee' ? null : 'knee'))}
              aria-label="Deschide protocolul rotulă"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                kneeDoneOnDate
                  ? 'border-[#34C759] bg-[#34C759] text-white'
                  : 'border-[#D1D1D6] text-[#86868B] dark:border-[#636366]'
              }`}
            >
              {kneeDoneOnDate ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                <ShieldCheck className="h-3 w-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpenRow((r) => (r === 'knee' ? null : 'knee'))}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div
                  className={`truncate text-[14px] font-semibold ${
                    kneeDoneOnDate
                      ? 'text-[#86868B] line-through'
                      : 'text-[#1D1D1F] dark:text-white'
                  }`}
                >
                  Protecție Rotulă · Tenis
                </div>
                <div className="truncate text-xs text-[#86868B]">
                  Faza {tennisConfig.phase} · {tennisConfig.drills.length} exerciții ·{' '}
                  {tennisConfig.shortTitle}
                </div>
              </div>
              {openRow === 'knee' ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#86868B]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#86868B]" />
              )}
            </button>
          </div>

          {openRow === 'knee' && (
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="divide-y divide-black/[0.05] rounded-2xl bg-white/85 px-3 dark:divide-white/5 dark:bg-[#1C1C1E]">
                {tennisConfig.drills.map((drill) => {
                  const done = Boolean(kneeChecked[drill.id]);
                  return (
                    <div key={drill.id} className="flex items-start gap-2.5 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setKneeChecked((prev) => ({ ...prev, [drill.id]: !prev[drill.id] }))
                        }
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                          done
                            ? 'border-[#34C759] bg-[#34C759] text-white'
                            : 'border-[#D1D1D6] dark:border-[#636366]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              done
                                ? 'text-[#86868B] line-through'
                                : 'text-[#1D1D1F] dark:text-white'
                            }`}
                          >
                            {drill.order}. {drill.name}
                          </span>
                          <span className="shrink-0 text-[11px] font-semibold text-[#007AFF] tabular-nums dark:text-[#64D2FF]">
                            {drill.prescription}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[#86868B]">
                          {drill.cue}
                        </div>
                        {drill.timerSec && (
                          <button
                            type="button"
                            onClick={() => startHoldTimer(drill.name, drill.timerSec!)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1D1D1F] dark:bg-white/10 dark:text-white"
                          >
                            <Timer className="h-3 w-3" /> Timer {drill.timerSec}s
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    logTennisKneeDrill(true, activeDate);
                    playGentleChime('complete');
                    setOpenRow(null);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#34C759] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#248A3D] active:scale-[0.98]"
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
                  className="rounded-full bg-black/[0.05] px-3 py-2.5 text-xs font-semibold text-[#6E6E73] dark:bg-white/10 dark:text-[#D1D1D6]"
                >
                  Ușor disconfort
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
