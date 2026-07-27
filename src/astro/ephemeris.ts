/**
 * Efemérides de producción.
 *
 * Los 10 planetas clásicos salen de `astronomy-engine` (VSOP87 para planetas,
 * ELP2000 para la Luna): precisión de arcosegundos. Los nodos lunares, Lilith
 * y Quirón siguen viniendo de nuestras fórmulas de elementos medios, porque
 * ningún motor libre los cubre — ver `longitudes.ts`.
 *
 * ## Por qué se añadió la dependencia
 *
 * El modelo de elementos medios de Schlyter, medido contra este mismo motor
 * sobre 600 fechas de 1930 a 2030, daba:
 *
 * | astro    | error medio | error máx |
 * |----------|-------------|-----------|
 * | Luna     | 1.4′        | 5.8′      |
 * | Saturno  | 14.0′       | 35.1′     |
 * | Plutón   | 67.3′       | 2.04°     |
 *
 * La Luna estaba perfectamente bien. Saturno podía cambiar de signo en el
 * ~1% de las cartas, y el error de Plutón —2°— era suficiente para **crear o
 * destruir aspectos** en el borde del orbe, que van de 5° a 8°. Coste de
 * arreglarlo: 22 KB gzip tras tree-shaking. Se aceptó.
 *
 * `accuracy.test.ts` conserva la comparación, ahora como regresión.
 */

import {
  Body,
  EclipticGeoMoon,
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECT,
  SiderealTime,
  SphereFromVector,
} from 'astronomy-engine';

import { computeExtraPoints } from './longitudes';
import { norm } from './math';
import type { BodyKey, PlanetKey } from './types';

/** Nombres de `astronomy-engine` para nuestros planetas. */
const ENGINE_BODIES: Record<Exclude<PlanetKey, 'moon'>, Body> = {
  sun: Body.Sun,
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

export interface Positions {
  /** Longitud eclíptica geocéntrica aparente de cada astro, en [0, 360). */
  readonly lon: Readonly<Record<BodyKey, number>>;
  /** Oblicuidad de la eclíptica en la fecha, en grados. */
  readonly obliquity: number;
  /** Tiempo sidéreo aparente en Greenwich, en grados. */
  readonly gast: number;
}

/**
 * Posiciones de todos los astros de la carta en un instante dado.
 *
 * Devuelve longitudes **aparentes** (con aberración) referidas a la
 * **eclíptica de la fecha**, que es lo que usa la astrología tropical.
 * Referirlas a la eclíptica J2000 introduciría un error de precesión de
 * hasta medio grado en las fechas extremas.
 *
 * @param date  Instante UTC del evento.
 * @param dayNo Día astronómico correspondiente, para los puntos medios.
 */
export function computePositions(date: Date, dayNo: number): Positions {
  const time = MakeTime(date);
  const rotation = Rotation_EQJ_ECT(time);

  const lon = {} as Record<BodyKey, number>;

  for (const [key, body] of Object.entries(ENGINE_BODIES) as [PlanetKey, Body][]) {
    // `true` activa la corrección por aberración: la posición donde *se ve*
    // el astro, no donde está. Es la convención en astrología y en efemérides.
    const geocentric = GeoVector(body, time, true);
    const ecliptic = RotateVector(rotation, geocentric);
    lon[key] = norm(SphereFromVector(ecliptic).lon);
  }

  // La Luna tiene función propia, ya en eclíptica de la fecha.
  lon.moon = norm(EclipticGeoMoon(time).lon);

  // Nodos, Lilith y Quirón: elementos medios, sin equivalente en el motor.
  const extras = computeExtraPoints(dayNo);
  lon.northNode = extras.northNode;
  lon.southNode = extras.southNode;
  lon.lilith = extras.lilith;
  lon.chiron = extras.chiron;

  return {
    lon,
    // Polinomio lineal de la oblicuidad media. Preciso a ~1″ en el rango
    // 1900–2100, muy por debajo de cualquier efecto astrológico visible.
    obliquity: 23.4393 - 3.563e-7 * dayNo,
    // SiderealTime devuelve horas sidéreas; 15° por hora.
    gast: norm(SiderealTime(time) * 15),
  };
}
