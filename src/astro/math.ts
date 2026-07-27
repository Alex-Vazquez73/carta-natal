/**
 * Utilidades angulares.
 *
 * Todo el módulo astronómico trabaja en **grados**, no en radianes, porque así
 * está escrita la literatura de la que sale el cálculo (los elementos orbitales
 * de Paul Schlyter). Convertir a radianes solo en la frontera con `Math.*`
 * evita una clase entera de bugs de unidades.
 */

/** Grados → radianes. */
export const rad = (degrees: number): number => (degrees * Math.PI) / 180;

/** Radianes → grados. */
export const deg = (radians: number): number => (radians * 180) / Math.PI;

/** Normaliza un ángulo al rango [0, 360). Funciona con negativos. */
export const norm = (angle: number): number => ((angle % 360) + 360) % 360;

/** `Math.atan2` devolviendo grados ya normalizados a [0, 360). */
export const atan2d = (y: number, x: number): number => norm(deg(Math.atan2(y, x)));

/** Acota un valor a un rango. Se usa para proteger `asin` de errores de redondeo. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/** Seno de un ángulo en grados. */
export const sinDeg = (degrees: number): number => Math.sin(rad(degrees));

/** Coseno de un ángulo en grados. */
export const cosDeg = (degrees: number): number => Math.cos(rad(degrees));

/**
 * Separación angular mínima entre dos longitudes eclípticas, en [0, 180].
 * Es la base del cálculo de aspectos: da igual quién va delante de quién.
 */
export const angularSeparation = (lonA: number, lonB: number): number => {
  const diff = Math.abs(norm(lonA) - norm(lonB));
  return diff > 180 ? 360 - diff : diff;
};
