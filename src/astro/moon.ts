/**
 * Fase lunar.
 *
 * La fase depende únicamente de la elongación Luna − Sol, así que se calcula
 * a partir de las longitudes ya obtenidas, sin geometría adicional.
 */

import { MOON_PHASES, SIGNS } from './constants';
import { computePositions } from './ephemeris';
import { cosDeg, norm } from './math';
import { dayNumber } from './time';
import type { MoonPhase, SignIndex } from './types';

/**
 * Nombre, iluminación y sentido de la fase para una elongación dada.
 *
 * @param elongation Luna − Sol en grados. Se normaliza internamente.
 */
export function phaseInfo(elongation: number): MoonPhase {
  const e = norm(elongation);

  let name = 'Luna nueva';
  for (const phase of MOON_PHASES) {
    if (e <= phase.max) {
      name = phase.name;
      break;
    }
  }

  return {
    name,
    // Fracción iluminada del disco: (1 − cos φ) / 2.
    illumination: Math.round(((1 - cosDeg(e)) / 2) * 100),
    waxing: e < 180,
  };
}

export interface MoonToday extends MoonPhase {
  readonly signIndex: SignIndex;
  readonly signName: string;
  readonly signGlyph: string;
}

/**
 * Fase y signo lunar de hoy, para el badge de la pantalla de bienvenida.
 *
 * Se evalúa a las 12:00 UTC del día actual, no al instante presente: la fase
 * mostrada debe ser estable durante toda la jornada, no cambiar mientras el
 * usuario mira la pantalla.
 */
export function moonToday(now: Date = new Date()): MoonToday {
  const noonUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0),
  );
  const { lon } = computePositions(noonUtc, dayNumber(noonUtc));
  const phase = phaseInfo(lon.moon - lon.sun);

  const signIndex = Math.floor(norm(lon.moon) / 30) as SignIndex;
  const sign = SIGNS[signIndex]!;

  return {
    ...phase,
    signIndex,
    signName: sign.name,
    signGlyph: sign.glyph,
  };
}
