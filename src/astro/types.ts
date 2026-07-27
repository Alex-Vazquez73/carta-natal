/**
 * Tipos del núcleo astronómico.
 *
 * Regla del módulo: aquí no entra nada de presentación. Ni colores, ni
 * gradientes CSS, ni prosa en español. El cálculo devuelve estructura;
 * `readings.ts` la narra y la UI la pinta.
 */

// ─────────────────────────────────────────────────────────────
// Vocabulario básico
// ─────────────────────────────────────────────────────────────

export type ElementKey = 'fuego' | 'tierra' | 'aire' | 'agua';
export type ModalityKey = 'cardinal' | 'fijo' | 'mutable';

/** Los 10 astros clásicos. Son los que cuentan en el balance de elementos. */
export type PlanetKey =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto';

/** Puntos calculados que no son planetas y quedan fuera del balance elemental. */
export type ExtraKey = 'northNode' | 'southNode' | 'chiron' | 'lilith';

export type BodyKey = PlanetKey | ExtraKey;

export type AspectKey =
  | 'conjuncion'
  | 'oposicion'
  | 'trigono'
  | 'cuadratura'
  | 'sextil';

/** Índice de signo: 0 = Aries … 11 = Piscis. */
export type SignIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** Número de casa, 1–12. */
export type HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface Sign {
  readonly name: string;
  readonly glyph: string;
  readonly element: ElementKey;
  readonly modality: ModalityKey;
  /** Palabras clave, en genitivo, para componer frases. */
  readonly keywords: string;
}

export interface PlanetDef {
  readonly key: PlanetKey;
  readonly name: string;
  readonly glyph: string;
  /** Qué representa, en genitivo: «tu identidad esencial…». */
  readonly represents: string;
}

export interface ExtraDef {
  readonly key: ExtraKey;
  readonly name: string;
  readonly glyph: string;
  readonly represents: string;
}

export interface AspectDef {
  readonly key: AspectKey;
  readonly name: string;
  readonly symbol: string;
  /** Ángulo exacto en grados. */
  readonly angle: number;
  /** Orbe admitido a cada lado del ángulo exacto. */
  readonly orb: number;
  readonly harmonic: boolean;
}

// ─────────────────────────────────────────────────────────────
// Entrada
// ─────────────────────────────────────────────────────────────

/** Lugar de nacimiento con zona horaria IANA. */
export interface Place {
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  /**
   * Identificador IANA (`'America/Mexico_City'`).
   *
   * El tipo `number` existe solo por compatibilidad: las consultas guardadas
   * en `localStorage` antes de la migración a IANA llevan un offset UTC fijo.
   * Se siguen soportando, pero sin ajuste de horario de verano histórico.
   */
  readonly tz: string | number;
}

/** Datos de nacimiento ya parseados. */
export interface BirthData {
  readonly name: string;
  readonly year: number;
  /** 1–12, no el 0–11 de `Date`. */
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly place: Place;
}

// ─────────────────────────────────────────────────────────────
// Salida
// ─────────────────────────────────────────────────────────────

/** Longitud eclíptica descompuesta en signo, grado y minuto. */
export interface ZodiacPosition {
  /** Longitud eclíptica absoluta, [0, 360). */
  readonly lon: number;
  readonly signIndex: SignIndex;
  /** Grado entero dentro del signo, 0–29. */
  readonly degree: number;
  /** Minuto de arco, 0–59. */
  readonly minute: number;
}

/** Un astro situado en la carta. */
export interface BodyPosition extends ZodiacPosition {
  readonly key: BodyKey;
  readonly name: string;
  readonly glyph: string;
  readonly signName: string;
  readonly signGlyph: string;
  readonly element: ElementKey;
  readonly modality: ModalityKey;
  readonly house: HouseNumber;
  /** `true` para nodos, Quirón y Lilith: no cuentan en el balance elemental. */
  readonly isExtra: boolean;
}

/** Una de las 12 casas, con su cúspide Placidus real. */
export interface House {
  readonly number: HouseNumber;
  readonly roman: string;
  readonly name: string;
  readonly theme: string;
  /** Longitud eclíptica de la cúspide. */
  readonly cusp: number;
  readonly signIndex: SignIndex;
  readonly signName: string;
  readonly signGlyph: string;
  readonly element: ElementKey;
  /** Astros contenidos, planetas y extras. */
  readonly bodies: readonly BodyPosition[];
}

/** Un aspecto entre dos planetas. */
export interface Aspect {
  readonly type: AspectKey;
  readonly name: string;
  readonly symbol: string;
  readonly a: PlanetKey;
  readonly b: PlanetKey;
  readonly aName: string;
  readonly bName: string;
  /** Separación real menos ángulo exacto. Con signo: negativo = aplicativo. */
  readonly orb: number;
  /** `|orb|`, para ordenar y clasificar. */
  readonly absOrb: number;
  readonly exactness: 'exacto' | 'cerrado' | 'amplio';
  readonly harmonic: boolean;
}

/** Reparto de un elemento o modalidad, ya ponderado. */
export interface Distribution<K extends string> {
  readonly key: K;
  readonly name: string;
  /** Puntos ponderados: Sol, Luna y Ascendente valen 2; el resto, 1. */
  readonly count: number;
  /** Porcentaje sobre el total de 14 puntos. */
  readonly pct: number;
  /** Astros que aportan a este grupo. */
  readonly bodies: readonly { key: string; name: string; glyph: string; weight: number }[];
}

/** Uno de los 4 cuadrantes de la carta. */
export interface Quadrant {
  readonly number: 1 | 2 | 3 | 4;
  readonly name: string;
  readonly range: string;
  readonly houses: readonly HouseNumber[];
  /** Conteo clásico: solo los 10 planetas. */
  readonly count: number;
  /** Todos los astros de la zona, planetas y extras. */
  readonly bodies: readonly BodyPosition[];
}

export interface Hemispheres {
  readonly north: readonly BodyPosition[];
  readonly south: readonly BodyPosition[];
  readonly east: readonly BodyPosition[];
  readonly west: readonly BodyPosition[];
}

export interface MoonPhase {
  readonly name: string;
  /** Porcentaje iluminado, 0–100. */
  readonly illumination: number;
  /** `true` si es creciente. */
  readonly waxing: boolean;
}

/**
 * Sistema de casas empleado.
 *
 * Placidus es el estándar profesional, pero es matemáticamente indefinido en
 * latitudes circumpolares (donde algunos grados eclípticos nunca salen ni se
 * ponen). Ahí se cae a Whole Sign, y este campo permite que la UI lo avise.
 */
export type HouseSystem = 'placidus' | 'whole-sign';

/** Latitud a partir de la cual Placidus deja de ser fiable. */
export const CIRCUMPOLAR_LATITUDE = 66.5;

/** La carta natal completa, sin una sola cadena de presentación. */
export interface NatalChart {
  readonly birth: BirthData;
  /** Hora universal del nacimiento, en horas decimales. */
  readonly ut: number;
  /** Día astronómico usado en el cálculo (época 2000-01-00). */
  readonly dayNumber: number;
  /** Oblicuidad de la eclíptica en la fecha, en grados. */
  readonly obliquity: number;
  /** Tiempo sidéreo local en grados. */
  readonly lst: number;

  readonly houseSystem: HouseSystem;
  /** Las 12 cúspides en longitud eclíptica, índice 0 = Casa I. */
  readonly cusps: readonly number[];

  readonly ascendant: ZodiacPosition;
  readonly midheaven: ZodiacPosition;

  /** Los 10 planetas clásicos, en orden Sol → Plutón. */
  readonly planets: readonly BodyPosition[];
  /** Nodos, Quirón y Lilith. */
  readonly extras: readonly BodyPosition[];

  readonly houses: readonly House[];
  readonly aspects: readonly Aspect[];
  readonly elements: readonly Distribution<ElementKey>[];
  readonly modalities: readonly Distribution<ModalityKey>[];
  readonly quadrants: readonly Quadrant[];
  readonly hemispheres: Hemispheres;

  /** Fase lunar en el momento del nacimiento. */
  readonly moonPhase: MoonPhase;

  readonly dominantElement: ElementKey;
  readonly weakestElement: ElementKey;
  readonly dominantModality: ModalityKey;
}
