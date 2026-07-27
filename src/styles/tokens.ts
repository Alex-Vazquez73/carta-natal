/**
 * Design tokens — "Aurora Mística"
 *
 * Fuente de verdad para color, tipografía, espaciado y movimiento.
 * Extraído del prototipo `La energía del Universo.dc.html` y de la sección
 * "Design Tokens" del README de handoff.
 *
 * Regla: ningún componente escribe un hex a mano. Si un color no está aquí,
 * es que falta aquí.
 */

// ─────────────────────────────────────────────────────────────
// Color
// ─────────────────────────────────────────────────────────────

/** Violetas del fondo, de más claro (arriba) a más oscuro (abajo). */
export const bg = {
  top: '#2a1f57',
  mid: '#171132',
  deep: '#0c0a1e',
  /** Gradiente radial de página completa. */
  page: 'radial-gradient(125% 90% at 50% -8%, #2a1f57 0%, #171132 44%, #0c0a1e 100%)',
} as const;

/** Blobs de aurora del fondo animado. */
export const aurora = {
  turquoise: '#4fe6c4',
  magenta: '#d96bcf',
  violet: '#7b6bd9',
} as const;

/** Dorados y cremas — la paleta de acento de toda la UI. */
export const gold = {
  base: '#d4af37',
  dark: '#b88a2e',
  cream: '#f4e9c8',
  creamLight: '#fbf3d6',
  text: '#f4efe0',
} as const;

/** Trazos de la geometría sagrada del fondo. */
export const sacred = {
  turquoise: '#84ead2',
  magenta: '#eaa6e0',
} as const;

/**
 * Dorado translúcido para bordes. El prototipo usa alfas entre 0.18 y 0.55
 * según jerarquía: 0.18 sutil, 0.28 tarjeta, 0.42 activo, 0.55 hover.
 */
export const goldAlpha = (a: number) => `rgba(212, 175, 55, ${a})`;

/** Texto crema translúcido. 0.9 cuerpo, 0.55 secundario, 0.4 terciario. */
export const creamAlpha = (a: number) => `rgba(244, 239, 224, ${a})`;

/** Superficie translúcida de tarjetas e inputs. */
export const surfaceAlpha = (a: number) => `rgba(255, 255, 255, ${a})`;

/** Gradiente del título hero, animado con `shimmer`. */
export const heroGradient =
  'linear-gradient(100deg, #fbf3d6, #f2d98a 40%, #eaa6e0 70%, #84ead2 100%)';

/**
 * Gradiente del CTA principal y de las pestañas activas: crema → dorado.
 *
 * Nota: el README de handoff lo describe como «dorado → magenta». El fuente
 * `.dc.html` dice otra cosa, y el fuente manda.
 */
export const ctaGradient = 'linear-gradient(100deg, #f4e9c8, #d4af37)';

/** Fondo del CTA cuando está deshabilitado. */
export const ctaDisabled = 'rgba(212, 175, 55, 0.4)';

/** Texto oscuro sobre superficies doradas. */
export const onGold = '#1a1338';

/**
 * Inputs y superficies hundidas. El README decía `rgba(255,255,255,0.06)`;
 * el fuente usa un violeta casi negro, que es lo que da el contraste real
 * contra el fondo de aurora.
 */
export const inputSurface = 'rgba(10, 7, 22, 0.6)';

/** Fondo del desplegable de autocompletado. Opaco, para que se lea. */
export const popoverSurface = '#140e29';

/** Tooltip de los SVG interactivos (rueda y cuadrantes). */
export const tooltip = {
  bg: 'rgba(12, 8, 30, 0.97)',
  border: 'rgba(212, 175, 55, 0.6)',
  title: '#f4e9c8',
  subtitle: 'rgba(212, 175, 55, 0.9)',
} as const;

/** Colores de los 4 cuadrantes del diagrama, en orden I–IV. */
export const quadrantColors = ['#e0925f', '#c2a86a', '#7fa8c9', '#c9b6e0'] as const;

/**
 * Color por elemento zodiacal. El objeto completo (nombre, glifo, descripción)
 * vive en `src/astro/constants.ts`; aquí solo lo cromático, para que un
 * componente puramente visual no tenga que importar el módulo astronómico.
 */
export const elementColors = {
  fuego: { solid: '#e0925f', gradient: 'linear-gradient(90deg, #b8693a, #e0925f)' },
  tierra: { solid: '#c2a86a', gradient: 'linear-gradient(90deg, #9c8348, #c2a86a)' },
  aire: { solid: '#c9b6e0', gradient: 'linear-gradient(90deg, #9c84c0, #c9b6e0)' },
  agua: { solid: '#7fa8c9', gradient: 'linear-gradient(90deg, #4f7da0, #7fa8c9)' },
} as const;

/** Disco de fase lunar: claro iluminado, oscuro en sombra. */
export const moonDisc = { lit: '#f4e9c8', shadow: '#2a2440' } as const;

/**
 * Color por tipo de aspecto.
 *
 * No es decorativo: agrupa por naturaleza. Azul los que fluyen (trígono,
 * sextil), naranja los que tensan (cuadratura, oposición), dorado la
 * conjunción, que no es ni una cosa ni otra — depende de qué planetas une.
 */
export const aspectColors = {
  conjuncion: '#d4af37',
  oposicion: '#e0925f',
  trigono: '#7fa8c9',
  cuadratura: '#e0925f',
  sextil: '#7fa8c9',
} as const;

/** Azul de los puntos calculados (nodos, Quirón, Lilith), frente al dorado de los planetas. */
export const extraAccent = {
  solid: '#a9c6e6',
  surface: 'rgba(150, 180, 220, 0.1)',
  border: 'rgba(150, 180, 220, 0.32)',
} as const;

// ─────────────────────────────────────────────────────────────
// Tipografía
// ─────────────────────────────────────────────────────────────

export const font = {
  /** Títulos, cifras y citas. */
  serif: "'Cormorant Garamond', Georgia, serif",
  /** UI, labels y cuerpo. */
  sans: "'Jost', system-ui, -apple-system, sans-serif",
} as const;

/** Tracking. El prototipo lo usa como jerarquía, no como decoración. */
export const tracking = {
  /** Labels de formulario en mayúsculas. */
  label: '0.18em',
  /** Eyebrows de sección. */
  eyebrow: '0.28em',
  /** Eyebrow del hero, el más abierto de todos. */
  hero: '0.42em',
  /** Texto de botones. */
  button: '0.14em',
} as const;

// ─────────────────────────────────────────────────────────────
// Forma y profundidad
// ─────────────────────────────────────────────────────────────

export const radius = {
  input: 11,
  button: 13,
  card: 22,
  pill: 20,
} as const;

export const shadow = {
  card: '0 20px 50px -28px rgba(0, 0, 0, 0.7)',
  cardDeep:
    '0 20px 60px -30px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
  ctaGlow: '0 10px 30px -12px rgba(212, 175, 55, 0.6)',
} as const;

export const blur = {
  card: 'blur(6px)',
  nav: 'blur(10px)',
} as const;

// ─────────────────────────────────────────────────────────────
// Movimiento
// ─────────────────────────────────────────────────────────────

/**
 * Duraciones de los keyframes definidos en `global.css`.
 * Se centralizan aquí para poder anularlas de golpe bajo
 * `prefers-reduced-motion`.
 */
export const motion = {
  shimmer: '8s linear infinite',
  auroraA: '16s ease-in-out infinite',
  auroraB: '20s ease-in-out infinite',
  auroraC: '24s ease-in-out infinite',
  twinkle: '6s ease-in-out infinite',
  drift: '240s linear infinite',
  driftReverse: '320s linear infinite',
  riseIn: '1s ease both',
} as const;

// ─────────────────────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────────────────────

export const layout = {
  /** Ancho máximo del contenido de una pantalla de datos. */
  contentMax: 720,
  /** Ancho máximo del bloque hero en bienvenida. */
  heroMax: 600,
  /** Breakpoint móvil. Único del proyecto: el resto usa clamp() y flex-wrap. */
  mobile: 640,
} as const;

/** Media query móvil, para usar con el hook `useMediaQuery`. */
export const mobileQuery = `(max-width: ${layout.mobile}px)`;
