/**
 * Sistemas de casas.
 *
 * Placidus por defecto — el estándar en software profesional — con caída
 * automática a Whole Sign en latitudes circumpolares, donde Placidus es
 * matemáticamente indefinido.
 */

import { atan2d, clamp, cosDeg, deg, norm, rad, sinDeg } from './math';
import { CIRCUMPOLAR_LATITUDE, type HouseNumber, type HouseSystem } from './types';

/**
 * Ascendente: el grado de la eclíptica que asoma por el horizonte oriental.
 *
 * @param lst       Tiempo sidéreo local, en grados.
 * @param latitude  Latitud geográfica, en grados.
 * @param obliquity Oblicuidad de la eclíptica, en grados.
 */
export function ascendant(lst: number, latitude: number, obliquity: number): number {
  const ramc = rad(lst);
  const e = rad(obliquity);
  const lat = rad(latitude);
  return atan2d(
    Math.cos(ramc),
    -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat) * Math.sin(e)),
  );
}

/**
 * Medio Cielo: la intersección de la eclíptica con el meridiano superior.
 * No depende de la latitud.
 */
export function midheaven(lst: number, obliquity: number): number {
  const ramc = rad(lst);
  return atan2d(Math.sin(ramc), Math.cos(ramc) * Math.cos(rad(obliquity)));
}

/**
 * Resuelve una cúspide intermedia de Placidus por iteración de punto fijo.
 *
 * Placidus divide el arco **temporal** que cada grado de la eclíptica tarda en
 * ir del horizonte al meridiano, no el arco espacial. Eso no tiene solución
 * cerrada: hay que iterar hasta que la longitud propuesta y la que sale de su
 * propia ascensión oblicua coincidan.
 *
 * @param latitude  Latitud geográfica, en grados.
 * @param obliquity Oblicuidad de la eclíptica, en grados.
 * @param targetRa  Ascensión recta buscada en función de la diferencia
 *                  ascensional del punto actual.
 * @param guess     Longitud inicial. Una estimación razonable acelera mucho.
 */
export function placidusCusp(
  latitude: number,
  obliquity: number,
  targetRa: (ascensionalDifference: number) => number,
  guess: number,
): number {
  const phi = rad(latitude);
  const e = rad(obliquity);
  let lon = norm(guess);

  for (let i = 0; i < 30; i++) {
    const declination = Math.asin(Math.sin(e) * sinDeg(lon));
    // Clamp: en latitudes altas el producto de tangentes se sale de [-1, 1]
    // y `asin` devolvería NaN. Acotar equivale a tratar el punto como
    // circumpolar, que es la aproximación estándar.
    const arg = clamp(Math.tan(declination) * Math.tan(phi), -1, 1);
    const ascensionalDifference = deg(Math.asin(arg));

    const ra = rad(norm(targetRa(ascensionalDifference)));
    const next = atan2d(Math.sin(ra), Math.cos(ra) * Math.cos(e));

    // Convergencia medida como diferencia angular mínima, para no fallar
    // cuando la solución cruza el 0°/360°.
    const converged = Math.abs(norm(next - lon + 180) - 180) < 1e-7;
    lon = next;
    if (converged) break;
  }

  return lon;
}

/**
 * Las 12 cúspides Placidus, índice 0 = Casa I.
 *
 * Solo se resuelven cuatro por iteración (11, 12, 2, 3). Las demás salen de
 * dos simetrías exactas de todo sistema de cuadrantes: la Casa I es el
 * Ascendente, la X es el Medio Cielo, y cúspide(n) y cúspide(n+6) están
 * siempre a 180°.
 *
 * Consecuencia: **las casas no miden 30° cada una** ni empiezan en el borde
 * de un signo. La rueda y el diagrama de cuadrantes deben reflejarlo.
 */
export function placidusCusps(
  lst: number,
  latitude: number,
  obliquity: number,
  mc: number,
  asc: number,
): number[] {
  const ic = norm(mc + 180);

  const c11 = placidusCusp(latitude, obliquity, (ad) => lst + (1 / 3) * (90 + ad), norm(mc + 30));
  const c12 = placidusCusp(latitude, obliquity, (ad) => lst + (2 / 3) * (90 + ad), norm(mc + 60));
  const c2 = placidusCusp(latitude, obliquity, (ad) => lst + 180 - (2 / 3) * (90 - ad), norm(asc + 60));
  const c3 = placidusCusp(latitude, obliquity, (ad) => lst + 180 - (1 / 3) * (90 - ad), norm(asc + 30));

  return [
    asc, c2, c3,
    ic, norm(c11 + 180), norm(c12 + 180),
    norm(asc + 180), norm(c2 + 180), norm(c3 + 180),
    mc, c11, c12,
  ];
}

/**
 * Cúspides Whole Sign: cada casa ocupa un signo entero, la Casa I empieza en
 * el grado 0 del signo del Ascendente.
 *
 * Se usa como respaldo en latitudes circumpolares y en la pantalla de clima,
 * donde el propio diseño lo presenta como guía simbólica.
 */
export function wholeSignCusps(asc: number): number[] {
  const start = Math.floor(asc / 30) * 30;
  return Array.from({ length: 12 }, (_, i) => norm(start + i * 30));
}

/** `true` si Placidus deja de ser fiable a esta latitud. */
export function isCircumpolar(latitude: number): boolean {
  return Math.abs(latitude) >= CIRCUMPOLAR_LATITUDE;
}

/**
 * Cúspides con selección automática de sistema.
 *
 * Devuelve también cuál se usó, para que la UI pueda avisar al usuario en
 * lugar de mostrar en silencio unas casas que no son las que espera.
 */
export function computeCusps(
  lst: number,
  latitude: number,
  obliquity: number,
  mc: number,
  asc: number,
): { cusps: number[]; system: HouseSystem } {
  if (isCircumpolar(latitude)) {
    return { cusps: wholeSignCusps(asc), system: 'whole-sign' };
  }
  return { cusps: placidusCusps(lst, latitude, obliquity, mc, asc), system: 'placidus' };
}

/**
 * Casa que contiene una longitud eclíptica dada.
 *
 * Recorre las cúspides comparando arcos normalizados, así que funciona igual
 * con casas desiguales y cruzando el 0° de Aries.
 */
export function houseOfLon(cusps: readonly number[], lon: number): HouseNumber {
  for (let i = 0; i < 12; i++) {
    const current = cusps[i];
    const next = cusps[(i + 1) % 12];
    if (current === undefined || next === undefined) continue;

    const span = norm(next - current);
    if (span === 0 || norm(lon - current) < span) {
      return (i + 1) as HouseNumber;
    }
  }
  return 12;
}

/**
 * Casa por signo completo, contando desde el signo del Ascendente.
 *
 * La pantalla de clima la usa a propósito: los tránsitos diarios se presentan
 * como guía simbólica y no justifican recalcular Placidus para cada día.
 */
export function houseOfSign(signIndex: number, ascSignIndex: number): HouseNumber {
  return ((((signIndex - ascSignIndex) % 12) + 12) % 12 + 1) as HouseNumber;
}

/** Tamaño real de cada casa en grados. Útil para dibujar la rueda. */
export function houseSpans(cusps: readonly number[]): number[] {
  return cusps.map((cusp, i) => {
    const next = cusps[(i + 1) % 12];
    return next === undefined ? 30 : norm(next - cusp);
  });
}

// Reexporte para quien solo necesite estas dos utilidades trigonométricas.
export { cosDeg, sinDeg };
