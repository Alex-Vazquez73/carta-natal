/**
 * Precisión del modelo astronómico.
 *
 * Dos cosas se verifican aquí:
 *
 * 1. Que el camino de producción (`ephemeris.ts`) coincide con la referencia
 *    dentro de un arcosegundo. Es un test de cableado: detecta que alguien
 *    haya mezclado eclíptica J2000 con eclíptica de la fecha, o perdido la
 *    corrección por aberración.
 *
 * 2. Cuánto error tenía el modelo anterior de elementos medios. No es
 *    nostalgia: documenta por qué se aceptaron 22 KB de dependencia, y hace
 *    fallar el test si alguien "simplifica" volviendo atrás.
 */

import { describe, expect, it } from 'vitest';
import * as A from 'astronomy-engine';

import { computePositions } from './ephemeris';
import { computeLongitudes } from './longitudes';
import { dayNumber } from './time';
import { angularSeparation } from './math';
import type { PlanetKey } from './types';

/** Longitud eclíptica geocéntrica aparente, eclíptica de la fecha. */
function reference(body: string, date: Date): number {
  const time = A.MakeTime(date);
  if (body === 'Moon') return A.EclipticGeoMoon(time).lon;

  const geo = A.GeoVector(A.Body[body as keyof typeof A.Body], time, true);
  const ecliptic = A.RotateVector(A.Rotation_EQJ_ECT(time), geo);
  return ((A.SphereFromVector(ecliptic).lon % 360) + 360) % 360;
}

const BODY_NAMES: Record<PlanetKey, string> = {
  sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars',
  jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto',
};

/** 600 fechas repartidas entre 1930 y 2030, con horas variadas. */
function sampleDates(): Date[] {
  return Array.from({ length: 600 }, (_, i) => {
    const year = 1930 + Math.floor((i / 600) * 100);
    return new Date(Date.UTC(year, i % 12, (i % 28) + 1, (i * 7) % 24, 0, 0));
  });
}

const dates = sampleDates();

describe('camino de producción', () => {
  it('reproduce la referencia dentro de un arcosegundo', () => {
    let worst = 0;
    let worstBody = '';

    for (const date of dates) {
      const { lon } = computePositions(date, dayNumber(date));
      for (const [key, name] of Object.entries(BODY_NAMES) as [PlanetKey, string][]) {
        const error = angularSeparation(lon[key], reference(name, date)) * 3600;
        if (error > worst) {
          worst = error;
          worstBody = key;
        }
      }
    }

    expect(worst, `peor caso: ${worstBody} con ${worst.toFixed(3)}″`).toBeLessThan(1);
  });

  it('el Nodo Sur sigue exactamente opuesto al Norte', () => {
    for (const date of dates.slice(0, 50)) {
      const { lon } = computePositions(date, dayNumber(date));
      expect(angularSeparation(lon.northNode, lon.southNode)).toBeCloseTo(180, 6);
    }
  });

  it('el nodo lunar retrograda ~19.3 años por vuelta', () => {
    // Propiedad conocida del nodo medio: retrocede 360° en 6798 días.
    // Verifica que la fórmula lineal no se ha tocado.
    const a = computePositions(new Date(Date.UTC(2000, 0, 1)), dayNumber(new Date(Date.UTC(2000, 0, 1))));
    const b = computePositions(new Date(Date.UTC(2001, 0, 1)), dayNumber(new Date(Date.UTC(2001, 0, 1))));
    const retrograde = ((a.lon.northNode - b.lon.northNode) % 360 + 360) % 360;
    expect(retrograde).toBeGreaterThan(18);
    expect(retrograde).toBeLessThan(21);
  });

  it('devuelve tiempo sidéreo y oblicuidad plausibles', () => {
    const date = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
    const { gast, obliquity } = computePositions(date, dayNumber(date));
    expect(gast).toBeGreaterThanOrEqual(0);
    expect(gast).toBeLessThan(360);
    // La oblicuidad ronda 23.44° y decrece muy lentamente.
    expect(obliquity).toBeGreaterThan(23.4);
    expect(obliquity).toBeLessThan(23.5);
  });
});

/**
 * Error del modelo de elementos medios que se usaba antes.
 *
 * Estos umbrales son el error real medido, con un 25% de margen. Documentan
 * la decisión de cambiar de motor: la Luna estaba bien (5.8′), pero Saturno
 * (35′) y sobre todo Plutón (2°) no. Con orbes de aspecto de 5° a 8°, un
 * error de 2° crea y destruye aspectos.
 */
describe('modelo antiguo de elementos medios (regresión histórica)', () => {
  const MAX_ARCMIN: Record<PlanetKey, number> = {
    sun: 2, moon: 8, mercury: 2, venus: 2, mars: 5,
    jupiter: 25, saturn: 45, uranus: 7, neptune: 2, pluto: 160,
  };

  for (const [key, name] of Object.entries(BODY_NAMES) as [PlanetKey, string][]) {
    it(`${key} se mantiene dentro de ${MAX_ARCMIN[key]}′`, () => {
      let worst = 0;
      let worstDate = '';

      for (const date of dates) {
        const { lon } = computeLongitudes(dayNumber(date));
        const error = angularSeparation(lon[key], reference(name, date)) * 60;
        if (error > worst) {
          worst = error;
          worstDate = date.toISOString().slice(0, 10);
        }
      }

      expect(worst, `${key}: ${worst.toFixed(1)}′ el ${worstDate}`).toBeLessThan(MAX_ARCMIN[key]);
    });
  }

  it('conserva los 12 términos de perturbación lunar', () => {
    // Sin ellos el error medio de la Luna sería de ~40′ en vez de ~1.4′.
    // Este test detecta que alguien los borre "porque no se entienden".
    let total = 0;
    for (const date of dates) {
      total += angularSeparation(computeLongitudes(dayNumber(date)).lon.moon, reference('Moon', date)) * 60;
    }
    const mean = total / dates.length;
    expect(mean, `error medio de la Luna: ${mean.toFixed(2)}′`).toBeLessThan(3);
  });
});
