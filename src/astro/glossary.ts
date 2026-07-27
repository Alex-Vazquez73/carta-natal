/**
 * Glosario astrológico.
 *
 * Las entradas fijas se escriben a mano; las de signos, planetas, puntos y
 * casas se generan desde las constantes, para que añadir un astro no obligue
 * a acordarse de escribir también su definición.
 *
 * Vive en `astro/` y no en la UI porque es contenido derivado del dominio,
 * no presentación: qué es un Ascendente no depende de cómo se pinte.
 */

import { EXTRAS, HOUSES, PLANETS, ROMAN, SIGNS } from './constants';

export interface GlossaryEntry {
  readonly glyph: string;
  readonly title: string;
  readonly body: string;
  /** Advertencia sobre la fiabilidad del dato, si la hay. */
  readonly caveat?: string;
}

/** Claves con entrada propia escrita a mano. */
const FIXED: Record<string, GlossaryEntry> = {
  hora: {
    glyph: '🕑',
    title: 'La hora de nacimiento',
    body: 'Es el dato más sensible de tu carta: el Ascendente y las casas se mueven un grado cada cuatro minutos. Si no la sabes con exactitud, usa la más aproximada; el Sol, la Luna y los planetas seguirán siendo fieles.',
  },
  'sun-sign': {
    glyph: '☉',
    title: 'Signo solar',
    body: 'Es tu signo del zodiaco, el que marca la posición del Sol al nacer. Representa tu identidad esencial, tu propósito y la luz desde la que brillas hacia el mundo.',
  },
  'moon-sign': {
    glyph: '☽',
    title: 'Signo lunar',
    body: 'Muestra dónde estaba la Luna al nacer. Es tu mundo emocional e instintivo: lo que necesitas para sentirte segura, cómo te nutres y aquello que te da refugio.',
  },
  asc: {
    glyph: '⇡',
    title: 'Ascendente',
    body: 'Es el signo que se asomaba por el horizonte oriental en tu nacimiento. Es la máscara con la que llegas al mundo, tu primera impresión y la puerta de entrada a toda tu carta.',
  },
  elementos: {
    glyph: '△▽○◇',
    title: 'Los cuatro elementos',
    body: 'Fuego (acción), Tierra (materia), Aire (mente) y Agua (emoción). La proporción entre ellos en tu carta revela tu temperamento: qué energía te sobra y cuál te invita a equilibrar.',
    caveat:
      'El Sol, la Luna y el Ascendente cuentan doble en este reparto; el resto de planetas, una vez. Los nodos, Quirón y Lilith no cuentan.',
  },
  modalidades: {
    glyph: '✦',
    title: 'Las modalidades',
    body: 'Cardinal, Fijo y Mutable describen cómo usas tu energía: si inicias (cardinal), si sostienes (fijo) o si te adaptas (mutable). Junto con los elementos, dibujan tu manera de moverte por la vida.',
  },
  casas: {
    glyph: '⌂',
    title: 'Las doce casas',
    body: 'Son los doce escenarios de la vida: del yo y el cuerpo (Casa I) hasta el inconsciente y lo espiritual (Casa XII). Los planetas que habitan cada casa muestran dónde pones tu energía y vives tus experiencias.',
    caveat:
      'Esta carta usa el sistema Placidus, el estándar profesional. Sus casas no miden 30° cada una: su tamaño depende de tu latitud y de la hora exacta de nacimiento.',
  },
  cuadrantes: {
    glyph: '✚',
    title: 'Cuadrantes y hemisferios',
    body: 'Agrupan las casas en cuatro zonas y en mitades del cielo (norte/sur, este/oeste). Ver dónde se concentran tus planetas revela si miras más hacia adentro o hacia afuera, y si te mueve la iniciativa propia o el encuentro con los demás.',
  },
  aspectos: {
    glyph: '△',
    title: 'Los aspectos',
    body: 'Son los ángulos entre tus planetas. La conjunción une, el trígono y el sextil fluyen con armonía, la cuadratura y la oposición generan tensión creativa. Son las conversaciones internas de tu psique.',
  },
  rueda: {
    glyph: '☉',
    title: 'Cómo leer la rueda',
    body: 'El círculo exterior son los doce signos; el interior, las doce casas. El Ascendente está a la izquierda (ASC). Cada glifo es un planeta colocado en su grado exacto, y las líneas del centro son los aspectos entre ellos.',
  },
};

/**
 * Advertencias de precisión por astro.
 *
 * Solo Quirón la lleva. Los planetas se calculan con VSOP87/ELP2000, con
 * error de arcosegundos; los nodos y Lilith son elementos medios, que es su
 * definición y no una aproximación. Quirón es el único cuya posición aquí
 * puede desviarse de forma perceptible.
 */
const CAVEATS: Record<string, string> = {
  chiron:
    'Quirón es un asteroide con órbita muy perturbada por Saturno y Urano, y se calcula aquí con elementos orbitales aproximados. Su posición puede desviarse cerca de un grado respecto a las efemérides profesionales: tómalo como orientación, no como dato exacto.',
};

function build(): Record<string, GlossaryEntry> {
  const glossary: Record<string, GlossaryEntry> = { ...FIXED };

  // `quadrant` es un alias que el prototipo usaba desde el diagrama.
  glossary.quadrant = FIXED.cuadrantes!;

  SIGNS.forEach((sign, i) => {
    glossary[`sign.${i}`] = {
      glyph: sign.glyph,
      title: sign.name,
      body: `Signo de ${sign.element}, de modalidad ${sign.modality}. Su energía es ${sign.keywords}.`,
    };
  });

  PLANETS.forEach((planet) => {
    glossary[`planet.${planet.key}`] = {
      glyph: planet.glyph,
      title: planet.name,
      body: `Representa ${planet.represents}. Donde se encuentra en tu carta, ahí se activa esta energía.`,
    };
  });

  EXTRAS.forEach((extra) => {
    glossary[`extra.${extra.key}`] = {
      glyph: extra.glyph,
      title: extra.name,
      body: `Señala ${extra.represents}. Es un punto calculado de la carta, no un planeta, y no cuenta en el balance de elementos.`,
      ...(CAVEATS[extra.key] ? { caveat: CAVEATS[extra.key] } : {}),
    };
  });

  HOUSES.forEach((house, i) => {
    glossary[`house.${i + 1}`] = {
      glyph: ROMAN[i]!,
      title: `Casa ${ROMAN[i]} · ${house.name}`,
      body: `${house.theme} Es uno de los doce escenarios donde se despliega tu vida.`,
    };
  });

  return glossary;
}

/** Se construye una vez: son ~40 entradas y no cambian en toda la sesión. */
const GLOSSARY = build();

/** Devuelve la entrada de un término, o `null` si no existe. */
export function glossaryEntry(term: string | null): GlossaryEntry | null {
  if (!term) return null;
  return GLOSSARY[term] ?? null;
}

/** Todas las claves disponibles. Se usa en los tests para detectar huecos. */
export function glossaryTerms(): string[] {
  return Object.keys(GLOSSARY);
}
