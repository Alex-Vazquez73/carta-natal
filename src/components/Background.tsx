import type { CSSProperties } from 'react';
import { aurora, motion, sacred } from '../styles/tokens';

/**
 * Capas decorativas de fondo, fijas y no interactivas:
 * estrellas parpadeantes, tres blobs de aurora y dos figuras de
 * geometría sagrada rotando lentamente.
 *
 * Todo es `position: fixed`, `pointer-events: none` y `aria-hidden`:
 * es atmósfera, no contenido. Un lector de pantalla no debe verlo.
 */

const layerBase: CSSProperties = {
  position: 'fixed',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 0,
};

/** Estrellas: 12 radial-gradients puntuales en un solo elemento. */
const starField = [
  ['1.5px', '12%', '18%', 0.9],
  ['1px', '26%', '64%', 0.7],
  ['1.5px', '41%', '31%', 0.85],
  ['1px', '58%', '12%', 0.6],
  ['1.5px', '67%', '78%', 0.8],
  ['1px', '79%', '44%', 0.7],
  ['1.5px', '88%', '22%', 0.85],
  ['1px', '92%', '71%', 0.55],
  ['1px', '6%', '88%', 0.6],
  ['1.5px', '34%', '92%', 0.7],
  ['1px', '51%', '52%', 0.5],
  ['1px', '73%', '6%', 0.6],
] as const;

const starsBackgroundImage = starField
  .map(
    ([size, x, y, alpha]) =>
      `radial-gradient(${size} ${size} at ${x} ${y}, rgba(255,255,255,${alpha}), transparent)`,
  )
  .join(', ');

/** Los tres blobs de aurora: color, tamaño, posición y animación. */
const blobs: ReadonlyArray<{ style: CSSProperties }> = [
  {
    style: {
      width: '46vw',
      height: '46vw',
      top: '-12vw',
      left: '-14vw',
      background: `radial-gradient(circle, ${aurora.turquoise}, transparent 65%)`,
      filter: 'blur(80px)',
      opacity: 0.4,
      animation: `auroraA ${motion.auroraA}`,
    },
  },
  {
    style: {
      width: '48vw',
      height: '48vw',
      top: '20vh',
      right: '-16vw',
      background: `radial-gradient(circle, ${aurora.magenta}, transparent 65%)`,
      filter: 'blur(86px)',
      opacity: 0.36,
      animation: `auroraB ${motion.auroraB}`,
    },
  },
  {
    style: {
      width: '40vw',
      height: '40vw',
      bottom: '-14vw',
      left: '10vw',
      background: `radial-gradient(circle, ${aurora.violet}, transparent 66%)`,
      filter: 'blur(82px)',
      opacity: 0.38,
      animation: `auroraA ${motion.auroraC}`,
    },
  },
];

/** Semilla de la Vida: 7 círculos en retícula hexagonal, más uno envolvente. */
const seedOfLife = [
  [100, 100],
  [100, 74],
  [100, 126],
  [77.5, 87],
  [122.5, 87],
  [77.5, 113],
  [122.5, 113],
] as const;

export function Background() {
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          ...layerBase,
          backgroundImage: starsBackgroundImage,
          animation: `twinkle ${motion.twinkle}`,
        }}
      />

      <div aria-hidden="true" style={{ ...layerBase, overflow: 'hidden' }}>
        {blobs.map((blob, i) => (
          <div
            key={i}
            style={{ position: 'absolute', borderRadius: '50%', ...blob.style }}
          />
        ))}
      </div>

      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        style={{
          position: 'fixed',
          top: -60,
          right: -60,
          width: 360,
          height: 360,
          opacity: 0.1,
          pointerEvents: 'none',
          zIndex: 0,
          animation: `drift ${motion.drift}`,
          transformOrigin: 'center',
        }}
      >
        <g fill="none" stroke={sacred.turquoise} strokeWidth={0.6}>
          {seedOfLife.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={26} />
          ))}
          <circle cx={100} cy={100} r={78} />
        </g>
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        style={{
          position: 'fixed',
          bottom: -50,
          left: -50,
          width: 320,
          height: 320,
          opacity: 0.08,
          pointerEvents: 'none',
          zIndex: 0,
          animation: `driftRev ${motion.driftReverse}`,
          transformOrigin: 'center',
        }}
      >
        {/* Espiral áurea aproximada por arcos de cuartos de círculo con radios de Fibonacci. */}
        <path
          d="M50 50 m0 0 a1 1 0 0 1 1 -1 a2 2 0 0 1 2 2 a4 4 0 0 1 -4 4 a8 8 0 0 1 -8 -8 a16 16 0 0 1 16 -16 a32 32 0 0 1 32 32 a48 48 0 0 1 -48 48"
          fill="none"
          stroke={sacred.magenta}
          strokeWidth={0.5}
        />
      </svg>
    </>
  );
}
