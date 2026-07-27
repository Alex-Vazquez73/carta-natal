/**
 * Invariantes estructurales de la carta natal.
 *
 * Estos tests no verifican astronomía (eso es `accuracy.test.ts`) sino que la
 * estructura sea coherente: que las cúspides opuestas sean antípodas, que
 * todo astro caiga en una casa, que los pesos sumen lo que deben. Son los
 * bugs que un port silencioso introduce sin que nadie lo note.
 */

import { describe, expect, it } from 'vitest';

import { computeChart, makeChart, toZodiac } from './chart';
import { houseOfLon, isCircumpolar, wholeSignCusps } from './houses';
import { angularSeparation, norm } from './math';
import { computeSynastry, compatibleSigns, oppositeSign } from './synastry';
import { computeWeather } from './weather';
import { ASPECTS } from './constants';
import type { Place } from './types';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const MADRID: Place = { name: 'Madrid, ES', lat: 40.42, lon: -3.7, tz: 'Europe/Madrid' };

const REYKJAVIK: Place = {
  name: 'Reikiavik, IS',
  lat: 64.15,
  lon: -21.94,
  tz: 'Atlantic/Reykjavik',
};

/** Latitud claramente circumpolar: Longyearbyen, Svalbard. */
const SVALBARD: Place = { name: 'Longyearbyen, SJ', lat: 78.22, lon: 15.65, tz: 'Arctic/Longyearbyen' };

/**
 * Tromsø, con los datos exactos que devuelve Open-Meteo.
 *
 * Es el caso que la búsqueda libre hizo posible: la lista local no pasa de
 * los 53° de latitud, así que hasta la Fase 2b ninguna carta podía llegar a
 * la zona donde Placidus se rompe. Ahora sí, y este test lo cubre con datos
 * reales de la API, no inventados.
 */
const TROMSO: Place = { name: 'Tromsø, Troms, NO', lat: 69.66761, lon: 18.9258, tz: 'Europe/Oslo' };

const chart = makeChart('Prueba', '1990-03-14', '08:30', CDMX);

describe('toZodiac', () => {
  it('sitúa 0° en Aries', () => {
    const z = toZodiac(0);
    expect(z.signIndex).toBe(0);
    expect(z.degree).toBe(0);
  });

  it('sitúa 359.99° al final de Piscis', () => {
    const z = toZodiac(359.99);
    expect(z.signIndex).toBe(11);
    expect(z.degree).toBe(29);
  });

  it('normaliza longitudes negativas', () => {
    expect(toZodiac(-30).signIndex).toBe(11);
  });

  it('descompone grados y minutos correctamente', () => {
    // 45.5° = 15° 30′ de Tauro
    const z = toZodiac(45.5);
    expect(z.signIndex).toBe(1);
    expect(z.degree).toBe(15);
    expect(z.minute).toBe(30);
  });
});

describe('cúspides', () => {
  it('tiene exactamente 12', () => {
    expect(chart.cusps).toHaveLength(12);
  });

  it('las casas opuestas son antípodas exactas', () => {
    // Propiedad de todo sistema de cuadrantes: cúspide(n) y cúspide(n+6)
    // están siempre a 180°. Si esto falla, placidusCusps está mal.
    for (let i = 0; i < 6; i++) {
      const separation = angularSeparation(chart.cusps[i]!, chart.cusps[i + 6]!);
      expect(separation).toBeCloseTo(180, 6);
    }
  });

  it('la Casa I es el Ascendente y la X el Medio Cielo', () => {
    expect(chart.cusps[0]).toBeCloseTo(chart.ascendant.lon, 6);
    expect(chart.cusps[9]).toBeCloseTo(chart.midheaven.lon, 6);
  });

  it('avanzan en sentido antihorario sin retroceder', () => {
    let total = 0;
    for (let i = 0; i < 12; i++) {
      const span = norm(chart.cusps[(i + 1) % 12]! - chart.cusps[i]!);
      expect(span).toBeGreaterThan(0);
      total += span;
    }
    expect(total).toBeCloseTo(360, 6);
  });

  it('las casas NO miden 30° cada una bajo Placidus', () => {
    // Es la diferencia observable frente a whole-sign, y el prototipo
    // antiguo sí las hacía iguales. Si vuelven a medir 30°, algo se rompió.
    const spans = chart.cusps.map((c, i) => norm(chart.cusps[(i + 1) % 12]! - c));
    const allEqual = spans.every((s) => Math.abs(s - 30) < 0.01);
    expect(allEqual).toBe(false);
  });
});

describe('houseOfLon', () => {
  it('asigna cada cúspide a su propia casa', () => {
    for (let i = 0; i < 12; i++) {
      expect(houseOfLon(chart.cusps, chart.cusps[i]!)).toBe(i + 1);
    }
  });

  it('funciona con cúspides que cruzan el 0° de Aries', () => {
    const cusps = wholeSignCusps(350); // Casa I empieza en 330° (Piscis)
    expect(houseOfLon(cusps, 5)).toBe(2); // 5° cae en la segunda casa
  });

  it('devuelve siempre una casa entre 1 y 12', () => {
    for (let lon = 0; lon < 360; lon += 0.5) {
      const h = houseOfLon(chart.cusps, lon);
      expect(h).toBeGreaterThanOrEqual(1);
      expect(h).toBeLessThanOrEqual(12);
    }
  });
});

describe('astros', () => {
  it('calcula los 10 planetas y los 4 puntos extra', () => {
    expect(chart.planets).toHaveLength(10);
    expect(chart.extras).toHaveLength(4);
  });

  it('todos tienen longitud finita en [0, 360)', () => {
    for (const body of [...chart.planets, ...chart.extras]) {
      expect(Number.isFinite(body.lon), `${body.name} tiene lon no finita`).toBe(true);
      expect(body.lon).toBeGreaterThanOrEqual(0);
      expect(body.lon).toBeLessThan(360);
    }
  });

  it('el Nodo Sur está siempre opuesto al Nodo Norte', () => {
    const north = chart.extras.find((e) => e.key === 'northNode')!;
    const south = chart.extras.find((e) => e.key === 'southNode')!;
    expect(angularSeparation(north.lon, south.lon)).toBeCloseTo(180, 6);
  });

  it('cada astro aparece en exactamente una casa', () => {
    const total = chart.houses.reduce((sum, h) => sum + h.bodies.length, 0);
    expect(total).toBe(chart.planets.length + chart.extras.length);
  });
});

describe('aspectos', () => {
  it('respeta el orbe declarado de cada tipo', () => {
    for (const aspect of chart.aspects) {
      const def = ASPECTS.find((a) => a.key === aspect.type)!;
      expect(aspect.absOrb).toBeLessThanOrEqual(def.orb);
    }
  });

  it('vienen ordenados del más exacto al más amplio', () => {
    for (let i = 1; i < chart.aspects.length; i++) {
      expect(chart.aspects[i]!.absOrb).toBeGreaterThanOrEqual(chart.aspects[i - 1]!.absOrb);
    }
  });

  it('no repite un par de planetas', () => {
    const seen = new Set<string>();
    for (const a of chart.aspects) {
      const key = [a.a, a.b].sort().join('-');
      expect(seen.has(key), `par duplicado: ${key}`).toBe(false);
      seen.add(key);
    }
  });

  it('nunca relaciona un planeta consigo mismo', () => {
    for (const a of chart.aspects) expect(a.a).not.toBe(a.b);
  });
});

describe('elementos y modalidades', () => {
  it('los elementos suman 14 puntos ponderados', () => {
    // 8 planetas × 1 + Sol, Luna y Ascendente × 2 = 8 + 6 = 14
    const total = chart.elements.reduce((sum, e) => sum + e.count, 0);
    expect(total).toBe(14);
  });

  it('las modalidades también suman 14', () => {
    const total = chart.modalities.reduce((sum, m) => sum + m.count, 0);
    expect(total).toBe(14);
  });

  it('vienen ordenados de mayor a menor', () => {
    for (let i = 1; i < chart.elements.length; i++) {
      expect(chart.elements[i]!.count).toBeLessThanOrEqual(chart.elements[i - 1]!.count);
    }
  });

  it('el elemento dominante y el más débil son los extremos de la lista', () => {
    expect(chart.dominantElement).toBe(chart.elements[0]!.key);
    expect(chart.weakestElement).toBe(chart.elements[chart.elements.length - 1]!.key);
  });

  it('los extras no contaminan el balance elemental', () => {
    // Nodos, Quirón y Lilith se muestran pero no cuentan. Si alguien los
    // añadiera al reparto, el total dejaría de ser 14.
    const contributors = chart.elements.flatMap((e) => e.bodies.map((b) => b.key));
    for (const extra of chart.extras) {
      expect(contributors).not.toContain(extra.key);
    }
  });
});

describe('cuadrantes y hemisferios', () => {
  it('los cuadrantes reparten los 10 planetas sin perder ninguno', () => {
    const total = chart.quadrants.reduce((sum, q) => sum + q.count, 0);
    expect(total).toBe(10);
  });

  it('norte y sur suman 10', () => {
    expect(chart.hemispheres.north.length + chart.hemispheres.south.length).toBe(10);
  });

  it('este y oeste suman 10', () => {
    expect(chart.hemispheres.east.length + chart.hemispheres.west.length).toBe(10);
  });
});

describe('sistema de casas', () => {
  it('usa Placidus en latitudes normales', () => {
    expect(chart.houseSystem).toBe('placidus');
    expect(makeChart('X', '1985-06-01', '12:00', MADRID).houseSystem).toBe('placidus');
  });

  it('Reikiavik sigue bajo Placidus: está por debajo del círculo polar', () => {
    expect(isCircumpolar(REYKJAVIK.lat)).toBe(false);
    expect(makeChart('X', '1985-06-01', '12:00', REYKJAVIK).houseSystem).toBe('placidus');
  });

  it('cae a Whole Sign en latitudes circumpolares', () => {
    const polar = makeChart('X', '1985-06-01', '12:00', SVALBARD);
    expect(polar.houseSystem).toBe('whole-sign');
    // Bajo whole-sign las casas sí miden 30° exactos.
    for (let i = 0; i < 12; i++) {
      const span = norm(polar.cusps[(i + 1) % 12]! - polar.cusps[i]!);
      expect(span).toBeCloseTo(30, 6);
    }
  });

  it('Tromsø cae a Whole Sign con los datos reales de Open-Meteo', () => {
    // Sol de medianoche: 21 de junio a las 04:00, dentro del círculo polar.
    const polar = makeChart('Prueba', '1990-06-21', '04:00', TROMSO);

    expect(polar.houseSystem).toBe('whole-sign');
    expect(polar.cusps.every(Number.isFinite)).toBe(true);
    expect(polar.planets.every((p) => Number.isFinite(p.lon))).toBe(true);
    // La Casa I empieza en el grado 0 del signo del Ascendente.
    expect(polar.cusps[0]! % 30).toBeCloseTo(0, 6);
  });

  it('no produce NaN en ninguna latitud habitada', () => {
    for (let lat = -66; lat <= 66; lat += 6) {
      const c = makeChart('X', '1990-03-14', '08:30', { name: 't', lat, lon: 0, tz: 'UTC' });
      for (const cusp of c.cusps) {
        expect(Number.isFinite(cusp), `NaN en latitud ${lat}`).toBe(true);
      }
    }
  });
});

describe('robustez', () => {
  it('funciona en el hemisferio sur', () => {
    const sur = makeChart('X', '1975-11-20', '03:15', {
      name: 'Buenos Aires, AR',
      lat: -34.6,
      lon: -58.38,
      tz: 'America/Argentina/Buenos_Aires',
    });
    expect(sur.planets).toHaveLength(10);
    expect(Number.isFinite(sur.ascendant.lon)).toBe(true);
  });

  it('funciona a medianoche y a mediodía', () => {
    for (const time of ['00:00', '12:00', '23:59']) {
      const c = makeChart('X', '2000-01-01', time, CDMX);
      expect(Number.isFinite(c.ascendant.lon)).toBe(true);
    }
  });

  it('cubre un siglo de fechas sin romperse', () => {
    for (let year = 1930; year <= 2030; year += 10) {
      const c = makeChart('X', `${year}-06-15`, '12:00', CDMX);
      expect(c.aspects.every((a) => Number.isFinite(a.orb))).toBe(true);
    }
  });

  it('rechaza fechas inválidas en vez de devolver NaN', () => {
    expect(() => makeChart('X', 'no-es-fecha', '12:00', CDMX)).toThrow();
    expect(() => makeChart('X', '1990-03-14', 'tampoco', CDMX)).toThrow();
  });

  it('acepta el tz numérico de las consultas guardadas antiguas', () => {
    const antigua = computeChart({
      name: 'Vieja',
      year: 1990, month: 3, day: 14, hour: 8, minute: 30,
      place: { name: 'CDMX', lat: 19.43, lon: -99.13, tz: -6 },
    });
    expect(Number.isFinite(antigua.ascendant.lon)).toBe(true);
  });
});

describe('sinastría', () => {
  const otra = makeChart('Otra', '1988-09-02', '17:45', MADRID);
  const result = computeSynastry(chart, otra);

  it('devuelve una puntuación dentro del rango simbólico', () => {
    expect(result.score).toBeGreaterThanOrEqual(38);
    expect(result.score).toBeLessThanOrEqual(97);
  });

  it('la puntuación es simétrica', () => {
    expect(computeSynastry(otra, chart).score).toBe(result.score);
  });

  it('una carta consigo misma da afinidad alta', () => {
    expect(computeSynastry(chart, chart).score).toBeGreaterThan(70);
  });

  it('devuelve como mucho 4 encuentros destacados', () => {
    expect(result.highlights.length).toBeLessThanOrEqual(4);
  });

  it('compara siempre los tres pares clásicos', () => {
    expect(result.pairs.map((p) => p.label)).toEqual(['Sol · Sol', 'Luna · Luna', 'Venus · Marte']);
  });
});

describe('afinidad de signos', () => {
  it('devuelve tres signos y nunca el propio', () => {
    for (let i = 0; i < 12; i++) {
      const top = compatibleSigns(i as 0);
      expect(top).toHaveLength(3);
      expect(top.map((t) => t.signIndex)).not.toContain(i);
    }
  });

  it('los dos primeros son del mismo elemento (trígono)', () => {
    const top = compatibleSigns(0); // Aries, fuego
    expect(top[0]!.score).toBe(100);
    expect(top[1]!.score).toBe(100);
  });

  it('el signo opuesto está siempre a 6 signos', () => {
    for (let i = 0; i < 12; i++) {
      expect(oppositeSign(i as 0).signIndex).toBe((i + 6) % 12);
    }
  });
});

describe('clima astrológico', () => {
  const weather = computeWeather(chart, new Date(Date.UTC(2026, 6, 25, 10, 0, 0)));

  it('devuelve siete días', () => {
    expect(weather.days).toHaveLength(7);
  });

  it('el primer día se etiqueta como Hoy', () => {
    expect(weather.days[0]!.label).toBe('Hoy');
  });

  it('asigna casa natal a cada día cuando hay carta', () => {
    for (const day of weather.days) {
      expect(day.house).not.toBeNull();
      expect(day.house!).toBeGreaterThanOrEqual(1);
      expect(day.house!).toBeLessThanOrEqual(12);
    }
  });

  it('funciona sin carta natal', () => {
    const sinCarta = computeWeather(null);
    expect(sinCarta.days).toHaveLength(7);
    expect(sinCarta.days[0]!.house).toBeNull();
  });

  it('no repite eventos de luna nueva o llena', () => {
    const nuevas = weather.events.filter((e) => e.kind === 'new-moon');
    const llenas = weather.events.filter((e) => e.kind === 'full-moon');
    expect(nuevas.length).toBeLessThanOrEqual(1);
    expect(llenas.length).toBeLessThanOrEqual(1);
  });

  it('la Luna cambia de signo al menos dos veces en siete días', () => {
    // La Luna pasa ~2.5 días por signo, así que en una semana cambia 2 o 3 veces.
    const signos = new Set(weather.days.map((d) => d.moonSignIndex));
    expect(signos.size).toBeGreaterThanOrEqual(3);
  });
});
