/**
 * Construcción de la carta natal.
 *
 * Punto de entrada del módulo: recibe datos de nacimiento y devuelve una
 * `NatalChart` con toda la estructura calculada. Ni una cadena de prosa, ni un
 * color, ni un gradiente CSS — eso es trabajo de `readings.ts` y de la UI.
 */

import {
  ASPECTS,
  ELEMENT_NAMES,
  HOUSES,
  MODALITY_NAMES,
  PLANETS,
  EXTRAS,
  QUADRANT_DEFS,
  ROMAN,
  SIGNS,
} from './constants';
import { computePositions } from './ephemeris';
import { ascendant, computeCusps, houseOfLon, midheaven } from './houses';
import { angularSeparation, norm } from './math';
import { phaseInfo } from './moon';
import { birthUt, dayNumberFromParts } from './time';
import type {
  Aspect,
  BirthData,
  BodyPosition,
  Distribution,
  ElementKey,
  Hemispheres,
  House,
  HouseNumber,
  ModalityKey,
  NatalChart,
  PlanetKey,
  Quadrant,
  SignIndex,
  ZodiacPosition,
} from './types';

/** Descompone una longitud eclíptica en signo, grado y minuto. */
export function toZodiac(lon: number): ZodiacPosition {
  const normalized = norm(lon);
  const signIndex = Math.floor(normalized / 30) as SignIndex;
  const within = normalized - signIndex * 30;
  const degree = Math.floor(within);
  return {
    lon: normalized,
    signIndex,
    degree,
    minute: Math.floor((within - degree) * 60),
  };
}

/**
 * Peso de un astro en el balance de elementos y modalidades.
 *
 * Sol, Luna y Ascendente pesan doble. Es una convención astrológica común:
 * los tres grandes definen el carácter más que Neptuno o Plutón, que se
 * mueven tan lento que son generacionales, no personales.
 */
const weightOf = (key: PlanetKey | 'asc'): number =>
  key === 'sun' || key === 'moon' || key === 'asc' ? 2 : 1;

/** Total de puntos ponderados: 8 planetas × 1 + Sol/Luna/ASC × 2 = 8 + 6 = 14. */
const TOTAL_WEIGHT = 14;

/** Astro que contribuye a un reparto. `key` es `string` porque el
 *  Ascendente entra como `'asc'`, que no es un `BodyKey`. */
type DistributionBody = { key: string; name: string; glyph: string; weight: number };

function buildBody(
  key: BodyPosition['key'],
  name: string,
  glyph: string,
  lon: number,
  cusps: readonly number[],
  isExtra: boolean,
): BodyPosition {
  const z = toZodiac(lon);
  const sign = SIGNS[z.signIndex]!;
  return {
    ...z,
    key,
    name,
    glyph,
    signName: sign.name,
    signGlyph: sign.glyph,
    element: sign.element,
    modality: sign.modality,
    house: houseOfLon(cusps, z.lon),
    isExtra,
  };
}

/** Todos los pares de planetas que forman aspecto, ordenados del más exacto al más amplio. */
function computeAspects(planets: readonly BodyPosition[]): Aspect[] {
  const found: Aspect[] = [];

  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i]!;
      const b = planets[j]!;
      const separation = angularSeparation(a.lon, b.lon);

      // El orden de ASPECTS importa: se corta en la primera coincidencia y
      // los orbes anchos (conjunción, oposición) van primero.
      for (const def of ASPECTS) {
        const orb = separation - def.angle;
        if (Math.abs(orb) <= def.orb) {
          const absOrb = Math.abs(orb);
          found.push({
            type: def.key,
            name: def.name,
            symbol: def.symbol,
            a: a.key as PlanetKey,
            b: b.key as PlanetKey,
            aName: a.name,
            bName: b.name,
            orb,
            absOrb,
            exactness: absOrb < 2 ? 'exacto' : absOrb < 4 ? 'cerrado' : 'amplio',
            harmonic: def.harmonic,
          });
          break;
        }
      }
    }
  }

  return found.sort((x, y) => x.absOrb - y.absOrb);
}

/** Reparto ponderado por elemento, ordenado de mayor a menor. */
function computeElements(
  planets: readonly BodyPosition[],
  ascElement: ElementKey,
): Distribution<ElementKey>[] {
  const keys: ElementKey[] = ['fuego', 'tierra', 'aire', 'agua'];

  return keys
    .map((key) => {
      const bodies: DistributionBody[] = planets
        .filter((p) => p.element === key)
        .map((p) => ({
          key: p.key,
          name: p.name,
          glyph: p.glyph,
          weight: weightOf(p.key as PlanetKey),
        }));

      if (ascElement === key) {
        bodies.push({ key: 'asc', name: 'Ascendente', glyph: '⇡', weight: weightOf('asc') });
      }

      const count = bodies.reduce((sum, b) => sum + b.weight, 0);
      return {
        key,
        name: ELEMENT_NAMES[key],
        count,
        pct: Math.round((count / TOTAL_WEIGHT) * 100),
        bodies,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** Reparto ponderado por modalidad, ordenado de mayor a menor. */
function computeModalities(
  planets: readonly BodyPosition[],
  ascModality: ModalityKey,
): Distribution<ModalityKey>[] {
  const keys: ModalityKey[] = ['cardinal', 'fijo', 'mutable'];

  return keys
    .map((key) => {
      const bodies = planets
        .filter((p) => p.modality === key)
        .map((p) => ({
          key: p.key as string,
          name: p.name,
          glyph: p.glyph,
          weight: weightOf(p.key as PlanetKey),
        }));

      if (ascModality === key) {
        bodies.push({ key: 'asc', name: 'Ascendente', glyph: '⇡', weight: weightOf('asc') });
      }

      const count = bodies.reduce((sum, b) => sum + b.weight, 0);
      return {
        key,
        name: MODALITY_NAMES[key],
        count,
        pct: Math.round((count / TOTAL_WEIGHT) * 100),
        bodies,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/**
 * Construye la carta natal completa.
 *
 * @throws Si la fecha, la hora o el lugar producen valores no finitos. Es
 *         preferible fallar ruidosamente que devolver una carta con `NaN`
 *         propagándose hasta la pantalla.
 */
export function computeChart(birth: BirthData): NatalChart {
  const { year, month, day, hour, minute, place } = birth;

  const ut = birthUt(year, month, day, hour, minute, place.tz);
  const d = dayNumberFromParts(year, month, day, ut);

  // Instante UTC exacto del nacimiento. `ut` puede exceder 24 h cuando el
  // nacimiento cruza la medianoche UTC; sumarlo en milisegundos lo resuelve.
  const instant = new Date(Date.UTC(year, month - 1, day, 0, 0, 0) + ut * 3_600_000);

  const { lon, obliquity, gast } = computePositions(instant, d);

  // Tiempo sidéreo local = sidéreo de Greenwich + longitud geográfica.
  // Al este del meridiano suma, al oeste resta — de ahí que `place.lon` sea
  // negativa en América.
  const lst = norm(gast + place.lon);

  const ascLon = ascendant(lst, place.lat, obliquity);
  const mcLon = midheaven(lst, obliquity);

  if (!Number.isFinite(ascLon) || !Number.isFinite(mcLon)) {
    throw new Error(
      `No se pudo calcular la carta: valores no finitos para lat=${place.lat}, lon=${place.lon}.`,
    );
  }

  const { cusps, system } = computeCusps(lst, place.lat, obliquity, mcLon, ascLon);

  const planets = PLANETS.map((p) =>
    buildBody(p.key, p.name, p.glyph, lon[p.key], cusps, false),
  );
  const extras = EXTRAS.map((p) =>
    buildBody(p.key, p.name, p.glyph, lon[p.key], cusps, true),
  );

  const sun = planets[0]!;
  const moon = planets[1]!;
  const asc = toZodiac(ascLon);
  const ascSign = SIGNS[asc.signIndex]!;

  const allBodies = [...planets, ...extras];

  const houses: House[] = HOUSES.map((h, idx) => {
    const number = (idx + 1) as HouseNumber;
    const cuspZodiac = toZodiac(cusps[idx]!);
    const sign = SIGNS[cuspZodiac.signIndex]!;
    return {
      number,
      roman: ROMAN[idx]!,
      name: h.name,
      theme: h.theme,
      cusp: cuspZodiac.lon,
      signIndex: cuspZodiac.signIndex,
      signName: sign.name,
      signGlyph: sign.glyph,
      element: sign.element,
      bodies: allBodies.filter((b) => b.house === number),
    };
  });

  const quadrants: Quadrant[] = QUADRANT_DEFS.map((q, i) => ({
    number: (i + 1) as 1 | 2 | 3 | 4,
    name: q.name,
    range: q.range,
    houses: q.houses as readonly HouseNumber[],
    // Conteo clásico: solo planetas. Los extras se muestran pero no cuentan,
    // igual que en el balance de elementos.
    count: planets.filter((p) => (q.houses as readonly number[]).includes(p.house)).length,
    bodies: allBodies.filter((b) => (q.houses as readonly number[]).includes(b.house)),
  }));

  const hemispheres: Hemispheres = {
    north: planets.filter((p) => p.house <= 6),
    south: planets.filter((p) => p.house > 6),
    east: planets.filter((p) => [1, 2, 3, 10, 11, 12].includes(p.house)),
    west: planets.filter((p) => [4, 5, 6, 7, 8, 9].includes(p.house)),
  };

  const elements = computeElements(planets, ascSign.element);
  const modalities = computeModalities(planets, ascSign.modality);

  return {
    birth,
    ut,
    dayNumber: d,
    obliquity,
    lst,
    houseSystem: system,
    cusps,
    ascendant: asc,
    midheaven: toZodiac(mcLon),
    planets,
    extras,
    houses,
    aspects: computeAspects(planets),
    elements,
    modalities,
    quadrants,
    hemispheres,
    moonPhase: phaseInfo(moon.lon - sun.lon),
    // `elements` viene ordenado de mayor a menor, así que los extremos
    // son el primero y el último.
    dominantElement: elements[0]!.key,
    weakestElement: elements[elements.length - 1]!.key,
    dominantModality: modalities[0]!.key,
  };
}

/** Atajo: construye la carta desde los valores crudos de los inputs del formulario. */
export function makeChart(
  name: string,
  dateValue: string,
  timeValue: string,
  place: BirthData['place'],
): NatalChart {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);

  if (
    year === undefined || month === undefined || day === undefined ||
    hour === undefined || minute === undefined ||
    [year, month, day, hour, minute].some(Number.isNaN)
  ) {
    throw new Error(`Fecha u hora inválidas: "${dateValue}" / "${timeValue}".`);
  }

  return computeChart({
    name: name.trim(),
    year,
    month,
    day,
    hour,
    minute,
    place,
  });
}
