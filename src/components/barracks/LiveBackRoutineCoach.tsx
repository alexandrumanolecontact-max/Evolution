import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Flame,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ERGONOMIC_DAILY_RULES,
  getPosturePhaseConfig,
  getStepsForPlanMode,
  type PosturePhaseNumber,
  type PosturePlanMode,
  type PostureStatsSummary,
} from '../../data/posturePlan2027';
import { playGentleChime } from '../../lib/chime';
import { resolveExerciseGuide, type ExerciseVisualGuide } from '../../data/exerciseGuides';
import { ExerciseGuideThumbButton, ExerciseVisualFrame } from './ExerciseGuideModal';

export interface PostureCompletionPayload {
  phase: PosturePhaseNumber;
  planMode: PosturePlanMode;
  durationMin: number;
}

interface LiveBackRoutineCoachProps {
  defaultPhase: PosturePhaseNumber;
  postureStats: PostureStatsSummary;
  alreadyDoneToday: boolean;
  onComplete: (payload: PostureCompletionPayload) => void;
  onOpenVisualGuide?: (guide: ExerciseVisualGuide, title?: string) => void;
}

export const LiveBackRoutineCoach: React.FC<LiveBackRoutineCoachProps> = ({
  defaultPhase,
  postureStats,
  alreadyDoneToday,
  onComplete,
  onOpenVisualGuide,
}) => {
  const [selectedPhase, setSelectedPhase] = useState<PosturePhaseNumber>(defaultPhase);
  const [planMode, setPlanMode] = useState<PosturePlanMode>('A');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Quick checklist state + collapsible ergonomic rules
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);
  const [showErgonomicRules, setShowErgonomicRules] = useState<boolean>(false);

  // Guided Step-by-Step Player state
  const [playerActive, setPlayerActive] = useState<boolean>(false);
  const [playerFinished, setPlayerFinished] = useState<boolean>(false);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [timerSetIdx, setTimerSetIdx] = useState<number>(1);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Sync phase automatically if workoutProgramState advances while idle
  useEffect(() => {
    if (!playerActive) {
      setSelectedPhase(defaultPhase);
    }
  }, [defaultPhase, playerActive]);

  const phaseConfig = useMemo(() => getPosturePhaseConfig(selectedPhase), [selectedPhase]);
  const steps = useMemo(() => getStepsForPlanMode(phaseConfig, planMode), [phaseConfig, planMode]);
  const estimatedMin = planMode === 'A' ? phaseConfig.planADurationMin : phaseConfig.planBDurationMin;

  const currentStep = steps[stepIdx] || steps[0];

  // Reset checklist/player safely when switching phase or Plan A/B
  useEffect(() => {
    setCheckedIds({});
    setStepIdx(0);
    setPlayerActive(false);
    setPlayerFinished(false);
    setTimerRunning(false);
    setSecondsLeft(0);
  }, [selectedPhase, planMode]);

  // Countdown tick for timed posture holds (30s / 60s)
  useEffect(() => {
    if (!playerActive || !timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setTimerRunning(false);
        if (soundEnabled) playGentleChime('step');
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playerActive, timerRunning, secondsLeft, soundEnabled]);

  const loadStepIntoPlayer = (nextIndex: number) => {
    const step = steps[nextIndex];
    setStepIdx(nextIndex);
    setTimerSetIdx(1);
    if (step?.timerSec) {
      setSecondsLeft(step.timerSec);
      setTimerRunning(true);
    } else {
      setSecondsLeft(0);
      setTimerRunning(false);
    }
  };

  const startGuidedPlayer = () => {
    setPlayerFinished(false);
    setPlayerActive(true);
    loadStepIntoPlayer(0);
    if (soundEnabled) playGentleChime('step');
  };

  const finishRoutine = () => {
    setPlayerActive(false);
    setTimerRunning(false);
    setPlayerFinished(true);
    const allDone: Record<string, boolean> = {};
    steps.forEach((s) => {
      allDone[s.id] = true;
    });
    setCheckedIds(allDone);
    if (soundEnabled) playGentleChime('complete');
    onComplete({
      phase: selectedPhase,
      planMode,
      durationMin: estimatedMin,
    });
  };

  const handleNextStep = () => {
    if (currentStep) {
      setCheckedIds((prev) => ({ ...prev, [currentStep.id]: true }));
    }
    if (stepIdx < steps.length - 1) {
      if (soundEnabled) playGentleChime('step');
      loadStepIntoPlayer(stepIdx + 1);
    } else {
      finishRoutine();
    }
  };

  const handlePrevStep = () => {
    if (stepIdx > 0) {
      loadStepIntoPlayer(stepIdx - 1);
    }
  };

  const checkedCount = steps.filter((s) => checkedIds[s.id]).length;
  const currentTotalSets =
    planMode === 'B' && currentStep?.planBTimerSets
      ? currentStep.planBTimerSets
      : currentStep?.timerSets || 1;

  return (
    <div className="space-y-3">
      {/* Clear Done-for-Today Peace-of-Mind Banner */}
      {alreadyDoneToday && !playerActive && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#2D6A4E]/55 bg-[#EBF4EE] p-3 text-xs text-[#1B4229]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2D6A4E] text-white shadow-xs">
              <Check className="h-4 w-4 stroke-[3]" />
            </div>
            <div>
              <div className="font-display text-sm font-bold">Rutina de Spate pe azi este GATA ✓</div>
              <div className="text-[10.5px] font-medium text-[#2E583D]">
                Ai bifat spatele azi — poți sta liniștit! Mâine dimineață o reiei de la capăt.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Posture Stats Strip (Consecutive Days + Total 2027 Minutes) */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E4DFD4] bg-[#EFECE4] px-3 py-2 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1 font-bold text-[#1E2623]">
          <Flame className="h-3.5 w-3.5 text-[#C66331]" />
          {postureStats.consecutivePostureDays}z consecutive Postură
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-[#2D6A4E]">
          <Clock className="h-3.5 w-3.5" />
          {postureStats.totalPostureMinutes2027} min în 2027
        </span>
        {alreadyDoneToday && (
          <span className="rounded-full bg-[#2D6A4E] px-2 py-0.5 text-[9.5px] font-extrabold text-white">
            Azi ✓
          </span>
        )}
      </div>

      {/* Phase Selector (Auto-Synced Faza 1..4) + Plan A / Plan B Toggle */}
      <div className="space-y-2 rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-3">
        <div className="grid grid-cols-4 gap-1">
          {([1, 2, 3, 4] as const).map((ph) => {
            const cfg = getPosturePhaseConfig(ph);
            const active = selectedPhase === ph;
            return (
              <button
                key={ph}
                type="button"
                onClick={() => setSelectedPhase(ph)}
                className={`rounded-xl border px-1.5 py-1.5 text-center transition ${
                  active
                    ? 'border-[#1E2623] bg-[#1E2925] text-[#E3AA64]'
                    : 'border-[#E2D6C0] bg-[#EFECE4] text-[#3B4540] hover:bg-[#E5D8C0]'
                }`}
              >
                <div className="text-[10px] font-extrabold">
                  Faza {ph}
                  {ph === defaultPhase ? ' •' : ''}
                </div>
                <div className="truncate text-[9px] opacity-85">{cfg.shortTitle}</div>
              </button>
            );
          })}
        </div>

        {/* Full Routine vs Quick 5-Min Routine Toggle + Sound Beep Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 rounded-xl border border-[#D3CEC2] bg-[#EFECE4] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setPlanMode('A')}
              className={`flex-1 rounded-lg px-2 py-1.5 font-bold transition ${
                planMode === 'A' ? 'bg-[#2D6A4E] text-white shadow-xs' : 'text-[#606B66]'
              }`}
            >
              Complet · {phaseConfig.planADurationMin}m (8 ex)
            </button>
            <button
              type="button"
              onClick={() => setPlanMode('B')}
              className={`flex-1 rounded-lg px-2 py-1.5 font-bold transition ${
                planMode === 'B' ? 'bg-[#3B7A69] text-white shadow-xs' : 'text-[#606B66]'
              }`}
            >
              Rapid · 5m (4 ex)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D3CEC2] bg-white text-[#3B4540] hover:bg-[#EFECE4]"
            title={soundEnabled ? 'Sunet timer activ' : 'Sunet timer oprit'}
            aria-label="Comută sunetul timerului"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#2D6A4E]" /> : <VolumeX className="h-4 w-4 text-[#848F8A]" />}
          </button>
        </div>

        <div className="text-[10.5px] leading-snug text-[#606B66]">
          {planMode === 'A' ? (
            <span>
              <strong className="text-[#2D6A4E]">Varianta Completă (zi normală):</strong> toate cele 8 exerciții ({phaseConfig.planADurationMin} min).
            </span>
          ) : (
            <span>
              <strong className="text-[#8A5C1A]">Varianta Rapidă (când ești grăbit sau obosit):</strong> doar cele 4 esențiale (5 min) — îți bifează complet ziua!
            </span>
          )}
        </div>

        <div className="text-[11px] text-[#606B66]">
          <strong className="text-[#1E2623]">
            {phaseConfig.title} ({phaseConfig.monthsLabel}):
          </strong>{' '}
          {phaseConfig.summary}
        </div>

        {phaseConfig.microBreaksReminder && (
          <div className="rounded-xl bg-[#EBF4EE] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#234A31]">
            <Sparkles className="mr-1 inline h-3 w-3" /> {phaseConfig.microBreaksReminder}
          </div>
        )}
      </div>

      {/* GUIDED STEP-BY-STEP PLAYER (WHEN ACTIVE) */}
      {playerActive && currentStep ? (
        <div className="space-y-3 rounded-[26px] border border-white/15 bg-gradient-to-br from-[#163B32] via-[#1D4E44] to-[#1A394C] p-4 text-white shadow-[0_16px_38px_-14px_rgba(22,59,50,0.55)]">
          {/* Progress Segments */}
          <div className="flex gap-1">
            {steps.map((s, idx) => (
              <div
                key={s.id}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  idx < stepIdx
                    ? 'bg-[#61CF93]'
                    : idx === stepIdx
                      ? 'bg-gradient-to-r from-[#FFE08A] to-[#F4977E]'
                      : 'bg-white/15'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9BEAC5] tabular-nums">
              Ex. {stepIdx + 1} / {steps.length} · {currentStep.equipmentTag}
            </span>
            <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-bold text-[#FFE08A]">
              Plan {planMode}
            </span>
          </div>

          <div>
            <h4 className="font-display text-base font-bold leading-snug text-white">{currentStep.name}</h4>
            <div className="mt-0.5 text-xs font-bold text-[#FFE08A]">
              {planMode === 'B' && currentStep.planBPrescription
                ? currentStep.planBPrescription
                : currentStep.prescription}
            </div>
          </div>

          {/* LIVE ANIMATED POSTURE ILLUSTRATION RIGHT INSIDE GUIDED PLAYER! */}
          <button
            type="button"
            onClick={() =>
              onOpenVisualGuide?.(resolveExerciseGuide(currentStep.id, currentStep.name), currentStep.name)
            }
            className="group relative block w-full overflow-hidden rounded-2xl border border-white/20 bg-[#EFF6F4] shadow-md transition hover:brightness-[0.99]"
            title="Apasă pentru ghidul detaliat cu control pas-cu-pas"
          >
            <div className="aspect-[6/4] w-full">
              <ExerciseVisualFrame
                guide={resolveExerciseGuide(currentStep.id, currentStep.name)}
                animated
                showGuides
              />
            </div>
            <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-[#163B32]/88 px-2.5 py-1 text-[10px] font-bold text-[#A8EED0] shadow backdrop-blur-xs">
              Apasă pt. pași & control viteză
            </span>
          </button>

          <p className="rounded-xl bg-white/8 p-2.5 text-xs leading-relaxed text-[#E3ECE6]">{currentStep.cue}</p>

          {currentStep.kneelingMatTip && (
            <div className="rounded-xl bg-[#3B7A69]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#F8DF9F]">
              Tip: Îndoaie salteaua sub genunchi pentru confort.
            </div>
          )}

          {/* Automatic Countdown Timer for Timed Exercises (30s / 60s) */}
          {currentStep.timerSec && (
            <div className="rounded-2xl border border-white/15 bg-black/30 p-3 text-center">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#B5CDBF]">
                <span className="inline-flex items-center gap-1">
                  <Timer className="h-3.5 w-3.5 text-[#E3AA64]" /> Cronometru automat
                </span>
                {currentTotalSets > 1 && (
                  <span className="tabular-nums">
                    Set {timerSetIdx} / {currentTotalSets}
                  </span>
                )}
              </div>

              <div className="my-2 font-display text-4xl font-bold text-[#E3AA64] tabular-nums">
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </div>

              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) {
                      setSecondsLeft(currentStep.timerSec || 30);
                      setTimerRunning(true);
                    } else {
                      setTimerRunning((r) => !r);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {secondsLeft === 0 ? 'Repetă' : timerRunning ? 'Pauză' : 'Pornește'}
                </button>

                {currentTotalSets > 1 && timerSetIdx < currentTotalSets && (
                  <button
                    type="button"
                    onClick={() => {
                      setTimerSetIdx((n) => n + 1);
                      setSecondsLeft(currentStep.timerSec || 30);
                      setTimerRunning(true);
                      if (soundEnabled) playGentleChime('step');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#3B7A69] px-3 py-1.5 text-xs font-extrabold text-[#1E150D]"
                  >
                    Set {timerSetIdx + 1} ({currentStep.timerSec}s)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSecondsLeft(currentStep.timerSec || 30);
                    setTimerRunning(false);
                  }}
                  className="rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-[#D1C3B0] hover:bg-white/20"
                  aria-label="Resetează cronometrul"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={handlePrevStep}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 disabled:opacity-30"
              aria-label="Exercițiul anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4E9668] py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-[#3F8057]"
            >
              {stepIdx < steps.length - 1 ? (
                <>
                  Următorul <SkipForward className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 stroke-[3]" /> Finalizează Rutina
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlayerActive(false);
                setTimerRunning(false);
              }}
              className="rounded-xl bg-white/10 px-3 text-xs font-bold text-[#D1C3B0] hover:bg-white/20"
            >
              Ieși
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Completion Celebration Card (if just finished) */}
          {playerFinished && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#2D6A4E] bg-[#E3EFE4] p-3 text-xs text-[#1F3F2A]">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2D6A4E] text-white">
                  <Check className="h-4 w-4 stroke-[3]" />
                </div>
                <div>
                  <div className="font-bold">Postură & Spate finalizată (Plan {planMode} · {estimatedMin}m)!</div>
                  <div className="text-[10.5px] text-[#375A43]">
                    Obiceiul de spate bifat automat azi + XP pentru Sală.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={startGuidedPlayer}
                className="shrink-0 rounded-lg bg-[#2D6A4E] px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Repetă
              </button>
            </div>
          )}

          {/* Primary Guided Player Launch Button */}
          <button
            type="button"
            onClick={startGuidedPlayer}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold shadow-md transition hover:brightness-110 active:scale-[0.99] ${
              alreadyDoneToday
                ? 'border border-[#2D6A4E]/40 bg-[#EFECE4] text-[#244A31]'
                : 'bg-gradient-to-r from-[#2E583D] to-[#3A6E4D] text-white'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            {alreadyDoneToday
              ? `Repetă Sesiunea Ghidată (${planMode === 'A' ? 'Complet' : 'Rapid'} · ${estimatedMin} min)`
              : `Pornește Sesiunea Ghidată (${planMode === 'A' ? 'Complet' : 'Rapid'} · ${estimatedMin} min)`}
          </button>

          {/* Quick Interactive Checklist (check off directly without player if preferred) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1 text-[10.5px] font-bold uppercase tracking-wider text-[#606B66]">
              <span>Checklist Rapid ({checkedCount}/{steps.length})</span>
              <span>Plan {planMode}</span>
            </div>

            {steps.map((step) => {
              const checked = Boolean(checkedIds[step.id]);
              const isCueOpen = expandedCueId === step.id;
              const rxText =
                planMode === 'B' && step.planBPrescription ? step.planBPrescription : step.prescription;

              return (
                <div
                  key={step.id}
                  className={`rounded-xl border transition ${
                    checked ? 'border-[#2D6A4E]/40 bg-[#EBF4EE]' : 'border-[#E4DFD4] bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center gap-2 px-2.5 py-2">
                    {onOpenVisualGuide && (
                      <ExerciseGuideThumbButton
                        exerciseId={step.id}
                        exerciseName={step.name}
                        onOpen={onOpenVisualGuide}
                        size="sm"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setCheckedIds((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                          checked
                            ? 'border-[#2D6A4E] bg-[#2D6A4E] text-white'
                            : 'border-[#C6C0B4] bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-xs font-bold leading-snug ${
                            checked ? 'text-[#264631] line-through opacity-80' : 'text-[#1E2623]'
                          }`}
                        >
                          {step.order}. {step.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#606B66] tabular-nums">
                          <span className="font-semibold text-[#3B4540]">{rxText}</span>
                          <span>· {step.equipmentTag}</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedCueId(isCueOpen ? null : step.id)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFECE4] text-[#606B66] hover:bg-[#E4DFD4]"
                      aria-label="Detalii tehnică"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isCueOpen && (
                    <div className="border-t border-[#E4DFD4] bg-white/75 px-3 py-2 text-[11px] leading-relaxed text-[#3B4540]">
                      <p>{step.cue}</p>
                      {step.kneelingMatTip && (
                        <p className="mt-1 font-semibold text-[#8D5C21]">
                          Tip: Îndoaie salteaua sub genunchi pentru confort.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={finishRoutine}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2D6A4E]/40 bg-[#EFECE4] py-2.5 text-xs font-extrabold text-[#254A32] transition hover:bg-[#E2ECDF]"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              {alreadyDoneToday
                ? `Salvează din nou (Plan ${planMode} · ${estimatedMin}m)`
                : `Bifează Rutina Finalizată (Plan ${planMode} · ${estimatedMin}m)`}
            </button>
          </div>
        </>
      )}

      {/* Collapsible Box: 3 Reguli Ergonomice în Timpul Zilei */}
      <div className="rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-3">
        <button
          type="button"
          onClick={() => setShowErgonomicRules((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-xs font-bold text-[#1E2623]"
        >
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2D6A4E]" />3 Reguli Ergonomice în Timpul Zilei
          </span>
          {showErgonomicRules ? <ChevronUp className="h-4 w-4 text-[#606B66]" /> : <ChevronDown className="h-4 w-4 text-[#606B66]" />}
        </button>

        {showErgonomicRules && (
          <div className="mt-2.5 space-y-2 border-t border-[#E4DFD4] pt-2.5">
            {ERGONOMIC_DAILY_RULES.map((rule, idx) => (
              <div key={rule.id} className="rounded-xl bg-[#EFECE4] px-2.5 py-2 text-[11px]">
                <div className="font-bold text-[#1E2623]">
                  {idx + 1}. {rule.title}
                </div>
                <p className="mt-0.5 leading-snug text-[#606B66]">{rule.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
