/**
 * Cliente de geocoding.
 *
 * Se testea con `fetch` simulado: los tests no deben depender de que
 * Open-Meteo esté en pie ni de tener red. Lo que se verifica es el
 * comportamiento ante lo que la API puede devolver, incluyendo lo feo.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { GeocodingError, mergeResults, searchOnline, type GeocodedPlace } from './geocoding';
import type { Place } from '../astro';

/** Respuesta real de la API para «Oaxaca», recortada a lo que usamos. */
const OAXACA_RESPONSE = {
  results: [
    {
      id: 3522507,
      name: 'Oaxaca',
      latitude: 17.06025,
      longitude: -96.72544,
      timezone: 'America/Mexico_City',
      country_code: 'MX',
      country: 'México',
      admin1: 'Estado de Oaxaca',
      population: 255029,
    },
    {
      id: 8894621,
      name: 'Oaxaca',
      latitude: 20.96444,
      longitude: -100.83556,
      timezone: 'America/Mexico_City',
      country_code: 'MX',
      country: 'México',
      admin1: 'Estado de Guanajuato',
      population: 38,
    },
  ],
};

function mockFetch(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const response = {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  };
  return vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('searchOnline', () => {
  it('no consulta la API con menos de dos caracteres', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await searchOnline('a')).toEqual([]);
    expect(await searchOnline(' ')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('convierte los resultados a Place con zona IANA', async () => {
    mockFetch(OAXACA_RESPONSE);
    const results = await searchOnline('Oaxaca');

    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      lat: 17.06025,
      lon: -96.72544,
      tz: 'America/Mexico_City',
    });
  });

  it('desambigua homónimos con la región', async () => {
    mockFetch(OAXACA_RESPONSE);
    const results = await searchOnline('Oaxaca');

    // Sin la región, el usuario vería dos filas idénticas que llevan a
    // cartas distintas.
    expect(results[0]!.name).toBe('Oaxaca, Estado de Oaxaca, MX');
    expect(results[1]!.name).toBe('Oaxaca, Estado de Guanajuato, MX');
  });

  it('conserva la región aunque contenga el nombre de la ciudad', async () => {
    // Regresión: un heurístico de subcadena borraba «Estado de Oaxaca» por
    // contener «Oaxaca», dejando dos filas idénticas que llevan a cartas
    // distintas. La comparación debe ser de igualdad, no de inclusión.
    mockFetch(OAXACA_RESPONSE);
    const results = await searchOnline('Oaxaca');

    expect(results[0]!.name).toContain('Estado de Oaxaca');
    expect(results[0]!.name).not.toBe(results[1]!.name);
  });

  it('omite la región cuando repite el nombre de la ciudad', async () => {
    mockFetch({
      results: [
        {
          id: 1,
          name: 'Ciudad de México',
          latitude: 19.43,
          longitude: -99.13,
          timezone: 'America/Mexico_City',
          country_code: 'MX',
          admin1: 'Ciudad de México',
          population: 12294193,
        },
      ],
    });

    const results = await searchOnline('Ciudad de México');
    expect(results[0]!.name).toBe('Ciudad de México, MX');
  });

  it('ordena por población descendente', async () => {
    mockFetch(OAXACA_RESPONSE);
    const results = await searchOnline('Oaxaca');
    expect(results[0]!.population).toBeGreaterThan(results[1]!.population);
  });

  it('descarta resultados sin zona horaria', async () => {
    // Una carta con la hora mal resuelta es peor que ninguna carta.
    mockFetch({
      results: [
        { id: 1, name: 'Sin zona', latitude: 10, longitude: 10, country_code: 'XX' },
        { ...OAXACA_RESPONSE.results[0] },
      ],
    });

    const results = await searchOnline('algo');
    expect(results).toHaveLength(1);
    expect(results[0]!.tz).toBe('America/Mexico_City');
  });

  it('descarta coordenadas no numéricas', async () => {
    mockFetch({
      results: [
        { id: 1, name: 'Rota', latitude: null, longitude: 5, timezone: 'UTC' },
      ],
    });
    expect(await searchOnline('rota')).toEqual([]);
  });

  it('devuelve lista vacía cuando la API no trae resultados', async () => {
    mockFetch({});
    expect(await searchOnline('zzzzzz')).toEqual([]);
  });

  it('lanza GeocodingError si la respuesta no es correcta', async () => {
    mockFetch({}, { ok: false, status: 503 });
    await expect(searchOnline('Madrid')).rejects.toBeInstanceOf(GeocodingError);
  });

  it('lanza GeocodingError si la red falla', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(searchOnline('Madrid')).rejects.toBeInstanceOf(GeocodingError);
  });

  it('propaga AbortError sin envolverlo', async () => {
    // Cancelar no es un fallo: es el usuario escribiendo más rápido que la red.
    const abortError = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(searchOnline('Madrid')).rejects.toBe(abortError);
  });

  it('pide los parámetros correctos', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);

    await searchOnline('Madrid');

    const url = fetchMock.mock.calls[0]![0] as URL;
    expect(url.searchParams.get('name')).toBe('Madrid');
    expect(url.searchParams.get('language')).toBe('es');
    expect(url.searchParams.get('format')).toBe('json');
  });
});

describe('mergeResults', () => {
  const local: Place[] = [
    { name: 'Madrid, ES', lat: 40.42, lon: -3.7, tz: 'Europe/Madrid' },
  ];

  const remoteMadrid: GeocodedPlace = {
    name: 'Madrid, Comunidad de Madrid, ES',
    lat: 40.4165,
    lon: -3.70256,
    tz: 'Europe/Madrid',
    id: 1,
    population: 3255944,
    remote: true,
  };

  const remoteOaxaca: GeocodedPlace = {
    name: 'Oaxaca, Estado de Oaxaca, MX',
    lat: 17.06,
    lon: -96.73,
    tz: 'America/Mexico_City',
    id: 2,
    population: 255029,
    remote: true,
  };

  it('pone los locales primero', () => {
    const merged = mergeResults(local, [remoteOaxaca], 6);
    expect(merged[0]!.name).toBe('Madrid, ES');
  });

  it('descarta el remoto que duplica a un local por coordenadas', () => {
    // Open-Meteo devuelve Madrid con coordenadas casi idénticas a las
    // nuestras; mostrar las dos filas confundiría.
    const merged = mergeResults(local, [remoteMadrid, remoteOaxaca], 6);
    expect(merged).toHaveLength(2);
    expect(merged.map((p) => p.name)).not.toContain(remoteMadrid.name);
  });

  it('conserva ciudades remotas lejanas', () => {
    const merged = mergeResults(local, [remoteOaxaca], 6);
    expect(merged.map((p) => p.name)).toContain(remoteOaxaca.name);
  });

  it('respeta el límite', () => {
    const many: GeocodedPlace[] = Array.from({ length: 20 }, (_, i) => ({
      ...remoteOaxaca,
      id: i + 10,
      name: `Ciudad ${i}`,
      lat: i,
      lon: i,
    }));
    expect(mergeResults(local, many, 6)).toHaveLength(6);
  });
});
