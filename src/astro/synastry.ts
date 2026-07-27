/**
 * Sinastría: compatibilidad entre dos cartas.
 *
 * Es un modelo simbólico, no una medición. Los pesos son los del prototipo y
 * se conservan tal cual para no cambiar los resultados que el diseño validó.
 */

import { ASPECTS, SIGNS } from './constants';
import { angularSeparation } from './math';
import type { AspectKey, ElementKey, NatalChart, PlanetKey, SignIndex } from './types';

/**
 * Polaridad clásica: fuego y aire son activos/yang; tierra y agua,
 * receptivos/yin. Elementos de la misma polaridad se alimentan.
 */
const POLARITY: Readonly<Record<ElementKey, 'yang' | 'yin'>> = {
  fuego: 'yang',
  aire: 'yang',
  tierra: 'yin',
  agua: 'yin',
};

export interface ElementRelation {
  readonly label: string;
  readonly score: number;
  readonly note: string;
}

/** Relación entre los elementos de dos signos. */
export function relateSigns(a: SignIndex, b: SignIndex): ElementRelation {
  const elementA = SIGNS[a]!.element;
  const elementB = SIGNS[b]!.element;

  if (elementA === elementB) {
    return {
      label: 'En sintonía',
      score: 10,
      note: `Comparten el elemento ${elementA}: se reconocen de raíz.`,
    };
  }

  if (POLARITY[elementA] === POLARITY[elementB]) {
    return {
      label: 'Se nutren',
      score: 7,
      note: `Sus elementos (${elementA} y ${elementB}) se alimentan y equilibran.`,
    };
  }

  return {
    label: 'Se desafían',
    score: 3,
    note: `Elementos distintos (${elementA} y ${elementB}): una atracción que pide comprensión.`,
  };
}

/** Un aspecto entre un planeta de A y uno de B. */
interface CrossAspect {
  readonly aKey: PlanetKey;
  readonly aName: string;
  readonly bKey: PlanetKey;
  readonly bName: string;
  readonly type: AspectKey;
  readonly typeName: string;
  readonly symbol: string;
  readonly orb: number;
}

/** Puntuación de cada tipo de aspecto en la afinidad total. */
const ASPECT_WEIGHTS: Readonly<Record<AspectKey, number>> = {
  conjuncion: 6,
  trigono: 7,
  sextil: 5,
  oposicion: 0,
  cuadratura: -3,
};

/** Planetas «personales»: sus aspectos pesan un 60% más. */
const PERSONAL: ReadonlySet<string> = new Set(['sun', 'moon', 'venus', 'mars']);

/** Puntuación base antes de aplicar aspectos y elementos. */
const BASE_SCORE = 44;

export interface SynastryBand {
  readonly label: string;
  readonly text: string;
  /** Umbral inferior de puntuación. */
  readonly min: number;
}

const BANDS: readonly SynastryBand[] = [
  {
    min: 80,
    label: 'Almas en sintonía',
    text: 'Vuestras energías se reconocen y se elevan. Hay una facilidad poco común: lo que para otros es esfuerzo, entre vosotros es flujo.',
  },
  {
    min: 66,
    label: 'Vínculo luminoso',
    text: 'Una conexión cálida y fértil. Os complementáis en lo esencial y vuestras diferencias suman más de lo que restan.',
  },
  {
    min: 53,
    label: 'Atracción con matices',
    text: 'Hay chispa y también contrastes. Es un vínculo que florece cuando ambos eligen comprender en lugar de cambiar al otro.',
  },
  {
    min: 0,
    label: 'Amor que se construye',
    text: 'Vuestros cielos son muy distintos. Eso puede ser imán o reto: la magia está en convertir las diferencias en aprendizaje compartido.',
  },
];

export interface SynastryPair {
  readonly label: string;
  readonly aSignName: string;
  readonly aSignGlyph: string;
  readonly bSignName: string;
  readonly bSignGlyph: string;
  readonly relation: ElementRelation;
}

export interface SynastryHighlight {
  readonly symbol: string;
  readonly type: AspectKey;
  readonly aName: string;
  readonly bName: string;
}

export interface SynastryResult {
  /** Afinidad de 38 a 97. Nunca 0 ni 100: es simbólico, no una medición. */
  readonly score: number;
  readonly band: SynastryBand;
  readonly pairs: readonly SynastryPair[];
  readonly highlights: readonly SynastryHighlight[];
  readonly sameDominantElement: boolean;
  readonly dominantElementA: ElementKey;
  readonly dominantElementB: ElementKey;
  readonly nameA: string;
  readonly nameB: string;
}

/** Todos los aspectos cruzados entre los planetas de dos cartas. */
function crossAspects(a: NatalChart, b: NatalChart): CrossAspect[] {
  const result: CrossAspect[] = [];

  for (const pa of a.planets) {
    for (const pb of b.planets) {
      const separation = angularSeparation(pa.lon, pb.lon);
      for (const def of ASPECTS) {
        const orb = Math.abs(separation - def.angle);
        if (orb <= def.orb) {
          result.push({
            aKey: pa.key as PlanetKey,
            aName: pa.name,
            bKey: pb.key as PlanetKey,
            bName: pb.name,
            type: def.key,
            typeName: def.name,
            symbol: def.symbol,
            orb,
          });
          break;
        }
      }
    }
  }

  return result;
}

/** Calcula la sinastría entre dos cartas. No es simétrica en los textos, sí en la puntuación. */
export function computeSynastry(a: NatalChart, b: NatalChart): SynastryResult {
  const cross = crossAspects(a, b);

  let score = BASE_SCORE;
  for (const c of cross) {
    const weight = ASPECT_WEIGHTS[c.type];
    const bothPersonal = PERSONAL.has(c.aKey) && PERSONAL.has(c.bKey);
    score += bothPersonal ? weight * 1.6 : weight;
  }

  const sunRelation = relateSigns(a.planets[0]!.signIndex, b.planets[0]!.signIndex);
  const moonRelation = relateSigns(a.planets[1]!.signIndex, b.planets[1]!.signIndex);
  score += (sunRelation.score + moonRelation.score) * 0.8;

  // Se acota a [38, 97]: ni un "0%" desalentador ni un "100%" que prometa más
  // de lo que un modelo simbólico puede prometer.
  score = Math.max(38, Math.min(97, Math.round(score)));

  const band = BANDS.find((x) => score >= x.min) ?? BANDS[BANDS.length - 1]!;

  const venusA = a.planets.find((p) => p.key === 'venus')!;
  const marsB = b.planets.find((p) => p.key === 'mars')!;

  const pairs: SynastryPair[] = [
    { label: 'Sol · Sol', a: a.planets[0]!, b: b.planets[0]! },
    { label: 'Luna · Luna', a: a.planets[1]!, b: b.planets[1]! },
    { label: 'Venus · Marte', a: venusA, b: marsB },
  ].map(({ label, a: pa, b: pb }) => ({
    label,
    aSignName: pa.signName,
    aSignGlyph: pa.signGlyph,
    bSignName: pb.signName,
    bSignGlyph: pb.signGlyph,
    relation: relateSigns(pa.signIndex, pb.signIndex),
  }));

  const highlights: SynastryHighlight[] = cross
    .filter((c) => PERSONAL.has(c.aKey) || PERSONAL.has(c.bKey))
    .sort((x, y) => x.orb - y.orb)
    .slice(0, 4)
    .map((c) => ({
      symbol: c.symbol,
      type: c.type,
      aName: c.aName,
      bName: c.bName,
    }));

  return {
    score,
    band,
    pairs,
    highlights,
    sameDominantElement: a.dominantElement === b.dominantElement,
    dominantElementA: a.dominantElement,
    dominantElementB: b.dominantElement,
    nameA: a.birth.name || 'Tú',
    nameB: b.birth.name || 'Tu acompañante',
  };
}

export interface SignAffinity {
  readonly signIndex: SignIndex;
  readonly signName: string;
  readonly signGlyph: string;
  readonly score: number;
  readonly relation: string;
  readonly text: string;
}

/**
 * Los tres signos más afines a un signo solar, por distancia zodiacal.
 *
 * La distancia en signos determina el aspecto natural: 4 y 8 son trígono
 * (mismo elemento), 2 y 10 sextil, 6 oposición, y así.
 */
export function compatibleSigns(sunIndex: SignIndex): SignAffinity[] {
  const ownElement = SIGNS[sunIndex]!.element;
  const relations: SignAffinity[] = [];

  for (let i = 0; i < 12; i++) {
    if (i === sunIndex) continue;

    const distance = (i - sunIndex + 12) % 12;
    const sign = SIGNS[i]!;
    const other = sign.element;

    let score: number;
    let relation: string;
    let text: string;

    if (distance === 4 || distance === 8) {
      score = 100;
      relation = `Trígono de ${other}`;
      text = `Comparten el elemento ${other}: una afinidad natural en la que se entienden sin palabras y la complicidad fluye sola.`;
    } else if (distance === 2 || distance === 10) {
      score = 86;
      relation = 'Sextil';
      text = `Sus elementos se alimentan (${ownElement} y ${other}): se estimulan, se inspiran y mantienen viva la chispa.`;
    } else if (distance === 6) {
      score = 80;
      relation = 'Polos opuestos';
      text = 'Son los signos opuestos del zodiaco: una atracción magnética donde cada uno completa lo que al otro le falta.';
    } else if (distance === 3 || distance === 9) {
      score = 46;
      relation = 'Cuadratura';
      text = 'Una relación que reta y moviliza; crece con paciencia y respeto por las diferencias.';
    } else if (distance === 1 || distance === 11) {
      score = 42;
      relation = 'Vecinos';
      text = 'Signos contiguos: distintos ritmos que pueden aprender mucho el uno del otro.';
    } else {
      score = 38;
      relation = 'Quincuncio';
      text = 'Energías que piden ajuste constante, pero capaces de una unión profunda y transformadora.';
    }

    relations.push({
      signIndex: i as SignIndex,
      signName: sign.name,
      signGlyph: sign.glyph,
      score,
      relation,
      text,
    });
  }

  return relations.sort((x, y) => y.score - x.score).slice(0, 3);
}

export interface OppositeSign {
  readonly signIndex: SignIndex;
  readonly signName: string;
  readonly signGlyph: string;
  readonly element: ElementKey;
  readonly axis: string;
  readonly text: string;
}

/** El signo opuesto en el eje zodiacal, con su lectura de complemento. */
export function oppositeSign(sunIndex: SignIndex): OppositeSign {
  const oppositeIndex = ((sunIndex + 6) % 12) as SignIndex;
  const own = SIGNS[sunIndex]!;
  const other = SIGNS[oppositeIndex]!;

  const ownFirstKeyword = own.keywords.split(',')[0]!;
  const otherFirstKeyword = other.keywords.split(',')[0]!;

  return {
    signIndex: oppositeIndex,
    signName: other.name,
    signGlyph: other.glyph,
    element: other.element,
    axis: `${own.name} ⟷ ${other.name}`,
    text:
      `En el zodiaco, ${own.name} y ${other.name} son polos opuestos: las dos mitades de un mismo eje. ` +
      `Donde tú llevas ${ownFirstKeyword}, ${other.name} aporta ${otherFirstKeyword}. ` +
      'No es contradicción sino complemento — una atracción magnética que te muestra aquello que necesitas integrar para sentirte completo.',
  };
}
