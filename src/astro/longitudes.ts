/**
 * Modelo de elementos orbitales medios (Paul Schlyter, "How to compute
 * planetary positions").
 *
 * ## Qué se usa de aquí en producción
 *
 * Solo `computeExtraPoints`: nodos lunares, Lilith y Quirón. Los 10 planetas
 * clásicos los calcula `ephemeris.ts` con `astronomy-engine`, que es
 * órdenes de magnitud más preciso — ver la tabla de errores allí.
 *
 * `computeLongitudes` se conserva porque:
 *
 * 1. Los nodos y Lilith **son** elementos medios por definición astrológica.
 *    No hay una versión "más precisa": el nodo medio es exactamente esta
 *    fórmula lineal. Usarla no es una aproximación, es la definición.
 * 2. Quirón no está en ningún motor libre sin tablas de efemérides. Aquí su
 *    error es del orden del grado, y la UI lo advierte.
 * 3. `accuracy.test.ts` la usa como regresión: documenta cuánto ganamos al
 *    cambiar de motor, y detecta si alguien intenta volver atrás.
 *
 * Sin dependencias, sin efemérides tabuladas, sin red.
 */

import { atan2d, cosDeg, deg, norm, rad, sinDeg } from './math';
import type { BodyKey } from './types';

/** Elementos orbitales keplerianos de un cuerpo, en grados y UA. */
interface OrbitalElements {
  /** Longitud del nodo ascendente. */
  N: number;
  /** Inclinación. */
  i: number;
  /** Argumento del perihelio. */
  w: number;
  /** Semieje mayor, en UA. */
  a: number;
  /** Excentricidad, adimensional. */
  e: number;
  /** Anomalía media. */
  M: number;
}

/**
 * Resuelve la ecuación de Kepler `M = E − e·sin(E)` por Newton-Raphson.
 *
 * La estimación inicial incluye el término de segundo orden, así que converge
 * en 3–4 iteraciones incluso para la excentricidad de Plutón. El tope de 8 es
 * un seguro, no el caso normal.
 *
 * @param M Anomalía media en grados.
 * @param e Excentricidad.
 * @returns Anomalía excéntrica en grados.
 */
export function eccentricAnomaly(M: number, e: number): number {
  const m = norm(M);
  let E = m + deg(e) * sinDeg(m) * (1 + e * cosDeg(m));

  for (let i = 0; i < 8; i++) {
    const delta = (E - deg(e) * sinDeg(E) - m) / (1 - e * cosDeg(E));
    E -= delta;
    if (Math.abs(delta) < 1e-6) break;
  }

  return E;
}

/** Coordenadas rectangulares heliocéntricas eclípticas, en UA. */
interface HeliocentricPosition {
  x: number;
  y: number;
  z: number;
  /** Distancia al Sol, en UA. */
  r: number;
}

/** Posición heliocéntrica de un cuerpo a partir de sus elementos orbitales. */
function heliocentric(el: OrbitalElements): HeliocentricPosition {
  const E = eccentricAnomaly(el.M, el.e);

  // Coordenadas en el plano orbital.
  const xv = el.a * (cosDeg(E) - el.e);
  const yv = el.a * Math.sqrt(1 - el.e * el.e) * sinDeg(E);

  const v = atan2d(yv, xv); // anomalía verdadera
  const r = Math.hypot(xv, yv);

  // Rotación al plano de la eclíptica.
  const vw = rad(v + el.w);
  const N = rad(el.N);
  const inc = rad(el.i);

  return {
    x: r * (Math.cos(N) * Math.cos(vw) - Math.sin(N) * Math.sin(vw) * Math.cos(inc)),
    y: r * (Math.sin(N) * Math.cos(vw) + Math.cos(N) * Math.sin(vw) * Math.cos(inc)),
    z: r * Math.sin(vw) * Math.sin(inc),
    r,
  };
}

/**
 * Elementos orbitales de los planetas en función del día astronómico.
 * Plutón no está aquí: su órbita no se modela bien con elementos medios y
 * usa una serie periódica propia.
 */
function planetaryElements(d: number): Record<string, OrbitalElements> {
  return {
    mercury: { N: 48.3313 + 3.24587e-5 * d, i: 7.0047 + 5.0e-8 * d, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635 + 5.59e-10 * d, M: 168.6562 + 4.0923344368 * d },
    venus: { N: 76.6799 + 2.4659e-5 * d, i: 3.3946 + 2.75e-8 * d, w: 54.891 + 1.38374e-5 * d, a: 0.72333, e: 0.006773 - 1.302e-9 * d, M: 48.0052 + 1.6021302244 * d },
    mars: { N: 49.5574 + 2.11081e-5 * d, i: 1.8497 - 1.78e-8 * d, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405 + 2.516e-9 * d, M: 18.6021 + 0.5240207766 * d },
    jupiter: { N: 100.4542 + 2.76854e-5 * d, i: 1.303 - 1.557e-7 * d, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498 + 4.469e-9 * d, M: 19.895 + 0.0830853001 * d },
    saturn: { N: 113.6634 + 2.3898e-5 * d, i: 2.4886 - 1.081e-7 * d, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546 - 9.499e-9 * d, M: 316.967 + 0.0334442282 * d },
    uranus: { N: 74.0005 + 1.3978e-5 * d, i: 0.7733 + 1.9e-8 * d, w: 96.6612 + 3.0565e-5 * d, a: 19.18171 - 1.55e-8 * d, e: 0.047318 + 7.45e-9 * d, M: 142.5905 + 0.011725806 * d },
    neptune: { N: 131.7806 + 3.0173e-5 * d, i: 1.77 - 2.55e-7 * d, w: 272.8461 - 6.027e-6 * d, a: 30.05826 + 3.313e-8 * d, e: 0.008606 + 2.15e-9 * d, M: 260.2471 + 0.005995147 * d },
  };
}

export interface Longitudes {
  /** Longitud eclíptica geocéntrica de cada astro, en grados [0, 360). */
  readonly lon: Readonly<Record<BodyKey, number>>;
  /** Longitud media del Sol. Base del tiempo sidéreo. */
  readonly sunMeanLongitude: number;
  /** Oblicuidad de la eclíptica en la fecha, en grados. */
  readonly obliquity: number;
}

/**
 * Longitudes eclípticas geocéntricas de los 10 planetas más nodos lunares,
 * Quirón y Lilith.
 *
 * @param d Día astronómico (ver `time.ts`).
 */
export function computeLongitudes(d: number): Longitudes {
  // ── Sol ────────────────────────────────────────────────────
  // El Sol se calcula aparte: geocéntricamente su órbita *es* la de la Tierra.
  const sunPerihelion = norm(282.9404 + 4.70935e-5 * d);
  const sunEcc = 0.016709 - 1.151e-9 * d;
  const sunMeanAnomaly = norm(356.047 + 0.9856002585 * d);

  const sunE = eccentricAnomaly(sunMeanAnomaly, sunEcc);
  const sunXv = cosDeg(sunE) - sunEcc;
  const sunYv = Math.sqrt(1 - sunEcc * sunEcc) * sinDeg(sunE);
  const sunTrueAnomaly = atan2d(sunYv, sunXv);
  const sunRadius = Math.hypot(sunXv, sunYv);

  const sunLon = norm(sunTrueAnomaly + sunPerihelion);
  const sunMeanLongitude = norm(sunPerihelion + sunMeanAnomaly);

  // Posición rectangular del Sol: se suma a cada planeta para pasar de
  // heliocéntrico a geocéntrico.
  const sunX = sunRadius * cosDeg(sunLon);
  const sunY = sunRadius * sinDeg(sunLon);

  const lon = { sun: sunLon } as Record<BodyKey, number>;

  // ── Planetas ───────────────────────────────────────────────
  const elements = planetaryElements(d);
  for (const [key, el] of Object.entries(elements)) {
    el.N = norm(el.N);
    el.w = norm(el.w);
    el.M = norm(el.M);
    const h = heliocentric(el);
    lon[key as BodyKey] = atan2d(h.y + sunY, h.x + sunX);
  }

  // ── Luna ───────────────────────────────────────────────────
  // Órbita geocéntrica, en radios terrestres. No necesita traslación al Sol.
  const moonNode = norm(125.1228 - 0.0529538083 * d);
  const moonInc = 5.1454;
  const moonPerigee = norm(318.0634 + 0.1643573223 * d);
  const moonSemiMajor = 60.2666;
  const moonEcc = 0.0549;
  const moonMeanAnomaly = norm(115.3654 + 13.0649929509 * d);

  const moonE = eccentricAnomaly(moonMeanAnomaly, moonEcc);
  const moonXv = moonSemiMajor * (cosDeg(moonE) - moonEcc);
  const moonYv = moonSemiMajor * Math.sqrt(1 - moonEcc * moonEcc) * sinDeg(moonE);
  const moonTrueAnomaly = atan2d(moonYv, moonXv);
  const moonRadius = Math.hypot(moonXv, moonYv);

  const moonVw = rad(moonTrueAnomaly + moonPerigee);
  const moonNodeRad = rad(moonNode);
  const moonIncRad = rad(moonInc);

  const moonX =
    moonRadius *
    (Math.cos(moonNodeRad) * Math.cos(moonVw) -
      Math.sin(moonNodeRad) * Math.sin(moonVw) * Math.cos(moonIncRad));
  const moonY =
    moonRadius *
    (Math.sin(moonNodeRad) * Math.cos(moonVw) +
      Math.cos(moonNodeRad) * Math.sin(moonVw) * Math.cos(moonIncRad));

  let moonLon = atan2d(moonY, moonX);

  /*
   * Perturbaciones lunares. Sin estos 12 términos el error llega a ~1.3°, y
   * la Luna recorre 13°/día: bastaría para reportar el signo lunar equivocado
   * en un nacimiento cerca de una cúspide. Con ellos el error baja a ~2′.
   *
   * Los tres primeros son los históricos: evección, variación y ecuación anual.
   */
  const moonMeanLongitude = norm(moonNode + moonPerigee + moonMeanAnomaly);
  const D = norm(moonMeanLongitude - sunMeanLongitude); // elongación media
  const F = norm(moonMeanLongitude - moonNode); // argumento de latitud
  const Ms = sunMeanAnomaly;
  const Mm = moonMeanAnomaly;

  moonLon +=
    -1.274 * sinDeg(Mm - 2 * D) + // evección
    0.658 * sinDeg(2 * D) + // variación
    -0.186 * sinDeg(Ms) + // ecuación anual
    -0.059 * sinDeg(2 * Mm - 2 * D) +
    -0.057 * sinDeg(Mm - 2 * D + Ms) +
    0.053 * sinDeg(Mm + 2 * D) +
    0.046 * sinDeg(2 * D - Ms) +
    0.041 * sinDeg(Mm - Ms) +
    -0.035 * sinDeg(D) + // ecuación paraláctica
    -0.031 * sinDeg(Mm + Ms) +
    -0.015 * sinDeg(2 * F - 2 * D) +
    0.011 * sinDeg(Mm - 4 * D);

  lon.moon = norm(moonLon);

  // ── Nodos lunares y Lilith ─────────────────────────────────
  // Nodo medio, no verdadero: la diferencia es de ~1.5° y el prototipo usa
  // el medio, que es también la convención más común en astrología.
  lon.northNode = norm(moonNode);
  lon.southNode = norm(moonNode + 180);
  // Lilith = Luna Negra = apogeo lunar medio, opuesto al perigeo.
  lon.lilith = norm(moonNode + moonPerigee + 180);

  // ── Quirón ─────────────────────────────────────────────────
  // Elementos keplerianos aproximados de época J2000. Es un centauro con
  // órbita muy perturbada por Saturno y Urano: la precisión aquí es del orden
  // del grado, notablemente peor que la de los planetas.
  const chiron = heliocentric({
    N: norm(209.29),
    i: 6.934,
    w: norm(339.41),
    a: 13.633,
    e: 0.3801,
    M: norm(27.9 + 0.01958 * d),
  });
  lon.chiron = atan2d(chiron.y + sunY, chiron.x + sunX);

  // ── Plutón ─────────────────────────────────────────────────
  // Serie periódica de Schlyter en lugar de elementos medios: la resonancia
  // 3:2 con Neptuno hace que un modelo kepleriano simple no sirva. Solo es
  // válida aproximadamente entre 1800 y 2100.
  const P = rad(238.95 + 0.003968789 * d);
  lon.pluto = norm(
    238.9508 +
      0.00400703 * d -
      19.799 * Math.sin(P) +
      19.848 * Math.cos(P) +
      0.897 * Math.sin(2 * P) -
      4.956 * Math.cos(2 * P) +
      0.61 * Math.sin(3 * P) +
      1.211 * Math.cos(3 * P) -
      0.341 * Math.sin(4 * P) -
      0.19 * Math.cos(4 * P) +
      0.128 * Math.sin(5 * P) -
      0.034 * Math.cos(5 * P) -
      0.038 * Math.sin(6 * P) +
      0.031 * Math.cos(6 * P),
  );

  return {
    lon,
    sunMeanLongitude,
    obliquity: 23.4393 - 3.563e-7 * d,
  };
}

/** Los cuatro puntos que ningún motor libre cubre. */
export interface ExtraPoints {
  readonly northNode: number;
  readonly southNode: number;
  readonly lilith: number;
  readonly chiron: number;
}

/**
 * Nodos lunares, Lilith y Quirón.
 *
 * Los nodos y Lilith son **elementos medios por definición**: el nodo norte
 * medio *es* esta fórmula lineal, no una aproximación de algo más exacto.
 * La astrología usa habitualmente el nodo medio, no el verdadero, que oscila
 * ±1.5° a su alrededor.
 *
 * Quirón es harina de otro costal: es un centauro con órbita fuertemente
 * perturbada por Saturno y Urano, y estos elementos keplerianos de época
 * J2000 dan un error del orden del grado. Se muestra con advertencia en la
 * interfaz.
 */
export function computeExtraPoints(d: number): ExtraPoints {
  // Posición del Sol, necesaria para pasar Quirón de heliocéntrico a geocéntrico.
  const sunPerihelion = norm(282.9404 + 4.70935e-5 * d);
  const sunEcc = 0.016709 - 1.151e-9 * d;
  const sunMeanAnomaly = norm(356.047 + 0.9856002585 * d);

  const sunE = eccentricAnomaly(sunMeanAnomaly, sunEcc);
  const sunXv = cosDeg(sunE) - sunEcc;
  const sunYv = Math.sqrt(1 - sunEcc * sunEcc) * sinDeg(sunE);
  const sunLon = norm(atan2d(sunYv, sunXv) + sunPerihelion);
  const sunRadius = Math.hypot(sunXv, sunYv);
  const sunX = sunRadius * cosDeg(sunLon);
  const sunY = sunRadius * sinDeg(sunLon);

  // Nodo ascendente y perigeo medios de la Luna.
  const moonNode = norm(125.1228 - 0.0529538083 * d);
  const moonPerigee = norm(318.0634 + 0.1643573223 * d);

  const chiron = heliocentric({
    N: norm(209.29),
    i: 6.934,
    w: norm(339.41),
    a: 13.633,
    e: 0.3801,
    M: norm(27.9 + 0.01958 * d),
  });

  return {
    northNode: norm(moonNode),
    southNode: norm(moonNode + 180),
    // Lilith = Luna Negra = apogeo lunar medio, opuesto al perigeo.
    lilith: norm(moonNode + moonPerigee + 180),
    chiron: atan2d(chiron.y + sunY, chiron.x + sunX),
  };
}
