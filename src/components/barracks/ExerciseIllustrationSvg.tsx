import React, { useEffect, useId, useState } from 'react';
import {
  EXERCISE_SCENES,
  type AthletePose,
  type ExercisePropType,
  type ExerciseSceneId,
  type MuscleHighlight,
  type Pt,
} from '../../data/exercisePoses';

export interface ExercisePhaseInfo {
  t: number; // 0..1 position between Start and Finish
  phase: 'start' | 'concentric' | 'peak' | 'eccentric';
  phaseLabel: string;
  breathHint: string;
}

interface ExerciseIllustrationSvgProps {
  sceneId: ExerciseSceneId;
  animated?: boolean;
  /** Playback speed multiplier (0.6 = slow study, 1 = natural tempo, 1.4 = brisk) */
  speed?: number;
  /** Optional manual phase override (0..1) for frame-by-frame scrubber inspection */
  manualT?: number | null;
  showGhost?: boolean;
  showGuides?: boolean;
  onPhaseChange?: (info: ExercisePhaseInfo) => void;
  className?: string;
  compact?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

function mixPt(a: Pt, b: Pt, f: number): Pt {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

function lerpPose(a: AthletePose, b: AthletePose, t: number): AthletePose {
  return {
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    lShoulder: lerpPt(a.lShoulder, b.lShoulder, t),
    rShoulder: lerpPt(a.rShoulder, b.rShoulder, t),
    lElbow: lerpPt(a.lElbow, b.lElbow, t),
    rElbow: lerpPt(a.rElbow, b.rElbow, t),
    lWrist: lerpPt(a.lWrist, b.lWrist, t),
    rWrist: lerpPt(a.rWrist, b.rWrist, t),
    pelvis: lerpPt(a.pelvis, b.pelvis, t),
    lHip: lerpPt(a.lHip, b.lHip, t),
    rHip: lerpPt(a.rHip, b.rHip, t),
    lKnee: lerpPt(a.lKnee, b.lKnee, t),
    rKnee: lerpPt(a.rKnee, b.rKnee, t),
    lAnkle: lerpPt(a.lAnkle, b.lAnkle, t),
    rAnkle: lerpPt(a.rAnkle, b.rAnkle, t),
    facing: t < 0.5 ? a.facing : b.facing,
  };
}

/**
 * Computes a smooth tapered anatomical capsule SVG path between two joints (r1 → r2)
 * with slightly sculpted muscular contour rather than flat stick strokes.
 */
function taperedCapsulePath(p1: Pt, p2: Pt, r1: number, r2: number): string {
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) {
    return `M ${p1[0] - r1} ${p1[1]} A ${r1} ${r1} 0 1 0 ${p1[0] + r1} ${p1[1]} A ${r1} ${r1} 0 1 0 ${p1[0] - r1} ${p1[1]} Z`;
  }
  const nx = dy / len;
  const ny = -dx / len;
  const midX = (p1[0] + p2[0]) * 0.5;
  const midY = (p1[1] + p2[1]) * 0.5;
  const rMid = (r1 + r2) * 0.53;

  const ax = p1[0] + nx * r1;
  const ay = p1[1] + ny * r1;
  const bx = p2[0] + nx * r2;
  const by = p2[1] + ny * r2;
  const cx = p2[0] - nx * r2;
  const cy = p2[1] - ny * r2;
  const dx2 = p1[0] - nx * r1;
  const dy2 = p1[1] - ny * r1;

  // Gentle organic belly curve along limb mid-point
  const ctrl1x = midX + nx * rMid;
  const ctrl1y = midY + ny * rMid;
  const ctrl2x = midX - nx * rMid;
  const ctrl2y = midY - ny * rMid;

  return [
    `M ${ax.toFixed(1)} ${ay.toFixed(1)}`,
    `Q ${ctrl1x.toFixed(1)} ${ctrl1y.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`,
    `A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)}`,
    `Q ${ctrl2x.toFixed(1)} ${ctrl2y.toFixed(1)} ${dx2.toFixed(1)} ${dy2.toFixed(1)}`,
    `A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function renderBackgroundProps(props: ExercisePropType[], uid: string, beltPhase: number) {
  return (
    <g>
      {/* Crisp Architectural Studio Floor Line & Perspective Ticks */}
      <line x1="18" y1="264" x2="342" y2="264" stroke="#BFCFC9" strokeWidth="1.5" strokeLinecap="round" />
      <g opacity="0.35" stroke="#B4C6C0" strokeWidth="1">
        <line x1="64" y1="264" x2="42" y2="286" />
        <line x1="122" y1="264" x2="112" y2="286" />
        <line x1="180" y1="264" x2="180" y2="286" />
        <line x1="238" y1="264" x2="248" y2="286" />
        <line x1="296" y1="264" x2="318" y2="286" />
        <line x1="32" y1="276" x2="328" y2="276" strokeDasharray="3 5" />
      </g>

      {/* Back Wall (for front-facing Wall Angels) */}
      {props.includes('wall_back') && (
        <g>
          <rect x="64" y="18" width="232" height="246" rx="6" style={{ fill: 'var(--studio-wall, #E4F0EC)', stroke: 'var(--studio-wall-stroke, #B0C6BE)' }} strokeWidth="1.5" />
          <line x1="180" y1="22" x2="180" y2="262" style={{ stroke: 'var(--studio-wall-stroke, #B0C6BE)' }} strokeWidth="1" strokeDasharray="4 4" opacity="0.65" />
          <rect x="64" y="246" width="232" height="18" style={{ fill: 'var(--studio-wall-base, #D3E4DF)', stroke: 'var(--studio-wall-stroke, #B0C6BE)' }} strokeWidth="1" />
        </g>
      )}

      {/* Wall Left */}
      {props.includes('wall_left') && (
        <g>
          <rect x="24" y="18" width="66" height="246" rx="4" style={{ fill: 'var(--studio-wall, #E4F0EC)', stroke: 'var(--studio-wall-stroke, #B0C6BE)' }} strokeWidth="1.5" />
          <line x1="90" y1="18" x2="90" y2="264" stroke="#5EA398" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="24" y="246" width="66" height="18" style={{ fill: 'var(--studio-wall-base, #D3E4DF)' }} />
        </g>
      )}

      {/* Wall Right */}
      {props.includes('wall_right') && (
        <g>
          <rect x="270" y="18" width="66" height="246" rx="4" style={{ fill: 'var(--studio-wall, #E4F0EC)', stroke: 'var(--studio-wall-stroke, #B0C6BE)' }} strokeWidth="1.5" />
          <line x1="270" y1="18" x2="270" y2="264" stroke="#5EA398" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="270" y="246" width="66" height="18" style={{ fill: 'var(--studio-wall-base, #D3E4DF)' }} />
        </g>
      )}

      {/* Doorframe */}
      {props.includes('doorframe') && (
        <g>
          <rect x="164" y="16" width="22" height="248" fill="#D4C2A6" stroke="#4D4238" strokeWidth="2" rx="3" />
          <line x1="175" y1="16" x2="175" y2="264" stroke="#B19A78" strokeWidth="1.2" />
          <line x1="168" y1="16" x2="168" y2="264" stroke="#EFE4D2" strokeWidth="1" opacity="0.65" />
        </g>
      )}

      {/* Modern Sage-Emerald Yoga Mat */}
      {props.includes('mat') && (
        <g>
          <path
            d="M 40 259 L 320 259 L 330 267 L 30 267 Z"
            fill={`url(#matGrad-${uid})`}
            stroke="#224D42"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="48" y1="261.5" x2="312" y2="261.5" stroke="#85DFBE" strokeWidth="1" opacity="0.55" />
        </g>
      )}

      {/* Folded Cushioned Yoga Mat (knee protection!) */}
      {props.includes('folded_mat') && (
        <g>
          <path
            d="M 46 259 L 314 259 L 322 266 L 38 266 Z"
            fill={`url(#matGrad-${uid})`}
            stroke="#224D42"
            strokeWidth="1.3"
          />
          <rect x="110" y="250" width="68" height="10" rx="3.5" fill="#2E7A65" stroke="#194439" strokeWidth="1.5" />
          <line x1="116" y1="253" x2="172" y2="253" stroke="#8CE4C3" strokeWidth="1.1" opacity="0.7" />
        </g>
      )}

      {/* Low Step / Plate (5–15 cm) */}
      {props.includes('step_low') && (
        <g>
          <rect x="132" y="236" width="66" height="28" rx="4" fill="#3B4947" stroke="#1E2726" strokeWidth="1.8" />
          <rect x="132" y="236" width="66" height="7" rx="2.5" fill="#2E856E" stroke="#1B4F41" strokeWidth="1.3" />
          <line x1="138" y1="239" x2="192" y2="239" stroke="#90E6C5" strokeWidth="1" opacity="0.6" />
        </g>
      )}

      {/* Clock Reach Compass Ellipse on Floor */}
      {props.includes('clock_ring') && (
        <g opacity="0.78">
          <ellipse cx="174" cy="256" rx="98" ry="14" fill="#2F95B8" fillOpacity="0.06" stroke="#2F95B8" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="174" cy="242" r="3.2" fill="#E06D53" />
          <circle cx="272" cy="256" r="3.2" fill="#E06D53" />
          <circle cx="174" cy="270" r="3.2" fill="#E06D53" />
          <circle cx="76" cy="256" r="3.2" fill="#E06D53" />
        </g>
      )}

      {/* Modern Flat Weight Bench — Center */}
      {props.includes('bench_flat') && (
        <g>
          <rect x="136" y="200" width="12" height="59" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="212" y="200" width="12" height="59" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="148" y="220" width="64" height="6" rx="2" fill="#7D8E8A" stroke="#24302E" strokeWidth="1.2" />
          <rect x="124" y="256" width="36" height="8" rx="3" fill="#263130" />
          <rect x="200" y="256" width="36" height="8" rx="3" fill="#263130" />
          <rect x="120" y="184" width="120" height="18" rx="6" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" />
          <line x1="128" y1="188.5" x2="232" y2="188.5" stroke="#6E827E" strokeWidth="1.3" opacity="0.55" />
        </g>
      )}

      {/* Modern Flat Weight Bench — Left */}
      {props.includes('bench_flat_left') && (
        <g>
          <rect x="48" y="200" width="11" height="59" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="114" y="200" width="11" height="59" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="38" y="256" width="30" height="8" rx="3" fill="#263130" />
          <rect x="104" y="256" width="30" height="8" rx="3" fill="#263130" />
          <rect x="34" y="184" width="106" height="18" rx="6" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" />
          <line x1="42" y1="188.5" x2="132" y2="188.5" stroke="#6E827E" strokeWidth="1.2" opacity="0.55" />
        </g>
      )}

      {/* Modern Flat Weight Bench — Right */}
      {props.includes('bench_flat_right') && (
        <g>
          <rect x="218" y="210" width="11" height="49" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="296" y="210" width="11" height="49" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="206" y="256" width="32" height="8" rx="3" fill="#263130" />
          <rect x="284" y="256" width="32" height="8" rx="3" fill="#263130" />
          <rect x="202" y="194" width="122" height="18" rx="6" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" />
          <line x1="210" y1="198.5" x2="316" y2="198.5" stroke="#6E827E" strokeWidth="1.2" opacity="0.55" />
        </g>
      )}

      {/* 30-Degree Incline Weight Bench */}
      {props.includes('bench_30') && (
        <g>
          <line x1="196" y1="164" x2="218" y2="258" stroke="#859691" strokeWidth="9" strokeLinecap="round" />
          <line x1="196" y1="164" x2="218" y2="258" stroke="#24302E" strokeWidth="1.6" />
          <line x1="138" y1="204" x2="122" y2="258" stroke="#859691" strokeWidth="9" strokeLinecap="round" />
          <rect x="108" y="255" width="128" height="9" rx="4" fill="#263130" />
          <polygon points="116,204 232,124 242,138 126,218" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="126" y1="203" x2="230" y2="132" stroke="#6E827E" strokeWidth="1.3" opacity="0.55" />
        </g>
      )}

      {/* 45-Degree Incline Weight Bench (for Incline Bicep Curl) */}
      {props.includes('bench_45') && (
        <g>
          <line x1="146" y1="158" x2="124" y2="258" stroke="#859691" strokeWidth="8.5" strokeLinecap="round" />
          <line x1="196" y1="200" x2="212" y2="258" stroke="#859691" strokeWidth="8.5" strokeLinecap="round" />
          <rect x="112" y="255" width="114" height="9" rx="4" fill="#263130" />
          {/* Backrest 45° */}
          <polygon points="116,120 130,110 186,184 172,196" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Seat */}
          <rect x="170" y="186" width="52" height="16" rx="5" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" />
        </g>
      )}

      {/* 80-Degree Upright Seated Bench (for OHP & Overhead Triceps) */}
      {props.includes('bench_80') && (
        <g>
          <rect x="142" y="200" width="10" height="58" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="192" y="200" width="10" height="58" rx="2" fill={`url(#steelGrad-${uid})`} stroke="#24302E" strokeWidth="1.5" />
          <rect x="130" y="255" width="84" height="9" rx="4" fill="#263130" />
          {/* Tall 80° Backrest */}
          <polygon points="128,96 144,94 156,192 140,194" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Seat */}
          <rect x="144" y="186" width="64" height="16" rx="5" fill={`url(#padGrad-${uid})`} stroke="#1C2524" strokeWidth="1.8" />
        </g>
      )}

      {/* Modern Motorized Incline Treadmill with Animated Belt */}
      {props.includes('treadmill') && (
        <g>
          <polygon points="74,254 274,198 280,214 78,264" fill="#263332" stroke="#16201F" strokeWidth="2" strokeLinejoin="round" />
          <line
            x1="84"
            y1="251"
            x2="268"
            y2="201"
            stroke="#5CC5A5"
            strokeWidth="2.6"
            strokeDasharray="9 8"
            strokeDashoffset={(-beltPhase * 34).toFixed(1)}
            opacity="0.75"
          />
          <path d="M 262 204 L 278 106 L 292 106 L 276 206 Z" fill={`url(#steelGrad-${uid})`} stroke="#1E2827" strokeWidth="1.7" />
          <path d="M 232 132 L 276 116" stroke="#364644" strokeWidth="6" strokeLinecap="round" />
          <polygon points="264,90 308,82 310,108 266,112" fill="#182625" stroke="#0F1817" strokeWidth="1.8" />
          <rect x="272" y="93" width="28" height="10" rx="2.5" fill="#4BD19B" opacity="0.9" />
          <circle cx="272" cy="256" r="8" fill="#24302E" />
          <line x1="272" y1="212" x2="272" y2="256" stroke="#536562" strokeWidth="6" />
        </g>
      )}
    </g>
  );
}

function renderDumbbellAt(pt: Pt, small = false, vertical = false) {
  const w = small ? 12 : 17;
  const h = small ? 11 : 17;
  return (
    <g transform={`translate(${pt[0].toFixed(1)}, ${pt[1].toFixed(1)}) rotate(${vertical ? 90 : 0})`}>
      {/* Knurled chrome handle */}
      <line x1={-w} y1="0" x2={w} y2="0" stroke="#9AA9A5" strokeWidth="4.2" strokeLinecap="round" />
      <line x1={-w + 4} y1="-0.8" x2={w - 4} y2="-0.8" stroke="#E4EEEC" strokeWidth="1.2" strokeLinecap="round" />
      {/* Left rubber hex/round head */}
      <rect x={-w - 3} y={-h / 2} width={small ? 7 : 9} height={h} rx="3" fill="#2A3434" stroke="#121818" strokeWidth="1.5" />
      <line x1={-w} y1={-h / 2 + 2.5} x2={-w} y2={h / 2 - 2.5} stroke="#5B6E6C" strokeWidth="1.2" strokeLinecap="round" />
      {/* Right rubber head */}
      <rect x={w - (small ? 4 : 6)} y={-h / 2} width={small ? 7 : 9} height={h} rx="3" fill="#2A3434" stroke="#121818" strokeWidth="1.5" />
      <line x1={w + 1} y1={-h / 2 + 2.5} x2={w + 1} y2={h / 2 - 2.5} stroke="#5B6E6C" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}

function renderEzBarAtHands(lWrist: Pt, rWrist: Pt) {
  const mid = mixPt(lWrist, rWrist, 0.5);
  return (
    <g transform={`translate(${mid[0].toFixed(1)}, ${mid[1].toFixed(1)})`}>
      {/* Chrome EZ shaft */}
      <line x1="-22" y1="0" x2="22" y2="0" stroke="#A4B3AF" strokeWidth="4" strokeLinecap="round" />
      {/* Sculpted bumper plates side profile */}
      <circle cx="0" cy="0" r="14" fill="#2A3636" stroke="#121919" strokeWidth="1.8" />
      <circle cx="0" cy="0" r="9.5" fill="none" stroke="#4D6360" strokeWidth="1.2" />
      <circle cx="0" cy="0" r="3.4" fill="#D2DFDC" stroke="#1C2626" strokeWidth="1" />
    </g>
  );
}

function renderEzBarAtHips(pelvis: Pt) {
  return (
    <g transform={`translate(${pelvis[0].toFixed(1)}, ${(pelvis[1] - 6).toFixed(1)})`}>
      <rect x="-15" y="-9" width="30" height="18" rx="6" fill="#2E7A65" stroke="#173D34" strokeWidth="1.4" />
      <circle cx="0" cy="0" r="19" fill="#2A3636" stroke="#121919" strokeWidth="2" />
      <circle cx="0" cy="0" r="12" fill="#3B4B4A" stroke="#182221" strokeWidth="1.3" />
      <circle cx="0" cy="0" r="4" fill="#D5E3DF" />
    </g>
  );
}

/**
 * Dynamic Anatomical Muscle Activation Heatmap:
 * Glowing radial aura + crisp curved muscle-fiber striations that intensify smoothly
 * as `activation` approaches peak contraction (1.0)!
 */
function renderMuscleHighlights(
  pose: AthletePose,
  highlights: MuscleHighlight[],
  uid: string,
  activation: number
) {
  const glowOpacity = (0.34 + activation * 0.54).toFixed(2);
  const fiberOpacity = (0.45 + activation * 0.5).toFixed(2);

  const glow = (pt: Pt, rx: number, ry: number, rot = 0) => (
    <g transform={`translate(${pt[0].toFixed(1)}, ${pt[1].toFixed(1)}) rotate(${rot.toFixed(1)})`}>
      <ellipse cx="0" cy="0" rx={rx * 1.25} ry={ry * 1.25} fill={`url(#muscleGlow-${uid})`} opacity={glowOpacity} />
      <ellipse cx="0" cy="0" rx={rx * 0.78} ry={ry * 0.72} fill="#FF6B4A" opacity={(0.22 + activation * 0.34).toFixed(2)} />
      {/* Explicit directional muscle fiber striations */}
      <g stroke="#FFF1EC" strokeWidth="1.05" strokeLinecap="round" opacity={fiberOpacity}>
        <path d={`M ${(-rx * 0.55).toFixed(1)} ${(-ry * 0.32).toFixed(1)} Q 0 ${(-ry * 0.48).toFixed(1)} ${(rx * 0.55).toFixed(1)} ${(-ry * 0.32).toFixed(1)}`} fill="none" />
        <path d={`M ${(-rx * 0.65).toFixed(1)} 0 Q 0 ${(-ry * 0.1).toFixed(1)} ${(rx * 0.65).toFixed(1)} 0`} fill="none" />
        <path d={`M ${(-rx * 0.55).toFixed(1)} ${(ry * 0.32).toFixed(1)} Q 0 ${(ry * 0.48).toFixed(1)} ${(rx * 0.55).toFixed(1)} ${(ry * 0.32).toFixed(1)}`} fill="none" />
      </g>
    </g>
  );

  const torsoMid = mixPt(pose.neck, pose.pelvis, 0.48);
  const upperBackMid = mixPt(pose.neck, pose.pelvis, 0.28);
  const latsMid = mixPt(pose.rShoulder, pose.pelvis, 0.42);
  const quadMidR = mixPt(pose.rHip, pose.rKnee, 0.52);
  const quadMidL = mixPt(pose.lHip, pose.lKnee, 0.52);
  const vmoPtR = mixPt(pose.rHip, pose.rKnee, 0.84);
  const vmoPtL = mixPt(pose.lHip, pose.lKnee, 0.84);
  const calfMidR = mixPt(pose.rKnee, pose.rAnkle, 0.42);
  const bicepMidR = mixPt(pose.rShoulder, pose.rElbow, 0.52);
  const forearmMidR = mixPt(pose.rElbow, pose.rWrist, 0.45);

  const angleRThigh = (Math.atan2(pose.rKnee[1] - pose.rHip[1], pose.rKnee[0] - pose.rHip[0]) * 180) / Math.PI;
  const angleRShin = (Math.atan2(pose.rAnkle[1] - pose.rKnee[1], pose.rAnkle[0] - pose.rKnee[0]) * 180) / Math.PI;
  const angleTorso = (Math.atan2(pose.pelvis[1] - pose.neck[1], pose.pelvis[0] - pose.neck[0]) * 180) / Math.PI;
  const angleUpperArm = (Math.atan2(pose.rElbow[1] - pose.rShoulder[1], pose.rElbow[0] - pose.rShoulder[0]) * 180) / Math.PI;
  const angleForearm = (Math.atan2(pose.rWrist[1] - pose.rElbow[1], pose.rWrist[0] - pose.rElbow[0]) * 180) / Math.PI;

  return (
    <g className="pointer-events-none">
      {highlights.includes('glutes') && glow(pose.rHip, 15, 11, angleTorso)}
      {highlights.includes('outer_hip') && glow(pose.rHip, 13, 13, 0)}
      {highlights.includes('hamstrings') && glow(mixPt(pose.rHip, pose.rKnee, 0.48), 18, 8.5, angleRThigh)}
      {highlights.includes('quads') && (
        <>
          {glow(quadMidR, 17, 9, angleRThigh)}
          {pose.facing === 'front' && glow(quadMidL, 16, 8.5, 90)}
        </>
      )}
      {highlights.includes('vmo') && (
        <>
          {glow(vmoPtR, 10.5, 8, angleRThigh)}
          {pose.facing === 'front' && glow(vmoPtL, 10.5, 8, 90)}
        </>
      )}
      {highlights.includes('calves') && glow(calfMidR, 14, 7.5, angleRShin)}
      {highlights.includes('core') && glow(mixPt(torsoMid, pose.pelvis, 0.34), 16, 10.5, angleTorso)}
      {highlights.includes('upper_back') && glow(upperBackMid, 16, 11.5, angleTorso)}
      {highlights.includes('lats') && glow(latsMid, 16, 10, angleTorso)}
      {highlights.includes('chest') && glow(mixPt(pose.lShoulder, pose.rShoulder, 0.5), 16, 10.5, angleTorso * 0.2)}
      {highlights.includes('shoulders') && (
        <>
          {glow(pose.rShoulder, 11.5, 10, 0)}
          {pose.facing === 'front' && glow(pose.lShoulder, 11.5, 10, 0)}
        </>
      )}
      {highlights.includes('biceps') && glow(bicepMidR, 12, 7.5, angleUpperArm)}
      {highlights.includes('triceps') && glow(bicepMidR, 12.5, 7.5, angleUpperArm)}
      {highlights.includes('forearms') && glow(forearmMidR, 11, 6, angleForearm)}
      {highlights.includes('hip_flexor') && glow(mixPt(pose.pelvis, pose.lKnee, 0.3), 13, 8, angleRThigh)}
      {highlights.includes('neck') && glow(pose.neck, 9.5, 8, 0)}
    </g>
  );
}

/**
 * Explicit Spine Alignment & Active Joint Hinge Blueprint Overlay
 * Shows a clean subtle emerald axis along the spine + delicate joint rings on knee & elbow
 * so neutral posture and joint hinge mechanics are visually explicit.
 */
function renderPostureGuideOverlay(p: AthletePose, activation: number) {
  const pulseR = 6.2 + activation * 2.2;
  return (
    <g className="pointer-events-none" opacity="0.72">
      <line
        x1={p.neck[0]}
        y1={p.neck[1]}
        x2={p.pelvis[0]}
        y2={p.pelvis[1]}
        stroke="#2E856E"
        strokeWidth="1.7"
        strokeDasharray="3.5 3.5"
        strokeLinecap="round"
      />
      <circle cx={p.neck[0]} cy={p.neck[1]} r="2.8" fill="#5CC5A5" stroke="#FFFFFF" strokeWidth="1" />
      <circle cx={p.pelvis[0]} cy={p.pelvis[1]} r="3.2" fill="#5CC5A5" stroke="#FFFFFF" strokeWidth="1" />
      {/* Subtle active hinge cues on near elbow & near knee */}
      <circle cx={p.rElbow[0]} cy={p.rElbow[1]} r={pulseR.toFixed(1)} fill="none" stroke="#2F95B8" strokeWidth="1.1" strokeDasharray="2.5 2.5" opacity="0.55" />
      <circle cx={p.rKnee[0]} cy={p.rKnee[1]} r={pulseR.toFixed(1)} fill="none" stroke="#2F95B8" strokeWidth="1.1" strokeDasharray="2.5 2.5" opacity="0.55" />
    </g>
  );
}

function renderAthletePose(
  p: AthletePose,
  props: ExercisePropType[],
  highlights: MuscleHighlight[],
  uid: string,
  activation: number,
  isGhost = false
) {
  const ink = isGhost ? '#5A857D' : '#1A2422';
  const skinNear = isGhost ? '#94BEB5' : `url(#skinNear-${uid})`;
  const skinFar = isGhost ? '#86B0A7' : `url(#skinFar-${uid})`;
  const shirtNear = isGhost ? '#88B4AB' : `url(#shirtNear-${uid})`;
  const shirtFar = isGhost ? '#7AA69D' : `url(#shirtFar-${uid})`;
  const shortsNear = isGhost ? '#7AA69D' : `url(#shortsNear-${uid})`;
  const shortsFar = isGhost ? '#6D9890' : `url(#shortsFar-${uid})`;
  const hair = isGhost ? '#5A857D' : '#2E2622';

  const drawShoe = (knee: Pt, ankle: Pt, far: boolean) => {
    const dir = p.facing === 'left' ? -1 : p.facing === 'front' ? (far ? -0.45 : 0.45) : 1;
    const footLen = p.facing === 'front' ? 14 : 20;
    const dx = dir * footLen;
    const dy = p.facing === 'up' || p.facing === 'down' ? (ankle[1] < 245 ? -7 : 3) : 4;
    const angle =
      p.facing === 'up' && ankle[1] < 235
        ? (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 65
        : 0;
    const sign = dir < 0 ? -1 : 1;
    return (
      <g transform={`translate(${ankle[0].toFixed(1)}, ${ankle[1].toFixed(1)}) rotate(${angle.toFixed(1)})`}>
        {/* White athletic ankle sock collar */}
        {!isGhost && (
          <rect x="-5.5" y="-8.5" width="11" height="6" rx="2.5" fill={far ? '#DFE7E5' : '#F6FAF9'} stroke={ink} strokeWidth="1.2" />
        )}
        {/* Sculpted modern running shoe */}
        <path
          d={`M ${(-6.5 * sign).toFixed(1)} -4 Q ${(dx * 0.48).toFixed(1)} -7.5 ${(dx + 4.5 * sign).toFixed(1)} ${dy} L ${(dx + 4.5 * sign).toFixed(1)} ${dy + 5.5} L ${(-7.5 * sign).toFixed(1)} ${dy + 5.5} Z`}
          fill={isGhost ? '#8BB5AC' : far ? '#DCE4E2' : '#F4F8F7'}
          stroke={ink}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Emerald athletic heel accent */}
        {!isGhost && (
          <path
            d={`M ${(-6.5 * sign).toFixed(1)} -3.5 L ${(-1.5 * sign).toFixed(1)} -3.5 L ${(-2.5 * sign).toFixed(1)} ${dy + 2.5} L ${(-7 * sign).toFixed(1)} ${dy + 2.5} Z`}
            fill={far ? '#256958' : '#2E856E'}
          />
        )}
        {/* Cushioned midsole */}
        <line
          x1={-7.5 * sign}
          y1={dy + 4.8}
          x2={dx + 4.5 * sign}
          y2={dy + 4.8}
          stroke={isGhost ? '#6D9890' : '#253230'}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    );
  };

  const drawLeg = (hip: Pt, knee: Pt, ankle: Pt, far: boolean) => {
    const shortsEnd = mixPt(hip, knee, 0.56);
    const skin = far ? skinFar : skinNear;
    const shorts = far ? shortsFar : shortsNear;
    return (
      <g>
        {/* Sculpted Shin / Calf */}
        <path d={taperedCapsulePath(knee, ankle, 8.4, 5.2)} fill={skin} stroke={ink} strokeWidth="1.5" />
        {/* Thigh */}
        <path d={taperedCapsulePath(hip, knee, 12.6, 8.4)} fill={skin} stroke={ink} strokeWidth="1.5" />
        {/* Subtle knee cap joint contour */}
        {!isGhost && !far && (
          <circle cx={knee[0]} cy={knee[1]} r="4.2" fill="#FFF3E6" opacity="0.28" />
        )}
        {/* Athletic Performance Shorts */}
        <path d={taperedCapsulePath(hip, shortsEnd, 13.8, 11.5)} fill={shorts} stroke={ink} strokeWidth="1.55" />
        {/* Crisp Emerald Side Stripe on Shorts */}
        {!isGhost && !far && (
          <line
            x1={hip[0]}
            y1={hip[1]}
            x2={shortsEnd[0]}
            y2={shortsEnd[1]}
            stroke="#5CC5A5"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.72"
          />
        )}
        {/* Sneaker */}
        {drawShoe(knee, ankle, far)}
      </g>
    );
  };

  const drawArm = (shoulder: Pt, elbow: Pt, wrist: Pt, far: boolean) => {
    const sleeveEnd = mixPt(shoulder, elbow, 0.44);
    const skin = far ? skinFar : skinNear;
    const shirt = far ? shirtFar : shirtNear;
    return (
      <g>
        {/* Forearm */}
        <path d={taperedCapsulePath(elbow, wrist, 6.8, 4.6)} fill={skin} stroke={ink} strokeWidth="1.45" />
        {/* Upper Arm */}
        <path d={taperedCapsulePath(shoulder, elbow, 9.4, 6.8)} fill={skin} stroke={ink} strokeWidth="1.45" />
        {/* Performance Raglan Sleeve */}
        <path d={taperedCapsulePath(shoulder, sleeveEnd, 10.8, 9.0)} fill={shirt} stroke={ink} strokeWidth="1.5" />
        {/* Sleeve hem highlight */}
        {!isGhost && !far && (
          <circle cx={shoulder[0]} cy={shoulder[1]} r="5" fill="#7CE0BE" opacity="0.16" />
        )}
        {/* Sculpted Hand / Grip */}
        <circle cx={wrist[0]} cy={wrist[1]} r="5.1" fill={skin} stroke={ink} strokeWidth="1.4" />
        {!isGhost && !far && (
          <circle cx={wrist[0] + 1.5} cy={wrist[1] - 1.2} r="1.8" fill="#FFF2E4" opacity="0.45" />
        )}
      </g>
    );
  };

  const isFront = p.facing === 'front';
  const torsoPath = isFront
    ? `M ${p.lShoulder[0] - 6.5} ${p.lShoulder[1] - 4} L ${p.rShoulder[0] + 6.5} ${p.rShoulder[1] - 4} L ${p.rHip[0] + 4.5} ${p.rHip[1] + 4} L ${p.lHip[0] - 4.5} ${p.lHip[1] + 4} Z`
    : taperedCapsulePath(mixPt(p.lShoulder, p.rShoulder, 0.5), p.pelvis, 16.4, 12.6);

  const pelvisBridge = isFront
    ? `M ${p.lHip[0] - 7} ${p.lHip[1] - 6} L ${p.rHip[0] + 7} ${p.rHip[1] - 6} L ${p.rHip[0] + 9} ${p.rHip[1] + 10} L ${p.lHip[0] - 9} ${p.lHip[1] + 10} Z`
    : taperedCapsulePath(mixPt(p.pelvis, p.neck, 0.14), p.pelvis, 13.4, 14.2);

  const hairAngle =
    p.facing === 'left' ? -15 : p.facing === 'up' ? -78 : p.facing === 'down' ? 72 : 12;
  const facingSign = p.facing === 'left' ? -1 : 1;

  return (
    <g
      opacity={isGhost ? 0.16 : 1}
      strokeDasharray={isGhost ? '3 3' : undefined}
    >
      {/* Far Arm & Equipment */}
      {drawArm(p.lShoulder, p.lElbow, p.lWrist, true)}
      {!isGhost && (props.includes('db_both') || props.includes('db_far')) && renderDumbbellAt(p.lWrist, false)}
      {!isGhost && props.includes('db_2kg_both') && renderDumbbellAt(p.lWrist, true)}
      {drawLeg(p.lHip, p.lKnee, p.lAnkle, true)}

      {/* Neck */}
      <path d={taperedCapsulePath(p.head, p.neck, 6.2, 7.2)} fill={skinNear} stroke={ink} strokeWidth="1.4" />

      {/* Performance Athletic Torso */}
      <path d={torsoPath} fill={shirtNear} stroke={ink} strokeWidth="1.65" strokeLinejoin="round" />

      {/* Crisp Crew Collar Trim */}
      {!isGhost && (
        <ellipse
          cx={p.neck[0]}
          cy={p.neck[1] + 3}
          rx={isFront ? 9.5 : 7}
          ry="3.2"
          fill="none"
          stroke="#7FE0BF"
          strokeWidth="1.6"
          opacity="0.72"
        />
      )}

      {/* Pelvis / Shorts Waistband */}
      <path d={pelvisBridge} fill={shortsNear} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />

      {/* Rolled Towel Between Knees (Wall Sit) */}
      {!isGhost && props.includes('towel_knee') && (
        <ellipse cx={p.rKnee[0] - 8} cy={p.rKnee[1] - 2} rx="10" ry="7" fill="#F2F7F5" stroke="#4D6E65" strokeWidth="1.5" />
      )}

      {/* Near Leg */}
      {drawLeg(p.rHip, p.rKnee, p.rAnkle, false)}

      {/* Dynamic Pulsing Anatomical Muscle Heatmap */}
      {!isGhost && renderMuscleHighlights(p, highlights, uid, activation)}

      {/* Hip Equipment (Hip Thrust EZ-Bar or Single-Leg Dumbbell) */}
      {!isGhost && props.includes('ezbar_hips') && renderEzBarAtHips(p.pelvis)}
      {!isGhost && props.includes('db_hip') && renderDumbbellAt([p.pelvis[0] + 4, p.pelvis[1] - 8], false)}

      {/* Expressive Sculpted Head Profile (shows clear gaze direction!) */}
      <g transform={`translate(${p.head[0].toFixed(1)}, ${p.head[1].toFixed(1)}) rotate(${hairAngle})`}>
        {/* Subtle profile nose silhouette so gaze direction is unmistakable */}
        {!isFront && !isGhost && (
          <path
            d={`M ${(12.5 * facingSign).toFixed(1)} -2 L ${(16.2 * facingSign).toFixed(1)} 1.5 L ${(12.5 * facingSign).toFixed(1)} 3.8 Z`}
            fill={skinNear}
            stroke={ink}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )}
        <circle cx="0" cy="0" r="13.8" fill={skinNear} stroke={ink} strokeWidth="1.65" />
        {/* Ear detail */}
        {!isFront && !isGhost && (
          <circle cx={-3.5 * facingSign} cy="1.8" r="2.6" fill="#DFB491" stroke={ink} strokeWidth="1" />
        )}
        {/* Modern styled hair silhouette + highlight sheen */}
        <path
          d={
            isFront
              ? 'M -13.5 -3 C -13 -16.5, 13 -16.5, 13.5 -3 C 9 -9, -9 -9, -13.5 -3 Z'
              : p.facing === 'left'
                ? 'M -12 -6 C -6 -16.5, 13 -15.5, 14 -1 C 12 4.5, 8 7, 5 4 C 3 -4, -5 -7, -12 -6 Z'
                : 'M 12 -6 C 6 -16.5, -13 -15.5, -14 -1 C -12 4.5, -8 7, -5 4 C -3 -4, 5 -7, 12 -6 Z'
          }
          fill={hair}
          stroke={ink}
          strokeWidth="1.2"
        />
        {!isGhost && (
          <path
            d={isFront ? 'M -7 -10 Q 0 -13 7 -10' : `M ${(-6 * facingSign).toFixed(1)} -10 Q 0 -13 ${(6 * facingSign).toFixed(1)} -9`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.24"
          />
        )}
      </g>

      {/* Chest Goblet Dumbbell / Pullover Dumbbell */}
      {!isGhost && props.includes('db_chest') && renderDumbbellAt(mixPt(p.lWrist, p.rWrist, 0.5), false, true)}

      {/* EZ-Bar Held in Hands */}
      {!isGhost && props.includes('ezbar_hands') && renderEzBarAtHands(p.lWrist, p.rWrist)}

      {/* Near Arm & Equipment */}
      {drawArm(p.rShoulder, p.rElbow, p.rWrist, false)}
      {!isGhost && (props.includes('db_both') || props.includes('db_near')) && renderDumbbellAt(p.rWrist, false)}
      {!isGhost && props.includes('db_2kg_both') && renderDumbbellAt(p.rWrist, true)}
    </g>
  );
}

export const ExerciseIllustrationSvg: React.FC<ExerciseIllustrationSvgProps> = ({
  sceneId,
  animated = false,
  speed = 1,
  manualT = null,
  showGhost = true,
  showGuides = true,
  onPhaseChange,
  className = '',
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const scene = EXERCISE_SCENES[sceneId];
  const [animState, setAnimState] = useState<{
    t: number;
    u: number;
    phase: ExercisePhaseInfo['phase'];
  }>({ t: 1, u: 0.55, phase: 'peak' });

  useEffect(() => {
    if (manualT !== null) {
      const clamped = Math.max(0, Math.min(1, manualT));
      const phase: ExercisePhaseInfo['phase'] =
        clamped < 0.08 ? 'start' : clamped > 0.92 ? 'peak' : 'concentric';
      setAnimState({ t: clamped, u: clamped * 0.5, phase });
      onPhaseChange?.({
        t: clamped,
        phase,
        phaseLabel:
          phase === 'start'
            ? 'Poziție Start'
            : phase === 'peak'
              ? 'Punct maxim (Contracție)'
              : `Control manual (${Math.round(clamped * 100)}%)`,
        breathHint: clamped > 0.5 ? 'Expiră pe efort' : 'Inspiră controlat',
      });
      return;
    }

    if (!animated) {
      setAnimState({ t: 1, u: 0.55, phase: 'peak' });
      onPhaseChange?.({
        t: 1,
        phase: 'peak',
        phaseLabel: 'Poziție finală',
        breathHint: 'Pauză — apasă Redă pentru mișcare',
      });
      return;
    }

    let rafId = 0;
    const safeSpeed = Math.max(0.35, Math.min(2.2, speed));
    const cycle = (scene.cycleMs || 2600) / safeSpeed;
    const startTs = performance.now();
    let lastReportedPhase: ExercisePhaseInfo['phase'] | null = null;

    const tick = (now: number) => {
      const elapsed = (now - startTs) % cycle;
      const u = elapsed / cycle;
      // Smooth athletic tempo: 0..0.14 start pause, 0.14..0.48 concentric, 0.48..0.68 peak hold, 0.68..1.0 eccentric return
      let t = 0;
      let phase: ExercisePhaseInfo['phase'] = 'start';
      if (u < 0.14) {
        t = 0;
        phase = 'start';
      } else if (u < 0.48) {
        const local = (u - 0.14) / 0.34;
        t = 0.5 - 0.5 * Math.cos(Math.PI * local);
        phase = 'concentric';
      } else if (u < 0.68) {
        t = 1;
        phase = 'peak';
      } else {
        const local = (u - 0.68) / 0.32;
        t = 0.5 + 0.5 * Math.cos(Math.PI * local);
        phase = 'eccentric';
      }

      setAnimState({ t, u, phase });

      if (onPhaseChange && phase !== lastReportedPhase) {
        lastReportedPhase = phase;
        onPhaseChange({
          t,
          phase,
          phaseLabel:
            phase === 'start'
              ? 'Poziție Start'
              : phase === 'concentric'
                ? 'Execuție activă'
                : phase === 'peak'
                  ? 'Menține contracția (1s)'
                  : 'Revenire lentă controlată',
          breathHint:
            phase === 'concentric' || phase === 'peak'
              ? 'Expiră pe efort'
              : 'Inspiră controlat',
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [animated, speed, manualT, scene.cycleMs, onPhaseChange]);

  const phaseT = animState.t;
  const currentPose = animated || manualT !== null ? lerpPose(scene.start, scene.end, phaseT) : scene.end;
  const arrowMarkerId = `arr-${uid}`;
  const arrowStartMarkerId = `arrs-${uid}`;

  // Dynamic floor shadow tracks athlete pelvis X smoothly
  const shadowCx = Math.max(90, Math.min(270, currentPose.pelvis[0]));

  return (
    <svg
      viewBox="0 0 360 300"
      className={`block h-full w-full select-none ${className}`}
      role="img"
      aria-label={`Animație exercițiu ${sceneId}`}
    >
      <defs>
        {/* Theme-Adaptive Athletic Studio Backdrop (Soft Sage in Light, Deep Lagoon in Dark) */}
        <radialGradient id={`bg-${uid}`} cx="50%" cy="38%" r="68%">
          <stop offset="0%" style={{ stopColor: 'var(--studio-bg-1, #F3F9F7)' }} />
          <stop offset="68%" style={{ stopColor: 'var(--studio-bg-2, #E4F1ED)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--studio-bg-3, #D4E7E1)' }} />
        </radialGradient>

        {/* Subtle Studio Ceiling Spotlight */}
        <radialGradient id={`spot-${uid}`} cx="50%" cy="0%" r="62%">
          <stop offset="0%" stopColor="#5EE09A" stopOpacity="0.2" />
          <stop offset="60%" stopColor="#59CCF0" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#2F95B8" stopOpacity="0" />
        </radialGradient>

        {/* Sculpted Skin Shading Gradients */}
        <linearGradient id={`skinNear-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5D3B4" />
          <stop offset="100%" stopColor="#DFAC84" />
        </linearGradient>
        <linearGradient id={`skinFar-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DFB38F" />
          <stop offset="100%" stopColor="#C4916B" />
        </linearGradient>

        {/* Cronica Performance Techwear Tee */}
        <linearGradient id={`shirtNear-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2E856E" />
          <stop offset="100%" stopColor="#1B5246" />
        </linearGradient>
        <linearGradient id={`shirtFar-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#206050" />
          <stop offset="100%" stopColor="#153E35" />
        </linearGradient>

        {/* Deep Slate Performance Shorts */}
        <linearGradient id={`shortsNear-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#324042" />
          <stop offset="100%" stopColor="#1B2426" />
        </linearGradient>
        <linearGradient id={`shortsFar-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#243032" />
          <stop offset="100%" stopColor="#151D1E" />
        </linearGradient>

        {/* Equipment Materials */}
        <linearGradient id={`matGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#36846F" />
          <stop offset="50%" stopColor="#469D85" />
          <stop offset="100%" stopColor="#2F7562" />
        </linearGradient>
        <linearGradient id={`padGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3F4C4B" />
          <stop offset="100%" stopColor="#212A29" />
        </linearGradient>
        <linearGradient id={`steelGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#A6B5B1" />
          <stop offset="50%" stopColor="#D2DFDC" />
          <stop offset="100%" stopColor="#7C8D89" />
        </linearGradient>

        {/* Glowing Anatomical Muscle Activation Radial Gradient */}
        <radialGradient id={`muscleGlow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF6B4A" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#E06D53" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#E06D53" stopOpacity="0" />
        </radialGradient>

        {/* Crisp Arrowhead Markers */}
        <marker
          id={arrowMarkerId}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth={compact ? 5 : 6.2}
          markerHeight={compact ? 5 : 6.2}
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill="#E06D53" />
        </marker>
        <marker
          id={arrowStartMarkerId}
          viewBox="0 0 10 10"
          refX="3"
          refY="5"
          markerWidth={compact ? 5 : 6.2}
          markerHeight={compact ? 5 : 6.2}
          orient="auto"
        >
          <path d="M 9 1.5 L 1.2 5 L 9 8.5 z" fill="#E06D53" />
        </marker>
      </defs>

      {/* Studio Background & Ambient Spotlight */}
      <rect x="0" y="0" width="360" height="300" fill={`url(#bg-${uid})`} />
      <rect x="0" y="0" width="360" height="300" fill={`url(#spot-${uid})`} />

      {/* Grounded Dynamic Floor Shadow */}
      <ellipse cx={shadowCx} cy="265" rx="92" ry="7.5" fill="#183A32" opacity="0.11" />
      <ellipse cx={shadowCx} cy="265" rx="52" ry="4" fill="#183A32" opacity="0.12" />

      {/* Detailed Home Equipment Props */}
      {renderBackgroundProps(scene.props, uid, animState.u)}

      {/* Clean Blueprint Start Reference Silhouette */}
      {showGhost && renderAthletePose(scene.start, scene.props, [], uid, 0, true)}

      {/* Solid Animated Athlete with Sculpted Gradients & Dynamic Muscle Glow */}
      {renderAthletePose(currentPose, scene.props, scene.highlights, uid, phaseT, false)}

      {/* Explicit Neutral Spine / Alignment Blueprint Axis */}
      {showGuides && !compact && renderPostureGuideOverlay(currentPose, phaseT)}

      {/* Animated Luminous Motion Trajectory Arrows */}
      <g opacity={compact ? 0.92 : 0.96}>
        {scene.arrows.map((a, idx) => (
          <g key={idx}>
            {/* Soft terracotta aura rail */}
            <path
              d={a.d}
              fill="none"
              stroke="#E06D53"
              strokeWidth={compact ? 5.2 : 6.2}
              strokeLinecap="round"
              opacity="0.18"
            />
            {/* Crisp animated directional flow line */}
            <path
              d={a.d}
              fill="none"
              stroke="#E06D53"
              strokeWidth={compact ? 2.8 : 2.5}
              strokeLinecap="round"
              strokeDasharray={compact ? undefined : '7 4'}
              strokeDashoffset={compact ? undefined : (-animState.u * 44).toFixed(1)}
              markerEnd={`url(#${arrowMarkerId})`}
              markerStart={a.bidirectional ? `url(#${arrowStartMarkerId})` : undefined}
            />
          </g>
        ))}
      </g>

      {/* Razor-Thin Live Tempo Progress Bar Along Bottom Edge (Full View Only) */}
      {!compact && (
        <g>
          <rect x="0" y="296" width="360" height="4" fill="#183A32" opacity="0.08" />
          <rect
            x="0"
            y="296"
            width={Math.max(4, phaseT * 360)}
            height="4"
            fill={animState.phase === 'peak' ? '#E06D53' : '#2E856E'}
          />
        </g>
      )}
    </svg>
  );
};
