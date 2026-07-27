/**
 * Tiempo: zonas horarias IANA y día astronómico.
 *
 * Sin librería de tzdata. `Intl.DateTimeFormat` ya trae la base de datos
 * completa en el navegador, incluido el horario de verano histórico — que
 * importa: México observó DST hasta 2022, España cambió de huso en 1940,
 * y un nacimiento mal resuelto mueve el Ascendente varios grados.
 */

/**
 * Cuánto hay que **sumar a la hora local** para obtener UTC, en milisegundos.
 *
 * ⚠️ Ojo al signo: es el **inverso** del offset convencional. Ciudad de México
 * es UTC−6, y esta función devuelve `+6h`. Está así porque es la forma en que
 * la usa `localToUtcMs`, que es su único consumidor real. Si lo que buscas es
 * el offset tal como lo escribe la gente (−6), usa `utcOffsetHours`.
 *
 * Truco de implementación: formatear el instante UTC *en* la zona destino y
 * reinterpretar el resultado como si fuera UTC. La diferencia entre ambos es
 * el desfase.
 *
 * @param utcMs    Instante en milisegundos desde epoch.
 * @param timeZone Identificador IANA, p. ej. `'America/Mexico_City'`.
 */
export function localToUtcOffsetMs(utcMs: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts: Record<string, number> = {};
  for (const part of dtf.formatToParts(new Date(utcMs))) {
    if (part.type !== 'literal') parts[part.type] = parseInt(part.value, 10);
  }

  const asUtc = Date.UTC(
    parts.year ?? 1970,
    (parts.month ?? 1) - 1,
    parts.day ?? 1,
    // `hourCycle: 'h23'` puede devolver 24 en la medianoche de algunos locales.
    parts.hour === 24 ? 0 : (parts.hour ?? 0),
    parts.minute ?? 0,
    parts.second ?? 0,
  );

  return utcMs - asUtc;
}

/**
 * Offset UTC de una zona en un instante dado, con el signo convencional:
 * −6 para Ciudad de México, +2 para Madrid en verano.
 *
 * Es la lectura humana de `localToUtcOffsetMs`. Existe para que el código de
 * la UI y los tests no tengan que razonar sobre el signo invertido.
 */
export function utcOffsetHours(utcMs: number, timeZone: string): number {
  return -localToUtcOffsetMs(utcMs, timeZone) / 3_600_000;
}

/**
 * Convierte una hora local de una zona IANA al instante UTC correspondiente.
 *
 * Itera dos veces porque el offset depende del instante que estamos buscando:
 * la primera pasada usa una estimación, la segunda converge. Dos pasadas bastan
 * salvo en el salto de DST, donde una hora local puede no existir o existir dos
 * veces; en ese caso se devuelve una de las dos, que es el comportamiento
 * estándar y el del prototipo.
 *
 * @param month 1–12, no el 0–11 de `Date`.
 */
export function localToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const naive = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = naive;
  for (let i = 0; i < 2; i++) {
    guess = naive + localToUtcOffsetMs(guess, timeZone);
  }
  return guess;
}

/**
 * Día astronómico con época 2000-01-00 00:00 UT (el «day number» de Schlyter).
 *
 * Es la variable de la que dependen todos los elementos orbitales. La fórmula
 * de división entera es exacta para el calendario gregoriano y evita depender
 * de la aritmética de `Date` en fechas antiguas.
 *
 * @param month 1–12.
 * @param ut    Hora universal en horas decimales.
 */
export function dayNumberFromParts(
  year: number,
  month: number,
  day: number,
  ut: number,
): number {
  return (
    367 * year -
    Math.floor((7 * (year + Math.floor((month + 9) / 12))) / 4) +
    Math.floor((275 * month) / 9) +
    day -
    730530 +
    ut / 24
  );
}

/** Día astronómico de un `Date`, leído en UTC. */
export function dayNumber(date: Date): number {
  const ut = date.getUTCHours() + date.getUTCMinutes() / 60;
  return dayNumberFromParts(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    ut,
  );
}

/**
 * Hora universal del nacimiento, en horas decimales desde la medianoche UTC
 * del día civil de nacimiento.
 *
 * Puede quedar fuera de [0, 24): un nacimiento a las 23:00 en Ciudad de México
 * ocurre a las 05:00 UTC del día siguiente, y devuelve 29. Es correcto y
 * `dayNumberFromParts` lo absorbe sin problema.
 *
 * Acepta `tz` numérico por compatibilidad con las consultas guardadas antes de
 * la migración a IANA: en ese caso es un offset fijo, sin horario de verano.
 */
export function birthUt(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  tz: string | number,
): number {
  if (typeof tz === 'string') {
    const utcMs = localToUtcMs(year, month, day, hour, minute, tz);
    return (utcMs - Date.UTC(year, month - 1, day, 0, 0, 0)) / 3_600_000;
  }
  return hour + minute / 60 - (tz || 0);
}
