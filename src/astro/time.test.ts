/**
 * Resolución de hora local a UTC.
 *
 * Esto es lo que más silenciosamente puede arruinar una carta: una hora mal
 * resuelta mueve el Ascendente ~15° por hora de error, o sea medio signo.
 * Y el horario de verano histórico es exactamente el tipo de detalle que
 * una implementación ingenua se salta.
 */

import { describe, expect, it } from 'vitest';
import {
  birthUt,
  dayNumberFromParts,
  localToUtcMs,
  localToUtcOffsetMs,
  utcOffsetHours,
} from './time';

describe('utcOffsetHours', () => {
  it('resuelve el offset estándar de Ciudad de México', () => {
    // 15 de enero de 2023, sin horario de verano (México lo abolió en 2022): UTC−6.
    expect(utcOffsetHours(Date.UTC(2023, 0, 15, 18), 'America/Mexico_City')).toBe(-6);
  });

  it('aplica el horario de verano de Madrid en julio', () => {
    expect(utcOffsetHours(Date.UTC(2023, 6, 15, 12), 'Europe/Madrid')).toBe(2);
  });

  it('aplica el horario estándar de Madrid en enero', () => {
    expect(utcOffsetHours(Date.UTC(2023, 0, 15, 12), 'Europe/Madrid')).toBe(1);
  });

  it('invierte el horario de verano en el hemisferio sur', () => {
    // En Santiago, enero es verano: el reloj se adelanta, el offset sube.
    const enero = utcOffsetHours(Date.UTC(2023, 0, 15, 12), 'America/Santiago');
    const julio = utcOffsetHours(Date.UTC(2023, 6, 15, 12), 'America/Santiago');
    expect(enero).toBeGreaterThan(julio);
  });

  it('es el inverso exacto de localToUtcOffsetMs', () => {
    // Documenta la trampa de signo que este API tiene por dentro.
    const ms = Date.UTC(2023, 0, 15, 18);
    expect(utcOffsetHours(ms, 'America/Mexico_City')).toBe(
      -localToUtcOffsetMs(ms, 'America/Mexico_City') / 3_600_000,
    );
  });
});

describe('horario de verano histórico', () => {
  it('respeta el DST mexicano anterior a su abolición en 2022', () => {
    // Julio de 2010: México aún observaba horario de verano, UTC−5.
    expect(utcOffsetHours(Date.UTC(2010, 6, 15, 18), 'America/Mexico_City')).toBe(-5);

    // Julio de 2023: ya abolido, UTC−6.
    expect(utcOffsetHours(Date.UTC(2023, 6, 15, 18), 'America/Mexico_City')).toBe(-6);
  });

  it('un nacimiento idéntico en 2010 y 2023 da UT distinto', () => {
    // Mismo reloj de pared, misma ciudad, distinto instante real. Si esto
    // no se cumple, el Ascendente de todos los nacimientos mexicanos en
    // verano anteriores a 2022 sale mal.
    const ut2010 = birthUt(2010, 7, 15, 8, 30, 'America/Mexico_City');
    const ut2023 = birthUt(2023, 7, 15, 8, 30, 'America/Mexico_City');
    expect(ut2023 - ut2010).toBeCloseTo(1, 6);
  });
});

describe('localToUtcMs', () => {
  it('convierte una hora local a su instante UTC', () => {
    // 08:30 en Ciudad de México en enero (UTC−6) = 14:30 UTC.
    const ms = localToUtcMs(2023, 1, 15, 8, 30, 'America/Mexico_City');
    expect(new Date(ms).toISOString()).toBe('2023-01-15T14:30:00.000Z');
  });

  it('converge cerca de una transición de horario de verano', () => {
    // Madrid adelanta el reloj el último domingo de marzo de 2023 (día 26).
    const ms = localToUtcMs(2023, 3, 26, 12, 0, 'Europe/Madrid');
    expect(new Date(ms).toISOString()).toBe('2023-03-26T10:00:00.000Z');
  });
});

describe('birthUt', () => {
  it('devuelve horas fuera de [0,24) cuando el nacimiento cruza la medianoche UTC', () => {
    // 23:00 en Ciudad de México es 05:00 UTC del día siguiente: UT = 29.
    // No es un bug: dayNumberFromParts lo absorbe como fracción de día.
    const ut = birthUt(2023, 1, 15, 23, 0, 'America/Mexico_City');
    expect(ut).toBeCloseTo(29, 6);
  });

  it('acepta offsets numéricos por compatibilidad con consultas guardadas antiguas', () => {
    expect(birthUt(2023, 1, 15, 8, 30, -6)).toBeCloseTo(14.5, 6);
  });
});

describe('dayNumberFromParts', () => {
  it('vale 0 en la época 2000-01-00 00:00 UT', () => {
    // La época de Schlyter es "1999-12-31 00:00 UT", que su fórmula expresa
    // como día 0 del año 2000.
    expect(dayNumberFromParts(2000, 1, 0, 0)).toBe(0);
  });

  it('avanza exactamente un día por día', () => {
    const a = dayNumberFromParts(1990, 3, 14, 0);
    const b = dayNumberFromParts(1990, 3, 15, 0);
    expect(b - a).toBe(1);
  });

  it('cuenta correctamente a través de un año bisiesto', () => {
    const feb28 = dayNumberFromParts(2024, 2, 28, 0);
    const mar1 = dayNumberFromParts(2024, 3, 1, 0);
    expect(mar1 - feb28).toBe(2); // 29 de febrero existe
  });

  it('trata la hora como fracción de día', () => {
    const medianoche = dayNumberFromParts(2000, 6, 15, 0);
    const mediodia = dayNumberFromParts(2000, 6, 15, 12);
    expect(mediodia - medianoche).toBeCloseTo(0.5, 10);
  });
});
