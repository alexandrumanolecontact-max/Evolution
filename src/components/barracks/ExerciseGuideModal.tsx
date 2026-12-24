import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Compass,
  Dumbbell,
  Image as ImageIcon,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import {
  EXERCISE_GUIDES,
  resolveExerciseGuide,
  type ExerciseVisualGuide,
} from '../../data/exerciseGuides';
import {
  ExerciseIllustrationSvg,
  type ExercisePhaseInfo,
} from './ExerciseIllustrationSvg';

/**
 * Renders either the live kinetic studio SVG animation (default when sceneId is available
 * and animated/interactive) OR the illustrated handbook plate JPEG seamlessly.
 */
export const ExerciseVisualFrame: React.FC<{
  guide: ExerciseVisualGuide;
  animated?: boolean;
  viewMode?: 'animated' | 'plate';
  speed?: number;
  manualT?: number | null;
  showGhost?: boolean;
  showGuides?: boolean;
  onPhaseChange?: (info: ExercisePhaseInfo) => void;
  compact?: boolean;
  className?: string;
}> = ({
  guide,
  animated = false,
  viewMode,
  speed = 1,
  manualT = null,
  showGhost = true,
  showGuides = true,
  onPhaseChange,
  compact = false,
  className = '',
}) => {
  const effectiveMode: 'animated' | 'plate' =
    viewMode ?? (guide.sceneId ? 'animated' : 'plate');

  if (effectiveMode === 'plate' && guide.imagePath) {
    return (
      <img
        src={guide.imagePath}
        alt={guide.title}
        loading="lazy"
        className={`h-full w-full bg-[#F5F9F8] object-contain ${className}`}
      />
    );
  }
  if (guide.sceneId) {
    return (
      <ExerciseIllustrationSvg
        sceneId={guide.sceneId}
        animated={animated}
        speed={speed}
        manualT={manualT}
        showGhost={showGhost}
        showGuides={showGuides}
        onPhaseChange={onPhaseChange}
        compact={compact}
        className={className}
      />
    );
  }
  if (guide.imagePath) {
    return (
      <img
        src={guide.imagePath}
        alt={guide.title}
        loading="lazy"
        className={`h-full w-full bg-[#F5F9F8] object-contain ${className}`}
      />
    );
  }
  return null;
};

/**
 * Crisp 1-tap animated-preview thumbnail button placed beside every exercise row
 * (Dashboard Azi, Warmup, Main Strength/Cardio, Cooldown, Posture, Patella/Tennis, Year Map).
 */
export const ExerciseGuideThumbButton: React.FC<{
  exerciseId: string;
  exerciseName?: string;
  onOpen: (guide: ExerciseVisualGuide, displayTitle?: string) => void;
  size?: 'sm' | 'md';
}> = ({ exerciseId, exerciseName, onOpen, size = 'md' }) => {
  const guide = resolveExerciseGuide(exerciseId, exerciseName);
  const dim = size === 'sm' ? 'h-10 w-10 rounded-xl' : 'h-12 w-12 rounded-2xl';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(guide, exerciseName);
      }}
      className={`group relative shrink-0 overflow-hidden border border-[#2E856E]/25 bg-[#E7F3EF] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#52D1AA]/60 hover:shadow-sm active:scale-95 dark:border-[#52D1AA]/25 dark:bg-[#17303A] ${dim}`}
      title={`Vezi animația: ${exerciseName || guide.title}`}
      aria-label={`Vezi cum se execută ${exerciseName || guide.title}`}
    >
      <ExerciseVisualFrame guide={guide} compact viewMode={guide.sceneId ? 'animated' : 'plate'} />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-gradient-to-br from-[#2E856E] to-[#2F95B8] text-white shadow-xs transition-transform duration-200 group-hover:scale-110">
        <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
      </span>
    </button>
  );
};

/** Detect if a combo exercise name mentions a second distinct movement so user can flip between both! */
function findCompanionGuide(
  guide: ExerciseVisualGuide,
  customTitle?: string
): ExerciseVisualGuide | null {
  const t = (customTitle || '').toLowerCase();
  if (!t) return null;
  if (guide.slug === 'open_books' && t.includes('swimmer')) return EXERCISE_GUIDES.prone_swimmers;
  if (guide.slug === 'bird_dog' && t.includes('glute bridge')) return EXERCISE_GUIDES.glute_bridge;
  if (guide.slug === 'reverse_table_top' && t.includes('bird-dog')) return EXERCISE_GUIDES.bird_dog;
  if (guide.slug === 'forearm_plank' && t.includes('bird-dog')) return EXERCISE_GUIDES.bird_dog;
  if (guide.slug === 'forearm_plank' && t.includes('lateral')) return EXERCISE_GUIDES.side_plank;
  if (guide.slug === 'dead_bug' && t.includes('planș')) return EXERCISE_GUIDES.forearm_plank;
  if (guide.slug === 'db_seated_ohp' && t.includes('laterale')) return EXERCISE_GUIDES.db_lat_raise;
  if (guide.slug === 'db_rear_delt_fly' && t.includes('y-t-w')) return EXERCISE_GUIDES.prone_ytw;
  if (guide.slug === 'ez_bicep_curl' && t.includes('ciocan')) return EXERCISE_GUIDES.db_hammer_curl;
  if (guide.slug === 'db_hammer_curl' && t.includes('45°')) return EXERCISE_GUIDES.db_incline_curl;
  if (guide.slug === 'knee_to_wall' && t.includes('90/90')) return EXERCISE_GUIDES.hip_90_90;
  return null;
}

interface ExerciseGuideModalProps {
  guide: ExerciseVisualGuide | null;
  displayTitle?: string;
  onClose: () => void;
}

export const ExerciseGuideModal: React.FC<ExerciseGuideModalProps> = ({
  guide,
  displayTitle,
  onClose,
}) => {
  const [activeGuide, setActiveGuide] = useState<ExerciseVisualGuide | null>(guide);
  const [viewMode, setViewMode] = useState<'animated' | 'plate'>('animated');
  const [animated, setAnimated] = useState(true);
  const [speed, setSpeed] = useState<0.6 | 1 | 1.4>(1);
  const [manualT, setManualT] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [phaseInfo, setPhaseInfo] = useState<ExercisePhaseInfo>({
    t: 0,
    phase: 'start',
    phaseLabel: 'Execuție activă',
    breathHint: 'Inspiră controlat',
  });

  useEffect(() => {
    setActiveGuide(guide);
    setViewMode(guide?.sceneId ? 'animated' : 'plate');
    setAnimated(true);
    setSpeed(1);
    setManualT(null);
    setShowGuides(true);
  }, [guide]);

  const handlePhaseChange = useCallback((info: ExercisePhaseInfo) => {
    setPhaseInfo(info);
  }, []);

  if (!guide || !activeGuide) return null;

  const companion = findCompanionGuide(guide, displayTitle);
  const isShowingCompanion = Boolean(companion && activeGuide.slug === companion.slug);
  const hasBothModes = Boolean(activeGuide.sceneId && activeGuide.imagePath);
  const isShowingAnimation = viewMode === 'animated' && Boolean(activeGuide.sceneId);

  const modalContent = (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-ios-pop ios-canvas flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-black/10 shadow-2xl dark:border-white/15"
        role="dialog"
        aria-label={`Ghid vizual: ${displayTitle || activeGuide.title}`}
      >
        {/* Modern Deep Emerald-Ocean Studio Header */}
        <div className="relative flex shrink-0 items-start justify-between gap-2 overflow-hidden bg-gradient-to-br from-[#163B32] via-[#1D4E44] to-[#1A394C] px-4 py-3.5 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#5CC3E3]/25 blur-2xl"
          />
          <div className="relative z-10 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9BEAC5]">
              <span>{activeGuide.category}</span>
              <span className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1 text-white/80">
                <Dumbbell className="h-3 w-3" /> {activeGuide.equipment}
              </span>
            </div>
            <h3 className="mt-0.5 font-display text-sm font-bold leading-snug text-white sm:text-base">
              {isShowingCompanion ? activeGuide.title : displayTitle || activeGuide.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/22 active:scale-95"
            aria-label="Închide ghidul vizual"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="ios-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Combo Switcher Pill (when step has 2 distinct movements) */}
          {companion && (
            <div className="ios-segmented grid grid-cols-2 gap-1 rounded-2xl p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveGuide(guide);
                  setManualT(null);
                }}
                className={`rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                  !isShowingCompanion
                    ? 'bg-white text-[#1D6B57] shadow-xs dark:bg-[#2B3833] dark:text-[#7CD7BB]'
                    : 'text-[#606B66] dark:text-[#9BA6A0]'
                }`}
              >
                1. {guide.title.split('(')[0].trim()}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveGuide(companion);
                  setManualT(null);
                }}
                className={`rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                  isShowingCompanion
                    ? 'bg-white text-[#1D6B57] shadow-xs dark:bg-[#2B3833] dark:text-[#7CD7BB]'
                    : 'text-[#606B66] dark:text-[#9BA6A0]'
                }`}
              >
                2. {companion.title.split('(')[0].trim()}
              </button>
            </div>
          )}

          {/* Kinetic Motion Studio Stage */}
          <div className="ios-card overflow-hidden rounded-[24px]">
            <div className="relative bg-[#EFF6F4]">
              <div className={isShowingAnimation ? 'aspect-[6/5] w-full' : 'aspect-square w-full'}>
                <ExerciseVisualFrame
                  guide={activeGuide}
                  viewMode={viewMode}
                  animated={animated && manualT === null}
                  speed={speed}
                  manualT={manualT}
                  showGhost={showGuides}
                  showGuides={showGuides}
                  onPhaseChange={handlePhaseChange}
                />
              </div>

              {/* Live Phase & Breathing HUD Overlays (Animated Mode) */}
              {isShowingAnimation && (
                <>
                  <div className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-white/90 px-2.5 py-1 text-[10.5px] font-bold text-[#18221F] shadow-xs backdrop-blur-md">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        phaseInfo.phase === 'peak'
                          ? 'bg-[#E06D53]'
                          : phaseInfo.phase === 'concentric'
                            ? 'bg-[#38A169]'
                            : 'bg-[#2F95B8]'
                      }`}
                    />
                    {phaseInfo.phaseLabel}
                  </div>

                  <div
                    className={`pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-xs backdrop-blur-md ${
                      phaseInfo.phase === 'concentric' || phaseInfo.phase === 'peak'
                        ? 'bg-[#E06D53]/90 text-white'
                        : 'bg-[#2F95B8]/90 text-white'
                    }`}
                  >
                    <Wind className="h-3 w-3" />
                    {phaseInfo.breathHint}
                  </div>
                </>
              )}

              {/* Mode Switcher Pill (Animated Live <-> Illustrated Plate) */}
              {hasBothModes && (
                <div className="absolute bottom-2.5 right-2.5 inline-flex rounded-full border border-black/10 bg-white/92 p-0.5 text-[10.5px] font-bold shadow-sm backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('animated');
                      setManualT(null);
                      setAnimated(true);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                      viewMode === 'animated'
                        ? 'bg-gradient-to-r from-[#2E856E] to-[#2F95B8] text-white'
                        : 'text-[#56635E]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" /> Animație
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('plate')}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                      viewMode === 'plate'
                        ? 'bg-[#18221F] text-white'
                        : 'text-[#56635E]'
                    }`}
                  >
                    <ImageIcon className="h-3 w-3" /> Planșă
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Studio Playback Controls + Manual Frame Scrubber */}
            {isShowingAnimation && (
              <div className="space-y-2.5 border-t border-black/[0.06] bg-white/85 px-3.5 py-3 dark:border-white/10 dark:bg-[#18201D]">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  {/* Play / Pause */}
                  <button
                    type="button"
                    onClick={() => {
                      if (manualT !== null) {
                        setManualT(null);
                        setAnimated(true);
                      } else {
                        setAnimated((v) => !v);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:brightness-105 active:scale-95"
                  >
                    {animated && manualT === null ? (
                      <>
                        <Pause className="h-3 w-3" /> Pauză
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" /> Redă
                      </>
                    )}
                  </button>

                  {/* Tempo Speed Selector */}
                  <div className="ios-segmented inline-flex rounded-full p-0.5 text-[10.5px] font-bold">
                    {([0.6, 1, 1.4] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => {
                          setSpeed(sp);
                          setManualT(null);
                          setAnimated(true);
                        }}
                        className={`rounded-full px-2 py-1 transition tabular-nums ${
                          speed === sp && manualT === null
                            ? 'bg-white text-[#18221F] shadow-2xs dark:bg-[#2B3833] dark:text-white'
                            : 'text-[#606B66] dark:text-[#9BA6A0]'
                        }`}
                      >
                        {sp === 0.6 ? '0.6× Lent' : `${sp}×`}
                      </button>
                    ))}
                  </div>

                  {/* Posture Axis + Ghost Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowGuides((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                      showGuides
                        ? 'bg-[#2E856E]/14 text-[#1D6B57] dark:bg-[#5CC5A5]/20 dark:text-[#7CD7BB]'
                        : 'bg-black/[0.05] text-[#606B66] dark:bg-white/10 dark:text-[#9BA6A0]'
                    }`}
                    title="Arată/ascunde axa de postură și poziția Start"
                  >
                    <Compass className="h-3 w-3" /> Repere
                  </button>
                </div>

                {/* Frame-by-frame Manual Scrubber */}
                <div className="flex items-center gap-2 text-[10px] font-semibold text-[#7D8984]">
                  <span className="inline-flex shrink-0 items-center gap-1">
                    <SlidersHorizontal className="h-3 w-3 text-[#2E856E]" /> Start
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round((manualT !== null ? manualT : phaseInfo.t) * 100)}
                    onChange={(e) => {
                      setAnimated(false);
                      setManualT(Number(e.target.value) / 100);
                    }}
                    aria-label="Inspectează pas cu pas mișcarea exercițiului"
                    className="h-1.5 flex-1 cursor-pointer accent-[#E06D53]"
                  />
                  <span className="shrink-0">Vârf</span>
                </div>
              </div>
            )}
          </div>

          {/* Target Muscles Chips (color-linked to pulsing muscle glow) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeGuide.muscles.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E06D53]/25 bg-[#E06D53]/10 px-2.5 py-1 text-[10.5px] font-bold text-[#B84A32] dark:border-[#F08D76]/25 dark:bg-[#F08D76]/15 dark:text-[#F4A693]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#E06D53] dark:bg-[#F08D76]" />
                {m}
              </span>
            ))}
          </div>

          {/* 3 Concrete Execution Steps */}
          <div className="ios-card space-y-2.5 rounded-[22px] p-3.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#7D8984]">
              Cum se execută corect (3 pași)
            </div>
            <ol className="space-y-2.5">
              {activeGuide.steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-[#18221F] dark:text-[#E8EEEB]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2E856E] to-[#38A169] text-[10px] font-extrabold text-white shadow-2xs tabular-nums">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Breathing & Safety Mistakes to Avoid */}
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#2F95B8]/25 bg-[#2F95B8]/10 px-3.5 py-2.5 text-[11.5px] text-[#1A5870] dark:border-[#5CC3E3]/25 dark:bg-[#5CC3E3]/14 dark:text-[#A8E0F2]">
              <Wind className="mt-0.5 h-4 w-4 shrink-0 text-[#2F95B8] dark:text-[#5CC3E3]" />
              <div>
                <strong>Respirație:</strong> {activeGuide.breathing}
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#E09132]/28 bg-[#E09132]/10 px-3.5 py-2.5 text-[11.5px] text-[#8B5313] dark:border-[#F0A94E]/25 dark:bg-[#F0A94E]/14 dark:text-[#F8D096]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E06D53] dark:text-[#F0A94E]" />
              <div>
                <strong>De evitat:</strong> {activeGuide.avoid}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
