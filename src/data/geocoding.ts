/**
 * Búsqueda de ciudades vía Open-Meteo.
 *
 * Se eligió esta API sobre Nominatim porque no exige clave, no impone
 * atribución en pantalla, permite uso comercial y —lo decisivo— **devuelve
 * el identificador de zona horaria IANA** de cada resultado. Sin ese dato
 * habría que resolver la zona a partir de las coordenadas, que es un
 * problema aparte y requiere una tabla de polígonos de varios megas.
 *
 * Docs: https://open-meteo.com/en/docs/geocoding-api
 */

import type { Place } from '../astro';

const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

/** Resultado tal como lo devuelve la API. Solo los campos que usamos. */
interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  country_code?: string;
  /** Estado, provincia o región. Clave para desambiguar homónimos. */
  admin1?: string;
  population?: number;
  feature_code?: string;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
}

/** Ciudad encontrada online, con la etiqueta ya compuesta. */
export interface GeocodedPlace extends Place {
  readonly tz: string;
  /** Identificador estable de Open-Meteo, para deduplicar y como key de React. */
  readonly id: number;
  readonly population: number;
  /** `true` si vino de la red y no de la lista local. */
  readonly remote: true;
}

/**
 * Compone un nombre que distinga homónimos.
 *
 * «Oaxaca» devuelve dos ciudades mexicanas distintas: una en el estado de
 * Oaxaca y otra en Guanajuato. Sin la región, el usuario elegiría a ciegas
 * entre dos filas idénticas.
 */
function label(result: GeocodingResult): string {
  const parts = [result.name];

  /*
   * La región se omite solo cuando es *idéntica* al nombre de la ciudad:
   * «Ciudad de México, Ciudad de México, MX» es ruido puro.
   *
   * La comparación tiene que ser de igualdad, no de subcadena. Con subcadena,
   * «Oaxaca» dentro de «Estado de Oaxaca» daría positivo y borraría
   * precisamente la región que distingue las dos ciudades mexicanas
   * homónimas. El resultado sería dos filas idénticas que llevan a cartas
   * natales distintas — el peor fallo posible en este campo.
   */
  const sameAsCity =
    result.admin1 !== undefined &&
    result.admin1.localeCompare(result.name, 'es', { sensitivity: 'base' }) === 0;

  if (result.admin1 && !sameAsCity) parts.push(result.admin1);
  if (result.country_code) parts.push(result.country_code);

  return parts.join(', ');
}

function toPlace(result: GeocodingResult): GeocodedPlace | null {
  // Sin zona horaria no se puede resolver la hora de nacimiento, y una carta
  // con la hora mal es peor que ninguna carta.
  if (!result.timezone) return null;
  if (!Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) return null;

  return {
    name: label(result),
    lat: result.latitude,
    lon: result.longitude,
    tz: result.timezone,
    id: result.id,
    population: result.population ?? 0,
    remote: true,
  };
}

export class GeocodingError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'GeocodingError';
  }
}

/**
 * Busca ciudades por nombre.
 *
 * @param query  Texto escrito por el usuario. Menos de 2 caracteres devuelve
 *               vacío: buscar por una sola letra satura la API sin dar nada útil.
 * @param signal Para cancelar cuando el usuario sigue escribiendo.
 * @throws {GeocodingError} Si la red falla o la respuesta no es válida.
 */
export async function searchOnline(query: string, signal?: AbortSignal): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL(ENDPOINT);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'es');
  url.searchParams.set('format', 'json');

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    // AbortError no es un fallo: es el usuario escribiendo más rápido que
    // la red. Se propaga tal cual para que quien llama lo distinga.
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new GeocodingError('No se pudo conectar con el buscador de ciudades.', error);
  }

  if (!response.ok) {
    throw new GeocodingError(`El buscador de ciudades respondió ${response.status}.`);
  }

  let data: GeocodingResponse;
  try {
    data = (await response.json()) as GeocodingResponse;
  } catch (error) {
    throw new GeocodingError('El buscador de ciudades devolvió una respuesta ilegible.', error);
  }

  return (data.results ?? [])
    .map(toPlace)
    .filter((place): place is GeocodedPlace => place !== null)
    // La API ordena por relevancia, pero ante nombres iguales la ciudad
    // grande es casi siempre la que el usuario busca.
    .sort((a, b) => b.population - a.population);
}

/**
 * Fusiona resultados locales y remotos sin duplicar.
 *
 * Los locales van primero: aparecen sin latencia y sus nombres están
 * curados en español. Un resultado remoto se descarta si coincide en
 * coordenadas con uno local, con tolerancia de ~5 km.
 */
export function mergeResults(
  local: readonly Place[],
  remote: readonly GeocodedPlace[],
  limit: number,
): Place[] {
  const isDuplicate = (candidate: Place) =>
    local.some(
      (city) =>
        Math.abs(city.lat - candidate.lat) < 0.05 && Math.abs(city.lon - candidate.lon) < 0.05,
    );

  return [...local, ...remote.filter((r) => !isDuplicate(r))].slice(0, limit);
}
