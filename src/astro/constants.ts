/**
 * Constantes astrológicas.
 *
 * Portadas literalmente del prototipo. Los textos en español (`keywords`,
 * `represents`, `theme`) se conservan palabra por palabra: son parte del
 * diseño, no del cálculo, y reescribirlos sería cambiar el producto.
 */

import type {
  AspectDef,
  ElementKey,
  ExtraDef,
  ModalityKey,
  PlanetDef,
  PlanetKey,
  Sign,
} from './types';

/**
 * Selector de variante textual (U+FE0E). Sin él, iOS y Android renderizan
 * los glifos astrológicos como emoji a color en vez de como caracteres
 * tipográficos. El prototipo lo inyectaba en `componentDidMount`; aquí va
 * en la constante, que es donde pertenece.
 */
const VS = '︎';

export const SIGNS: readonly Sign[] = [
  { name: 'Aries', glyph: '♈' + VS, element: 'fuego', modality: 'cardinal', keywords: 'iniciativa, coraje y un fuego que abre caminos' },
  { name: 'Tauro', glyph: '♉' + VS, element: 'tierra', modality: 'fijo', keywords: 'calma, sensualidad y la paciencia de lo que perdura' },
  { name: 'Géminis', glyph: '♊' + VS, element: 'aire', modality: 'mutable', keywords: 'curiosidad, palabra y mil ventanas abiertas a la vez' },
  { name: 'Cáncer', glyph: '♋' + VS, element: 'agua', modality: 'cardinal', keywords: 'ternura, memoria y la marea de las emociones' },
  { name: 'Leo', glyph: '♌' + VS, element: 'fuego', modality: 'fijo', keywords: 'corazón, brillo y la generosidad de quien irradia' },
  { name: 'Virgo', glyph: '♍' + VS, element: 'tierra', modality: 'mutable', keywords: 'detalle, servicio y la magia de afinar lo cotidiano' },
  { name: 'Libra', glyph: '♎' + VS, element: 'aire', modality: 'cardinal', keywords: 'armonía, vínculo y la búsqueda de belleza y justicia' },
  { name: 'Escorpio', glyph: '♏' + VS, element: 'agua', modality: 'fijo', keywords: 'intensidad, verdad y el poder de renacer' },
  { name: 'Sagitario', glyph: '♐' + VS, element: 'fuego', modality: 'mutable', keywords: 'horizonte, fe y la sed de sentido y aventura' },
  { name: 'Capricornio', glyph: '♑' + VS, element: 'tierra', modality: 'cardinal', keywords: 'estructura, propósito y la montaña que se sube paso a paso' },
  { name: 'Acuario', glyph: '♒' + VS, element: 'aire', modality: 'fijo', keywords: 'visión, libertad y un futuro que se imagina distinto' },
  { name: 'Piscis', glyph: '♓' + VS, element: 'agua', modality: 'mutable', keywords: 'sensibilidad, compasión y el océano sin orillas del alma' },
] as const;

export const PLANETS: readonly PlanetDef[] = [
  { key: 'sun', name: 'Sol', glyph: '☉' + VS, represents: 'tu identidad esencial, el centro desde el que brillas' },
  { key: 'moon', name: 'Luna', glyph: '☽' + VS, represents: 'tu mundo emocional, lo que te da refugio y nutrición' },
  { key: 'mercury', name: 'Mercurio', glyph: '☿' + VS, represents: 'cómo piensas, hablas y conectas ideas' },
  { key: 'venus', name: 'Venus', glyph: '♀' + VS, represents: 'cómo amas, qué te place y tu sentido de la belleza' },
  { key: 'mars', name: 'Marte', glyph: '♂' + VS, represents: 'tu fuerza, deseo y la manera en que actúas' },
  { key: 'jupiter', name: 'Júpiter', glyph: '♃' + VS, represents: 'dónde creces, confías y encuentras abundancia' },
  { key: 'saturn', name: 'Saturno', glyph: '♄' + VS, represents: 'tu maestro interior: límites, disciplina y madurez' },
  { key: 'uranus', name: 'Urano', glyph: '♅' + VS, represents: 'tu chispa de cambio, libertad y genialidad' },
  { key: 'neptune', name: 'Neptuno', glyph: '♆' + VS, represents: 'tus sueños, espiritualidad e imaginación' },
  { key: 'pluto', name: 'Plutón', glyph: '♇' + VS, represents: 'tu poder de transformación profunda' },
] as const;

/** Puntos adicionales. No cuentan en el balance de elementos. */
export const EXTRAS: readonly ExtraDef[] = [
  { key: 'northNode', name: 'Nodo Norte', glyph: '☊' + VS, represents: 'tu rumbo de evolución: hacia dónde te empuja a crecer esta vida' },
  { key: 'southNode', name: 'Nodo Sur', glyph: '☋' + VS, represents: 'tu bagaje de origen: los dones y hábitos que ya traes aprendidos' },
  { key: 'chiron', name: 'Quirón', glyph: '⚷' + VS, represents: 'tu herida más honda y, al sanarla, tu don para acompañar a otros' },
  { key: 'lilith', name: 'Lilith', glyph: '⚸' + VS, represents: 'tu fuerza indómita: el deseo y la libertad que no se dejan domesticar' },
] as const;

/**
 * Aspectos, ordenados como en el prototipo: el bucle de detección corta en la
 * primera coincidencia, así que **el orden importa**. Conjunción y oposición
 * van primero por tener el orbe más ancho.
 */
export const ASPECTS: readonly AspectDef[] = [
  { key: 'conjuncion', name: 'Conjunción', symbol: '☌' + VS, angle: 0, orb: 8, harmonic: true },
  { key: 'oposicion', name: 'Oposición', symbol: '☍' + VS, angle: 180, orb: 7, harmonic: false },
  { key: 'trigono', name: 'Trígono', symbol: '△' + VS, angle: 120, orb: 7, harmonic: true },
  { key: 'cuadratura', name: 'Cuadratura', symbol: '□' + VS, angle: 90, orb: 6, harmonic: false },
  { key: 'sextil', name: 'Sextil', symbol: '✶' + VS, angle: 60, orb: 5, harmonic: true },
] as const;

export const ELEMENT_NAMES: Readonly<Record<ElementKey, string>> = {
  fuego: 'Fuego',
  tierra: 'Tierra',
  aire: 'Aire',
  agua: 'Agua',
};

export const ELEMENT_GLYPHS: Readonly<Record<ElementKey, string>> = {
  fuego: '🔥',
  tierra: '🌱',
  aire: '💨',
  agua: '💧',
};

export const ELEMENT_DESCRIPTIONS: Readonly<Record<ElementKey, string>> = {
  fuego: 'Pasión, acción e intuición. Te mueve la chispa y el entusiasmo.',
  tierra: 'Cuerpo, materia y constancia. Te ancla lo concreto y real.',
  aire: 'Mente, ideas y vínculos. Te mueve pensar, hablar y conectar.',
  agua: 'Emoción, intuición y alma. Te mueve sentir la profundidad.',
};

/** Qué cultivar cuando un elemento escasea. */
export const ELEMENT_GROWTH: Readonly<Record<ElementKey, string>> = {
  fuego: 'Cultivar el fuego es atreverte a iniciar sin esperar permiso: encender el deseo, decir «yo quiero» y dejar que el entusiasmo te mueva a la acción.',
  tierra: 'Cultivar la tierra es bajar las ideas al cuerpo y a lo concreto: rutinas, constancia, cuidado de lo material y presencia física que te den suelo firme.',
  aire: 'Cultivar el aire es airear la mente y los vínculos: leer, conversar, poner en palabras lo que sientes y contrastar tus ideas con las de otros.',
  agua: 'Cultivar el agua es permitirte sentir sin agenda: dar espacio a la emoción y la intuición, y mostrar la vulnerabilidad que profundiza tus lazos.',
};

export const MODALITY_NAMES: Readonly<Record<ModalityKey, string>> = {
  cardinal: 'Cardinal',
  fijo: 'Fijo',
  mutable: 'Mutable',
};

export const MODALITY_DESCRIPTIONS: Readonly<Record<ModalityKey, string>> = {
  cardinal: 'Inicias. Energía que abre ciclos y emprende.',
  fijo: 'Sostienes. Energía que estabiliza y persevera.',
  mutable: 'Te adaptas. Energía flexible que transforma.',
};

/** Cómo tiñe cada astro al elemento donde cae. La clave `asc` es el Ascendente. */
export const PLANET_TINTS: Readonly<Record<PlanetKey | 'asc', string>> = {
  sun: 'irradia identidad vital',
  moon: 'nutre emoción protectora',
  mercury: 'agiliza mente comunicativa',
  venus: 'suaviza vínculos placenteros',
  mars: 'enciende acción decidida',
  jupiter: 'expande confianza generosa',
  saturn: 'aporta estructura firme',
  uranus: 'detona cambio liberador',
  neptune: 'disuelve fronteras sensibles',
  pluto: 'intensifica poder transformador',
  asc: 'colorea presencia magnética',
};

/** Verbo corto de cada planeta, para redactar aspectos. */
export const PLANET_VERBS: Readonly<Record<PlanetKey, string>> = {
  sun: 'brillar y ser',
  moon: 'sentir y cuidar',
  mercury: 'pensar y comunicar',
  venus: 'amar y disfrutar',
  mars: 'actuar y desear',
  jupiter: 'crecer y confiar',
  saturn: 'estructurar y comprometer',
  uranus: 'liberar y reinventar',
  neptune: 'soñar e intuir',
  pluto: 'transformar y renacer',
};

export const HOUSES: readonly { name: string; theme: string }[] = [
  { name: 'Personalidad', theme: 'Tu máscara, tu cuerpo y la forma en que llegas al mundo.' },
  { name: 'Recursos', theme: 'Tu dinero, tus valores y aquello que te da seguridad.' },
  { name: 'Comunicación', theme: 'Tu mente, tus hermanos y el entorno más cercano.' },
  { name: 'Hogar', theme: 'Tus raíces, tu familia y tu mundo más íntimo.' },
  { name: 'Creatividad', theme: 'Tu juego, el romance, los hijos y tu expresión.' },
  { name: 'Servicio', theme: 'Tu trabajo diario, tu salud y tus rutinas.' },
  { name: 'Relaciones', theme: 'Tu pareja, tus socios y el espejo del otro.' },
  { name: 'Transformación', theme: 'Lo compartido, la intimidad, la muerte y el renacer.' },
  { name: 'Expansión', theme: 'Tu filosofía, los viajes y la búsqueda de sentido.' },
  { name: 'Vocación', theme: 'Tu carrera, tu reputación y tu lugar en el mundo.' },
  { name: 'Comunidad', theme: 'Tus amistades, tus sueños y las causas colectivas.' },
  { name: 'Trascendencia', theme: 'Tu inconsciente, tu espiritualidad y lo oculto.' },
] as const;

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const;

export const QUADRANT_DEFS = [
  {
    name: 'El Yo',
    range: 'Casas I – III',
    houses: [1, 2, 3],
    position: 'abajo-izquierda · Norte + Este',
    description: 'Cómo te construyes a ti mismo: tu identidad, tus recursos y tu mente.',
    emphasis: 'una parte central de tu energía se juega en la construcción de ti mismo: tu identidad, tus recursos y tu manera de pensar son el punto de partida de tu historia.',
  },
  {
    name: 'El Alma',
    range: 'Casas IV – VI',
    houses: [4, 5, 6],
    position: 'abajo-derecha · Norte + Oeste',
    description: 'Tu mundo íntimo: tus raíces, tu creatividad y tu vida cotidiana.',
    emphasis: 'buena parte de tu energía vive puertas adentro: te nutres de tus raíces, tu creatividad y el cuidado de lo cotidiano.',
  },
  {
    name: 'El Otro',
    range: 'Casas VII – IX',
    houses: [7, 8, 9],
    position: 'arriba-derecha · Sur + Oeste',
    description: 'El encuentro con los demás: la pareja, la transformación y el horizonte.',
    emphasis: 'el vínculo con los demás te define: creces en la relación, la intimidad compartida y la apertura a horizontes más amplios.',
  },
  {
    name: 'El Mundo',
    range: 'Casas X – XII',
    houses: [10, 11, 12],
    position: 'arriba-izquierda · Sur + Este',
    description: 'Tu lugar en lo colectivo: tu vocación, tu comunidad y tu trascendencia.',
    emphasis: 'tu proyección pública y colectiva toma protagonismo: tu vocación, tu comunidad y la huella que dejas en el mundo.',
  },
] as const;

/**
 * Fases lunares por elongación acumulada (grados Luna − Sol, normalizados).
 * Se recorre en orden y se toma la primera cuyo `max` no se ha superado.
 */
export const MOON_PHASES = [
  { max: 7, name: 'Luna nueva' },
  { max: 67, name: 'Creciente' },
  { max: 113, name: 'Cuarto creciente' },
  { max: 173, name: 'Gibosa creciente' },
  { max: 187, name: 'Luna llena' },
  { max: 247, name: 'Gibosa menguante' },
  { max: 293, name: 'Cuarto menguante' },
  { max: 353, name: 'Menguante' },
  { max: 361, name: 'Luna nueva' },
] as const;

export const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;

export const WEEKDAYS = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
] as const;
