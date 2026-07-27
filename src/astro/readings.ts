/**
 * Lecturas: la prosa que acompaña a la carta.
 *
 * Separado del cálculo a propósito. En el prototipo, `computeChart` devolvía
 * a la vez longitudes eclípticas y frases en español — lo que hacía imposible
 * testear los números sin arrastrar los textos, y cambiar los textos sin
 * tocar el cálculo. Aquí `chart.ts` computa y este módulo narra.
 *
 * Traducir la app a otro idioma sería reemplazar este archivo y nada más.
 */

import {
  ELEMENT_DESCRIPTIONS,
  ELEMENT_GROWTH,
  ELEMENT_NAMES,
  HOUSES,
  MODALITY_NAMES,
  MONTHS,
  PLANETS,
  EXTRAS,
  PLANET_VERBS,
  ROMAN,
  SIGNS,
} from './constants';
import type {
  Aspect,
  AspectKey,
  BodyPosition,
  ElementKey,
  NatalChart,
  PlanetKey,
} from './types';

/** Grado formateado como «17° 42′ Escorpio». */
export function formatDegree(body: { degree: number; minute: number; signName: string }): string {
  return `${body.degree}° ${String(body.minute).padStart(2, '0')}′ ${body.signName}`;
}

/** Línea de nacimiento: «14 de marzo de 1990 · 08:30 h · Ciudad de México, MX». */
export function birthLine(chart: NatalChart): string {
  const { day, month, year, hour, minute, place } = chart.birth;
  const date = `${day} de ${MONTHS[month - 1]} de ${year}`;
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} h`;
  return `${date} · ${time} · ${place.name}`;
}

/** Lectura de un planeta en su signo y casa. */
export function planetReading(body: BodyPosition): string {
  const def = PLANETS.find((p) => p.key === body.key) ?? EXTRAS.find((p) => p.key === body.key);
  const sign = SIGNS[body.signIndex]!;
  const roman = ROMAN[body.house - 1]!;
  const houseName = HOUSES[body.house - 1]!.name.toLowerCase();

  if (!def) return '';

  // Los extras se redactan distinto: «señala» en vez de «rige», porque no
  // son astros que gobiernen un área sino puntos que apuntan a un tema.
  return body.isExtra
    ? `Tu ${def.name} señala ${def.represents}. En ${sign.name}, toma el color de ${sign.keywords}. Cae en tu Casa ${roman} (${houseName}).`
    : `Tu ${def.name} rige ${def.represents}. En ${sign.name}, se expresa con ${sign.keywords}. Vive en tu Casa ${roman} (${houseName}).`;
}

export interface BigThreeReading {
  readonly label: string;
  readonly glyph: string;
  readonly signName: string;
  readonly degree: string;
  readonly text: string;
  /** Término del glosario que abre el botón «i». */
  readonly term: string;
}

/** Sol, Ascendente y Luna: las tres tarjetas de la pantalla principal. */
export function bigThree(chart: NatalChart): BigThreeReading[] {
  const sun = chart.planets[0]!;
  const moon = chart.planets[1]!;
  const asc = chart.ascendant;
  const ascSign = SIGNS[asc.signIndex]!;

  return [
    {
      label: 'Signo solar',
      glyph: sun.glyph,
      signName: sun.signName,
      degree: formatDegree(sun),
      text: `El núcleo de quién eres. Brillas con ${SIGNS[sun.signIndex]!.keywords}.`,
      term: 'sun-sign',
    },
    {
      label: 'Ascendente',
      glyph: '⇡',
      signName: ascSign.name,
      degree: formatDegree({ ...asc, signName: ascSign.name }),
      text: `Es la puerta por la que entras al mundo: te muestras con ${ascSign.keywords}.`,
      term: 'asc',
    },
    {
      label: 'Signo lunar',
      glyph: moon.glyph,
      signName: moon.signName,
      degree: formatDegree(moon),
      text: `Tu refugio emocional. Sientes y te nutres con ${SIGNS[moon.signIndex]!.keywords}.`,
      term: 'moon-sign',
    },
  ];
}

/** Lectura del reparto elemental: elemento dominante y terreno de crecimiento. */
export function elementReading(chart: NatalChart): string {
  const dominant = chart.elements[0]!;
  const weakest = chart.elements[chart.elements.length - 1]!;

  const dominantDesc = ELEMENT_DESCRIPTIONS[dominant.key].toLowerCase().replace(/\.$/, '');

  const weakestPhrase =
    weakest.count === 0
      ? `En cambio, el ${weakest.name.toLowerCase()} casi no aparece en tu carta: es tu mayor terreno de crecimiento. `
      : `Tu elemento más escaso es el ${weakest.name.toLowerCase()} (${weakest.pct}%), y ahí está tu principal terreno de crecimiento. `;

  return (
    `Tu energía se inclina hacia el ${dominant.name.toLowerCase()}: ${dominantDesc}. ` +
    weakestPhrase +
    ELEMENT_GROWTH[weakest.key]
  );
}

/** Verbo con que se describe cada tipo de aspecto entre dos planetas. */
const ASPECT_VERBS: Readonly<Record<AspectKey, string>> = {
  conjuncion: 'se funden en una sola fuerza dentro de ti',
  oposicion: 'se tensan y te piden encontrar el equilibrio',
  trigono: 'fluyen juntos con una armonía natural',
  cuadratura: 'chocan y te impulsan a crecer',
  sextil: 'colaboran y te abren oportunidades',
};

/** Frase corta de un aspecto: qué hacen esos dos planetas juntos. */
const ASPECT_SUMMARIES: Readonly<Record<AspectKey, string>> = {
  conjuncion: 'se funden y potencian mutuamente',
  oposicion: 'se tensionan y buscan equilibrio',
  trigono: 'fluyen en plena armonía',
  cuadratura: 'se desafían y empujan al crecimiento',
  sextil: 'se apoyan y abren oportunidades',
};

export function aspectSummary(aspect: Aspect): string {
  return `${aspect.aName} y ${aspect.bName} ${ASPECT_SUMMARIES[aspect.type]}.`;
}

export function aspectDetail(aspect: Aspect): string {
  const verbA = PLANET_VERBS[aspect.a as PlanetKey];
  const verbB = PLANET_VERBS[aspect.b as PlanetKey];
  return `Tu manera de ${verbA} y tu manera de ${verbB} ${ASPECT_VERBS[aspect.type]}.`;
}

/** Introducción a la pestaña de aspectos, con el conteo real de la carta. */
export function aspectsIntro(chart: NatalChart): string {
  return (
    'Los aspectos son las conversaciones entre tus planetas: los ángulos que forman al nacer. ' +
    'Los armónicos (trígonos y sextiles) son tus talentos naturales, donde la energía fluye; ' +
    'los de tensión (cuadraturas y oposiciones) son la fricción que, bien trabajada, se vuelve tu mayor fuerza. ' +
    `Tienes ${chart.aspects.length} aspectos principales, y aquí los tienes ordenados del más exacto al más amplio.`
  );
}

/** Lectura de un cuadrante, con los astros que realmente contiene. */
export function quadrantReading(chart: NatalChart, quadrantNumber: 1 | 2 | 3 | 4): string {
  const quadrant = chart.quadrants[quadrantNumber - 1]!;
  if (quadrant.bodies.length === 0) return '';

  const names = joinNames(quadrant.bodies.map((b) => b.name));
  const verb = quadrant.bodies.length === 1 ? 'está' : 'están';

  // El texto de énfasis vive en QUADRANT_DEFS, importado vía el índice.
  const emphasis = QUADRANT_EMPHASIS[quadrantNumber - 1]!;
  return `${names} ${verb} aquí: ${emphasis}`;
}

const QUADRANT_EMPHASIS = [
  'una parte central de tu energía se juega en la construcción de ti mismo: tu identidad, tus recursos y tu manera de pensar son el punto de partida de tu historia.',
  'buena parte de tu energía vive puertas adentro: te nutres de tus raíces, tu creatividad y el cuidado de lo cotidiano.',
  'el vínculo con los demás te define: creces en la relación, la intimidad compartida y la apertura a horizontes más amplios.',
  'tu proyección pública y colectiva toma protagonismo: tu vocación, tu comunidad y la huella que dejas en el mundo.',
] as const;

/** Lectura del hemisferio norte/sur. */
export function hemisphereNorthSouth(chart: NatalChart): string {
  return chart.hemispheres.south.length > chart.hemispheres.north.length
    ? 'Tu cielo se concentra en el hemisferio sur: eres alguien que mira hacia afuera, hacia el mundo público, los vínculos y lo que se comparte.'
    : 'Tu cielo se concentra en el hemisferio norte: tu fuerza nace en lo íntimo y personal, en construir desde adentro antes de proyectarte.';
}

/** Lectura del hemisferio este/oeste. */
export function hemisphereEastWest(chart: NatalChart): string {
  return chart.hemispheres.east.length > chart.hemispheres.west.length
    ? 'Predomina el oriente: eres protagonista de tu vida, te mueve la iniciativa y la autonomía para crear tu propio destino.'
    : 'Predomina el occidente: el encuentro con los otros te define; creces a través de las relaciones y de lo que la vida te presenta.';
}

/**
 * La «esencia»: una frase que condensa Sol, Luna, Ascendente, elemento
 * dominante, modalidad dominante y cuadrante con más planetas.
 */
export function essence(chart: NatalChart): string {
  const sun = chart.planets[0]!;
  const moon = chart.planets[1]!;
  const ascSign = SIGNS[chart.ascendant.signIndex]!;

  const dominantElement = ELEMENT_NAMES[chart.dominantElement].toLowerCase();
  const dominantModality = MODALITY_NAMES[chart.dominantModality].toLowerCase();

  const dominantQuadrant = [...chart.quadrants].sort((a, b) => b.count - a.count)[0]!;
  // La descripción del cuadrante es «Cómo te construyes a ti mismo: …».
  // Se toma lo anterior a los dos puntos y se pasa a minúscula inicial.
  const description = QUADRANT_DESCRIPTIONS[dominantQuadrant.number - 1]!;
  const clause = description.slice(0, description.indexOf(':'));
  const lowered = clause.charAt(0).toLowerCase() + clause.slice(1);

  const name = chart.birth.name || 'Tu alma';

  return (
    `“${name}, eres un ${sun.signName} con corazón de ${moon.signName}, ` +
    `que se asoma al mundo como ${ascSign.name}. ` +
    `Una energía de ${dominantElement}, ${dominantModality}, ` +
    `que despliega su mayor luz en el ámbito de ${dominantQuadrant.name} — ${lowered}.”`
  );
}

const QUADRANT_DESCRIPTIONS = [
  'Cómo te construyes a ti mismo: tu identidad, tus recursos y tu mente.',
  'Tu mundo íntimo: tus raíces, tu creatividad y tu vida cotidiana.',
  'El encuentro con los demás: la pareja, la transformación y el horizonte.',
  'Tu lugar en lo colectivo: tu vocación, tu comunidad y tu trascendencia.',
] as const;

/** Aviso cuando la carta no pudo usar Placidus. */
export function houseSystemNotice(chart: NatalChart): string | null {
  if (chart.houseSystem === 'placidus') return null;
  return (
    'En latitudes polares el sistema Placidus no está definido: hay grados del zodiaco ' +
    'que nunca salen ni se ponen. Las casas de esta carta se han calculado por signo ' +
    'completo (Whole Sign), que es el sistema de respaldo habitual.'
  );
}

/** Une nombres con comas y una «y» final: «Sol, Luna y Venus». */
function joinNames(names: readonly string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0]!;
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/**
 * Cómo se describe cada aspecto **entre dos personas**.
 *
 * No son los mismos verbos que en la carta propia: allí un aspecto es una
 * conversación interna («se funden en una sola fuerza dentro de ti»), aquí es
 * un encuentro entre dos. La oposición, en particular, cambia de signo: en la
 * carta natal tensa, y entre dos personas atrae.
 */
const SYNASTRY_VERBS: Readonly<Record<AspectKey, string>> = {
  conjuncion: 'se funden con intensidad',
  trigono: 'fluyen con armonía',
  sextil: 'se apoyan con naturalidad',
  oposicion: 'se atraen como imanes',
  cuadratura: 'se desafían y se encienden',
};

/** Frase de un encuentro planetario clave entre dos cartas. */
export function synastryHighlightText(highlight: {
  type: AspectKey;
  aName: string;
  bName: string;
}): string {
  return `Tu ${highlight.aName} y su ${highlight.bName} ${SYNASTRY_VERBS[highlight.type]}.`;
}

/** Texto del elemento compartido en sinastría. */
export function sharedElementText(a: ElementKey, b: ElementKey): string {
  return a === b
    ? `Ambos compartís una naturaleza de ${ELEMENT_NAMES[a].toLowerCase()}: os movéis por la vida con un pulso parecido.`
    : `Tú irradias ${ELEMENT_NAMES[a].toLowerCase()} y la otra persona ${ELEMENT_NAMES[b].toLowerCase()}: dos formas distintas de habitar el mundo que pueden enriquecerse mutuamente.`;
}
