/**
 * Clima astrológico: tránsitos de los próximos 7 días.
 *
 * Dos decisiones heredadas del prototipo, ambas deliberadas:
 *
 * 1. Las posiciones se calculan a las **12:00 UTC** de cada día, no en
 *    continuo. Un signo lunar que cambia a media tarde se atribuye al día
 *    entero.
 * 2. Las casas se asignan por **signo completo**, no por Placidus. La pantalla
 *    se presenta como guía simbólica, y recalcular cúspides para cada día no
 *    aportaría precisión real a un dato que ya es aproximado por (1).
 */

import { HOUSES, ROMAN, SIGNS, WEEKDAYS, MONTHS } from './constants';
import { computePositions } from './ephemeris';
import { houseOfSign } from './houses';
import { norm } from './math';
import { phaseInfo } from './moon';
import { dayNumber } from './time';
import type { HouseNumber, MoonPhase, NatalChart, SignIndex } from './types';

export interface WeatherDay {
  /** «Hoy» para el primer día, si no el nombre del día de la semana. */
  readonly label: string;
  /** Fecha corta: «27 jul». */
  readonly dateLabel: string;
  readonly moonSignIndex: SignIndex;
  readonly moonSignName: string;
  readonly moonSignGlyph: string;
  readonly moonElement: string;
  readonly phase: MoonPhase;
  /** Casa natal activada, si hay carta. */
  readonly house: HouseNumber | null;
  readonly houseName: string | null;
  readonly houseRoman: string | null;
}

export type WeatherEventKind =
  | 'moon-ingress'
  | 'new-moon'
  | 'full-moon'
  | 'planet-ingress';

export interface WeatherEvent {
  readonly kind: WeatherEventKind;
  readonly title: string;
  readonly text: string;
  readonly dayLabel: string;
  readonly dateLabel: string;
}

export interface Weather {
  readonly days: readonly WeatherDay[];
  readonly events: readonly WeatherEvent[];
  readonly today: WeatherDay;
}

/** Planetas rápidos cuyo cambio de signo merece ser un evento. */
const FAST_BODIES = [
  ['sun', 'El Sol'],
  ['mercury', 'Mercurio'],
  ['venus', 'Venus'],
  ['mars', 'Marte'],
] as const;

/**
 * Clima astrológico de los próximos 7 días.
 *
 * @param chart Carta natal, para relacionar los tránsitos con las casas
 *              propias. Si es `null`, los días se calculan igual pero sin
 *              referencia personal.
 * @param now   Instante de referencia. Parametrizado para poder testearlo.
 */
export function computeWeather(chart: NatalChart | null, now: Date = new Date()): Weather {
  const days: WeatherDay[] = [];
  const events: WeatherEvent[] = [];

  const ascSignIndex = chart?.ascendant.signIndex ?? null;

  let previousMoonSign: number | null = null;
  let previousFast: Record<string, number> | null = null;

  for (let i = 0; i < 7; i++) {
    const utcNoon = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i, 12, 0, 0),
    );
    const { lon } = computePositions(utcNoon, dayNumber(utcNoon));

    const moonSignIndex = Math.floor(norm(lon.moon) / 30) as SignIndex;
    const sign = SIGNS[moonSignIndex]!;
    const phase = phaseInfo(lon.moon - lon.sun);

    // Fecha en hora local del usuario, para que «Hoy» y los nombres de día
    // coincidan con su calendario aunque el cálculo sea en UTC.
    const local = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const label = i === 0 ? 'Hoy' : capitalize(WEEKDAYS[local.getDay()]!);
    const dateLabel = `${local.getDate()} ${MONTHS[local.getMonth()]!.slice(0, 3)}`;

    const house = ascSignIndex !== null ? houseOfSign(moonSignIndex, ascSignIndex) : null;

    const day: WeatherDay = {
      label,
      dateLabel,
      moonSignIndex,
      moonSignName: sign.name,
      moonSignGlyph: sign.glyph,
      moonElement: sign.element,
      phase,
      house,
      houseName: house ? HOUSES[house - 1]!.name : null,
      houseRoman: house ? ROMAN[house - 1]! : null,
    };
    days.push(day);

    // ── Eventos ──────────────────────────────────────────────
    const firstKeyword = sign.keywords.split(',')[0]!;

    if (previousMoonSign !== null && moonSignIndex !== previousMoonSign) {
      events.push({
        kind: 'moon-ingress',
        title: `La Luna entra en ${sign.name}`,
        text:
          `Comienza un ciclo emocional teñido de ${firstKeyword}.` +
          (house ? ` Ilumina tu Casa ${ROMAN[house - 1]} (${HOUSES[house - 1]!.name.toLowerCase()}).` : ''),
        dayLabel: label,
        dateLabel,
      });
    }
    previousMoonSign = moonSignIndex;

    if (phase.name === 'Luna nueva' && !events.some((e) => e.kind === 'new-moon')) {
      events.push({
        kind: 'new-moon',
        title: `Luna nueva en ${sign.name}`,
        text: 'Momento de sembrar intenciones y comenzar de nuevo.',
        dayLabel: label,
        dateLabel,
      });
    }

    if (phase.name === 'Luna llena' && !events.some((e) => e.kind === 'full-moon')) {
      events.push({
        kind: 'full-moon',
        title: `Luna llena en ${sign.name}`,
        text: 'Culminación, claridad y cosecha emocional.',
        dayLabel: label,
        dateLabel,
      });
    }

    const currentFast: Record<string, number> = {
      sun: Math.floor(norm(lon.sun) / 30),
      mercury: Math.floor(norm(lon.mercury) / 30),
      venus: Math.floor(norm(lon.venus) / 30),
      mars: Math.floor(norm(lon.mars) / 30),
    };

    if (previousFast !== null) {
      for (const [key, name] of FAST_BODIES) {
        const current = currentFast[key]!;
        if (current !== previousFast[key] && !events.some((e) => e.title.startsWith(name))) {
          events.push({
            kind: 'planet-ingress',
            title: `${name} entra en ${SIGNS[current]!.name}`,
            text:
              key === 'sun'
                ? 'Un nuevo capítulo estacional comienza.'
                : 'Un giro en cómo se vive esta energía durante las próximas semanas.',
            dayLabel: label,
            dateLabel,
          });
        }
      }
    }
    previousFast = currentFast;
  }

  return { days, events, today: days[0]! };
}

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
