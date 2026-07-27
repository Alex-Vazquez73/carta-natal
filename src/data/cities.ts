import type { Place } from '../astro';

/**
 * Ciudades incluidas en el bundle.
 *
 * Responden al instante y sin red, que es lo que hace que el autocompletado
 * se sienta inmediato. La búsqueda online (Open-Meteo) las complementa: si el
 * usuario escribe algo que no está aquí, se consulta la API.
 *
 * Todas están por debajo de 53° de latitud, así que Placidus siempre está
 * definido para ellas. El geocoding libre sí puede devolver coordenadas
 * árticas, y para eso existe la caída a Whole Sign en `houses.ts`.
 *
 * Extraídas del prototipo. La zona horaria es un identificador IANA, no un
 * offset: es lo que permite resolver el horario de verano histórico.
 */
export const CITIES: readonly Place[] = [
  { name: 'Ciudad de México, MX', lat: 19.43, lon: -99.13, tz: 'America/Mexico_City' },
  { name: 'Guadalajara, MX', lat: 20.67, lon: -103.35, tz: 'America/Mexico_City' },
  { name: 'Monterrey, MX', lat: 25.67, lon: -100.32, tz: 'America/Monterrey' },
  { name: 'Tijuana, MX', lat: 32.51, lon: -117.04, tz: 'America/Tijuana' },
  { name: 'Cancún, MX', lat: 21.16, lon: -86.85, tz: 'America/Cancun' },
  { name: 'Mérida, MX', lat: 20.97, lon: -89.62, tz: 'America/Merida' },
  { name: 'Puebla, MX', lat: 19.04, lon: -98.20, tz: 'America/Mexico_City' },
  { name: 'Querétaro, MX', lat: 20.59, lon: -100.39, tz: 'America/Mexico_City' },
  { name: 'Bogotá, CO', lat: 4.71, lon: -74.07, tz: 'America/Bogota' },
  { name: 'Medellín, CO', lat: 6.24, lon: -75.58, tz: 'America/Bogota' },
  { name: 'Cali, CO', lat: 3.45, lon: -76.53, tz: 'America/Bogota' },
  { name: 'Lima, PE', lat: -12.04, lon: -77.04, tz: 'America/Lima' },
  { name: 'Santiago, CL', lat: -33.45, lon: -70.66, tz: 'America/Santiago' },
  { name: 'Buenos Aires, AR', lat: -34.60, lon: -58.38, tz: 'America/Argentina/Buenos_Aires' },
  { name: 'Córdoba, AR', lat: -31.42, lon: -64.18, tz: 'America/Argentina/Cordoba' },
  { name: 'Montevideo, UY', lat: -34.90, lon: -56.16, tz: 'America/Montevideo' },
  { name: 'Caracas, VE', lat: 10.48, lon: -66.90, tz: 'America/Caracas' },
  { name: 'Quito, EC', lat: -0.18, lon: -78.47, tz: 'America/Guayaquil' },
  { name: 'Guayaquil, EC', lat: -2.17, lon: -79.92, tz: 'America/Guayaquil' },
  { name: 'La Paz, BO', lat: -16.50, lon: -68.15, tz: 'America/La_Paz' },
  { name: 'Asunción, PY', lat: -25.30, lon: -57.63, tz: 'America/Asuncion' },
  { name: 'San José, CR', lat: 9.93, lon: -84.08, tz: 'America/Costa_Rica' },
  { name: 'Ciudad de Guatemala, GT', lat: 14.63, lon: -90.51, tz: 'America/Guatemala' },
  { name: 'San Salvador, SV', lat: 13.69, lon: -89.22, tz: 'America/El_Salvador' },
  { name: 'Tegucigalpa, HN', lat: 14.07, lon: -87.19, tz: 'America/Tegucigalpa' },
  { name: 'Managua, NI', lat: 12.11, lon: -86.24, tz: 'America/Managua' },
  { name: 'Panamá, PA', lat: 8.98, lon: -79.52, tz: 'America/Panama' },
  { name: 'La Habana, CU', lat: 23.11, lon: -82.37, tz: 'America/Havana' },
  { name: 'Santo Domingo, DO', lat: 18.48, lon: -69.93, tz: 'America/Santo_Domingo' },
  { name: 'San Juan, PR', lat: 18.47, lon: -66.11, tz: 'America/Puerto_Rico' },
  { name: 'Madrid, ES', lat: 40.42, lon: -3.70, tz: 'Europe/Madrid' },
  { name: 'Barcelona, ES', lat: 41.39, lon: 2.17, tz: 'Europe/Madrid' },
  { name: 'Sevilla, ES', lat: 37.39, lon: -5.99, tz: 'Europe/Madrid' },
  { name: 'Valencia, ES', lat: 39.47, lon: -0.38, tz: 'Europe/Madrid' },
  { name: 'Bilbao, ES', lat: 43.26, lon: -2.93, tz: 'Europe/Madrid' },
  { name: 'Nueva York, US', lat: 40.71, lon: -74.01, tz: 'America/New_York' },
  { name: 'Los Ángeles, US', lat: 34.05, lon: -118.24, tz: 'America/Los_Angeles' },
  { name: 'Miami, US', lat: 25.76, lon: -80.19, tz: 'America/New_York' },
  { name: 'Chicago, US', lat: 41.88, lon: -87.63, tz: 'America/Chicago' },
  { name: 'Houston, US', lat: 29.76, lon: -95.37, tz: 'America/Chicago' },
  { name: 'Toronto, CA', lat: 43.65, lon: -79.38, tz: 'America/Toronto' },
  { name: 'Londres, GB', lat: 51.51, lon: -0.13, tz: 'Europe/London' },
  { name: 'París, FR', lat: 48.86, lon: 2.35, tz: 'Europe/Paris' },
  { name: 'Berlín, DE', lat: 52.52, lon: 13.40, tz: 'Europe/Berlin' },
  { name: 'Roma, IT', lat: 41.90, lon: 12.50, tz: 'Europe/Rome' },
  { name: 'Lisboa, PT', lat: 38.72, lon: -9.14, tz: 'Europe/Lisbon' },
  { name: 'Ámsterdam, NL', lat: 52.37, lon: 4.90, tz: 'Europe/Amsterdam' },
  { name: 'Tokio, JP', lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo' },
  { name: 'Sídney, AU', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' },
] as const;

/**
 * Quita acentos y pasa a minúscula, para buscar sin diacríticos.
 *
 * `NFD` descompone «é» en «e» + acento combinante, y el rango U+0300–U+036F
 * elimina todos los combinantes. Así «mexico» encuentra «México».
 */
export const normalizeQuery = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Número máximo de sugerencias mostradas a la vez. */
export const MAX_SUGGESTIONS = 6;

/**
 * Busca en la lista local. Coincide por subcadena en cualquier posición, así
 * que «mexico» encuentra «Ciudad de México, MX».
 */
export function searchCities(query: string): Place[] {
  const q = normalizeQuery(query);
  if (q.length < 1) return [];

  return CITIES.filter((city) => normalizeQuery(city.name).includes(q)).slice(0, MAX_SUGGESTIONS);
}
