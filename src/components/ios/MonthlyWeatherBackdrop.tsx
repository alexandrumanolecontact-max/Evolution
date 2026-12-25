import React from 'react';
import type { MonthlyWeatherTheme } from '../../lib/monthlyThemes';

interface MonthlyWeatherBackdropProps {
  theme: MonthlyWeatherTheme;
  isDark: boolean;
  enabled: boolean;
}

// Deterministic particle seeds so rendering is 100% stable and zero-layout-shift
const PARTICLES = [
  { left: 4, size: 6, dur: 15, delay: -2, sway: 18 },
  { left: 11, size: 9, dur: 19, delay: -9, sway: -22 },
  { left: 18, size: 5, dur: 13, delay: -5, sway: 14 },
  { left: 26, size: 10, dur: 22, delay: -14, sway: -18 },
  { left: 33, size: 6, dur: 16, delay: -7, sway: 20 },
  { left: 41, size: 8, dur: 18, delay: -1, sway: -15 },
  { left: 49, size: 5, dur: 14, delay: -11, sway: 16 },
  { left: 57, size: 10, dur: 21, delay: -4, sway: -24 },
  { left: 64, size: 7, dur: 17, delay: -13, sway: 19 },
  { left: 72, size: 6, dur: 15, delay: -8, sway: -14 },
  { left: 79, size: 9, dur: 20, delay: -3, sway: 22 },
  { left: 86, size: 5, dur: 14, delay: -10, sway: -16 },
  { left: 93, size: 8, dur: 18, delay: -6, sway: 15 },
  { left: 97, size: 6, dur: 16, delay: -12, sway: -12 },
];

const FIREFLIES = [
  { left: 8, top: 22, size: 5, dur: 5.5, delay: 0.2 },
  { left: 21, top: 64, size: 4, dur: 6.8, delay: 1.4 },
  { left: 34, top: 32, size: 6, dur: 7.2, delay: 2.3 },
  { left: 48, top: 76, size: 4, dur: 5.8, delay: 0.9 },
  { left: 62, top: 18, size: 5, dur: 6.4, delay: 3.1 },
  { left: 74, top: 54, size: 6, dur: 7.6, delay: 1.8 },
  { left: 85, top: 28, size: 4, dur: 5.2, delay: 2.6 },
  { left: 92, top: 70, size: 5, dur: 6.5, delay: 0.5 },
  { left: 15, top: 82, size: 4, dur: 6.1, delay: 2.9 },
  { left: 54, top: 44, size: 5, dur: 7.0, delay: 1.1 },
];

const RAIN_DROPS = Array.from({ length: 18 }, (_, i) => ({
  left: ((i * 19 + 5) % 98) + 1,
  height: 28 + (i % 4) * 12,
  dur: 1.35 + (i % 5) * 0.28,
  delay: -((i * 0.43) % 2.4),
}));

/**
 * Subtle, non-intrusive ambient weather layer pinned behind the UI cards,
 * matching each month's real atmosphere (snow, frost, spring rain, cherry blossoms,
 * fireflies, summer rays, Perseids, autumn leaves, misty November rain).
 */
export const MonthlyWeatherBackdrop: React.FC<MonthlyWeatherBackdropProps> = ({
  theme,
  isDark,
  enabled,
}) => {
  if (!enabled) return null;

  const { effect } = theme;
  const isSnow = effect === 'snow' || effect === 'frost' || effect === 'winter_snow_glow';
  const isRain = effect === 'spring_rain' || effect === 'autumn_rain';
  const isBlossom = effect === 'cherry_blossoms';
  const isLeaves = effect === 'golden_leaves' || effect === 'autumn_maple';
  const isFireflies = effect === 'fireflies' || effect === 'spring_bloom';
  const isSummer = effect === 'summer_sun';
  const isPerseids = effect === 'perseids';

  return (
    <div
      aria-hidden="true"
      className="weather-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* SNOW / FROST / DECEMBER WARM SNOW */}
      {isSnow && (
        <>
          {PARTICLES.map((p, i) => (
            <span
              key={`snow-${i}`}
              className="weather-fall-particle absolute -top-4 rounded-full"
              style={
                {
                  left: `${p.left}%`,
                  width: `${p.size * (effect === 'frost' ? 0.7 : 0.85)}px`,
                  height: `${p.size * (effect === 'frost' ? 0.7 : 0.85)}px`,
                  background:
                    effect === 'frost'
                      ? isDark
                        ? 'radial-gradient(circle, rgba(226,222,255,0.85), rgba(168,155,245,0.1))'
                        : 'radial-gradient(circle, rgba(142,126,224,0.42), transparent)'
                      : isDark
                        ? 'radial-gradient(circle, rgba(240,250,255,0.88), rgba(154,224,250,0.1))'
                        : 'radial-gradient(circle, rgba(94,162,196,0.38), transparent)',
                  opacity: isDark ? 0.48 : 0.42,
                  animationDuration: `${p.dur}s`,
                  animationDelay: `${p.delay}s`,
                  '--sway': `${p.sway}px`,
                } as React.CSSProperties
              }
            />
          ))}
          {effect === 'winter_snow_glow' &&
            FIREFLIES.slice(0, 6).map((f, i) => (
              <span
                key={`dec-glow-${i}`}
                className="weather-firefly absolute rounded-full"
                style={{
                  left: `${f.left}%`,
                  top: `${f.top}%`,
                  width: `${f.size + 4}px`,
                  height: `${f.size + 4}px`,
                  background: isDark
                    ? 'radial-gradient(circle, rgba(255,222,130,0.82), rgba(244,180,72,0) 70%)'
                    : 'radial-gradient(circle, rgba(224,162,48,0.38), transparent 70%)',
                  animationDuration: `${f.dur + 1.5}s`,
                  animationDelay: `${f.delay}s`,
                }}
              />
            ))}
        </>
      )}

      {/* SPRING / NOVEMBER RAIN + SOFT MIST */}
      {isRain && (
        <>
          {effect === 'autumn_rain' && (
            <div
              className="weather-fog-band absolute inset-x-0 bottom-0 h-56"
              style={{
                background: isDark
                  ? 'linear-gradient(to top, rgba(124,188,204,0.14), transparent)'
                  : 'linear-gradient(to top, rgba(120,156,168,0.15), transparent)',
              }}
            />
          )}
          {RAIN_DROPS.map((r, i) => (
            <span
              key={`rain-${i}`}
              className="weather-rain-drop absolute -top-12 w-[1.2px] rounded-full"
              style={{
                left: `${r.left}%`,
                height: `${r.height}px`,
                background:
                  effect === 'spring_rain'
                    ? isDark
                      ? 'linear-gradient(to bottom, transparent, rgba(114,226,204,0.45))'
                      : 'linear-gradient(to bottom, transparent, rgba(56,158,142,0.30))'
                    : isDark
                      ? 'linear-gradient(to bottom, transparent, rgba(162,212,226,0.38))'
                      : 'linear-gradient(to bottom, transparent, rgba(96,136,152,0.28))',
                animationDuration: `${r.dur}s`,
                animationDelay: `${r.delay}s`,
              }}
            />
          ))}
        </>
      )}

      {/* APRIL CHERRY BLOSSOM PETALS */}
      {isBlossom &&
        PARTICLES.slice(0, 12).map((p, i) => (
          <svg
            key={`petal-${i}`}
            viewBox="0 0 16 12"
            className="weather-petal-particle absolute -top-5"
            style={
              {
                left: `${p.left}%`,
                width: `${p.size + 6}px`,
                height: `${p.size + 3}px`,
                opacity: isDark ? 0.44 : 0.48,
                animationDuration: `${p.dur + 2}s`,
                animationDelay: `${p.delay}s`,
                '--sway': `${p.sway * 1.5}px`,
              } as React.CSSProperties
            }
          >
            <path
              d="M2,6 C4,1 11,1 14,5 C11,10 5,11 2,6 Z"
              fill={i % 2 === 0 ? (isDark ? '#F7A8C4' : '#E07AA0') : isDark ? '#FCD0DF' : '#EB9AB8'}
            />
          </svg>
        ))}

      {/* MAY BLOOM / JUNE FIREFLIES */}
      {isFireflies &&
        FIREFLIES.map((f, i) => (
          <span
            key={`ff-${i}`}
            className="weather-firefly absolute rounded-full"
            style={{
              left: `${f.left}%`,
              top: `${f.top}%`,
              width: `${f.size + (effect === 'fireflies' ? 5 : 4)}px`,
              height: `${f.size + (effect === 'fireflies' ? 5 : 4)}px`,
              background:
                effect === 'fireflies'
                  ? isDark
                    ? 'radial-gradient(circle, rgba(255,232,126,0.92), rgba(91,217,208,0.18) 55%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(226,174,52,0.45), transparent 72%)'
                  : isDark
                    ? 'radial-gradient(circle, rgba(132,240,178,0.82), rgba(244,204,108,0.16) 55%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(72,186,122,0.38), transparent 72%)',
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
        ))}

      {/* JULY SUMMER WARM SUNBEAMS & GOLDEN DUST */}
      {isSummer && (
        <>
          <div
            className="weather-sun-halo absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full blur-3xl"
            style={{
              background: isDark
                ? 'radial-gradient(circle, rgba(255,168,86,0.22), rgba(242,110,82,0.08) 55%, transparent 75%)'
                : 'radial-gradient(circle, rgba(250,176,78,0.28), rgba(240,126,78,0.08) 55%, transparent 75%)',
            }}
          />
          {FIREFLIES.slice(0, 8).map((f, i) => (
            <span
              key={`sun-${i}`}
              className="weather-firefly absolute rounded-full"
              style={{
                left: `${f.left}%`,
                top: `${f.top}%`,
                width: `${f.size + 3}px`,
                height: `${f.size + 3}px`,
                background: isDark
                  ? 'radial-gradient(circle, rgba(255,204,118,0.75), transparent 70%)'
                  : 'radial-gradient(circle, rgba(232,146,56,0.36), transparent 70%)',
                animationDuration: `${f.dur + 2}s`,
                animationDelay: `${f.delay}s`,
              }}
            />
          ))}
        </>
      )}

      {/* AUGUST PERSEIDS METEOR STREAKS */}
      {isPerseids && (
        <>
          {[0, 1, 2].map((idx) => (
            <span
              key={`meteor-${idx}`}
              className="weather-meteor absolute h-[1.5px] w-24 rounded-full"
              style={{
                left: `${18 + idx * 28}%`,
                top: `${8 + idx * 14}%`,
                background: isDark
                  ? 'linear-gradient(90deg, transparent, rgba(255,232,150,0.85), #FFFFFF)'
                  : 'linear-gradient(90deg, transparent, rgba(206,154,48,0.55), rgba(245,198,86,0.8))',
                animationDelay: `${idx * 4.5 + 1}s`,
              }}
            />
          ))}
          {FIREFLIES.slice(0, 7).map((f, i) => (
            <span
              key={`aug-star-${i}`}
              className="weather-firefly absolute rounded-full"
              style={{
                left: `${f.left}%`,
                top: `${f.top * 0.65}%`,
                width: '3.5px',
                height: '3.5px',
                background: isDark ? 'rgba(255,244,200,0.72)' : 'rgba(184,132,30,0.35)',
                animationDuration: `${f.dur}s`,
                animationDelay: `${f.delay}s`,
              }}
            />
          ))}
        </>
      )}

      {/* SEPTEMBER GOLDEN LEAVES / OCTOBER COPPER MAPLE LEAVES */}
      {isLeaves &&
        PARTICLES.slice(0, 11).map((p, i) => (
          <svg
            key={`leaf-${i}`}
            viewBox="0 0 18 14"
            className="weather-petal-particle absolute -top-5"
            style={
              {
                left: `${p.left}%`,
                width: `${p.size + 8}px`,
                height: `${p.size + 5}px`,
                opacity: isDark ? 0.42 : 0.45,
                animationDuration: `${p.dur + 3}s`,
                animationDelay: `${p.delay}s`,
                '--sway': `${p.sway * 1.6}px`,
              } as React.CSSProperties
            }
          >
            <path
              d="M2,7 C5,2 12,1 16,6 C13,11 6,12 2,7 Z"
              fill={
                effect === 'autumn_maple'
                  ? i % 2 === 0
                    ? '#E87E56'
                    : '#C9544D'
                  : i % 2 === 0
                    ? '#EAB052'
                    : '#D98943'
              }
            />
          </svg>
        ))}
    </div>
  );
};
