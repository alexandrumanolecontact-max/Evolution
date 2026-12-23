import React, { useId } from 'react';

interface ActivityRingsSvgProps {
  movePct: number; // 0..100+
  nutritionPct: number; // 0..100+
  mindPct: number; // 0..100+
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerSublabel?: string;
  showCenter?: boolean;
  className?: string;
}

/**
 * Apple Watch / iOS Fitness-style 3-ring concentric SVG gauge.
 * Smooth animated stroke transitions with vibrant system gradients & subtle glow.
 */
export const ActivityRingsSvg: React.FC<ActivityRingsSvgProps> = ({
  movePct,
  nutritionPct,
  mindPct,
  size = 148,
  strokeWidth = 12,
  centerLabel,
  centerSublabel,
  showCenter = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const cx = size / 2;
  const cy = size / 2;
  const gap = Math.max(2, Math.round(strokeWidth * 0.28));

  const r1 = Math.max(6, cx - strokeWidth / 2 - 2);
  const r2 = Math.max(4, r1 - strokeWidth - gap);
  const r3 = Math.max(2, r2 - strokeWidth - gap);

  const rings = [
    {
      id: 'move',
      r: r1,
      pct: Math.min(100, Math.max(0, movePct)),
      closed: movePct >= 100,
      gradId: `ring-move-${uid}`,
      c1: '#FA114F',
      c2: '#FF4F7B',
      track: 'rgba(250, 17, 79, 0.16)',
    },
    {
      id: 'nutrition',
      r: r2,
      pct: Math.min(100, Math.max(0, nutritionPct)),
      closed: nutritionPct >= 100,
      gradId: `ring-nutri-${uid}`,
      c1: '#28CD41',
      c2: '#8CEB34',
      track: 'rgba(48, 209, 88, 0.17)',
    },
    {
      id: 'mind',
      r: r3,
      pct: Math.min(100, Math.max(0, mindPct)),
      closed: mindPct >= 100,
      gradId: `ring-mind-${uid}`,
      c1: '#007AFF',
      c2: '#32ADE6',
      track: 'rgba(0, 122, 255, 0.17)',
    },
  ];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          {rings.map((ring) => (
            <linearGradient key={ring.gradId} id={ring.gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={ring.c1} />
              <stop offset="100%" stopColor={ring.c2} />
            </linearGradient>
          ))}
        </defs>

        {rings.map((ring) => {
          const circumference = 2 * Math.PI * ring.r;
          // Show a subtle dot at 0% only if > 0, otherwise smooth arc
          const visualPct = ring.pct > 0 ? Math.max(4, ring.pct) : 0;
          const dashOffset = circumference * (1 - visualPct / 100);
          return (
            <g key={ring.id}>
              {/* Track */}
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.track}
                strokeWidth={strokeWidth}
              />
              {/* Active Progress Arc */}
              {visualPct > 0 && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={ring.r}
                  fill="none"
                  stroke={`url(#${ring.gradId})`}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${cx} ${cy})`}
                  style={{
                    transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                    filter: ring.closed
                      ? `drop-shadow(0 0 ${Math.max(2, strokeWidth * 0.45)}px ${ring.c1}66)`
                      : undefined,
                  }}
                />
              )}
            </g>
          );
        })}
      </svg>

      {showCenter && centerLabel !== undefined && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-xl font-extrabold leading-none tracking-tight text-[#1C1C1E] tabular-nums dark:text-white">
            {centerLabel}
          </span>
          {centerSublabel && (
            <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              {centerSublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
