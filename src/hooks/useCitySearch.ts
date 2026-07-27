import { useCallback, useEffect, useRef, useState } from 'react';

import type { Place } from '../astro';
import { MAX_SUGGESTIONS, searchCities } from '../data/cities';
import { GeocodingError, mergeResults, searchOnline } from '../data/geocoding';

/** Espera antes de consultar la API, en milisegundos. */
const DEBOUNCE_MS = 320;

export interface CitySearchState {
  readonly results: readonly Place[];
  /** `true` mientras hay una petición en vuelo. */
  readonly loading: boolean;
  /** Mensaje si la búsqueda online falló. Los resultados locales siguen ahí. */
  readonly error: string | null;
}

/**
 * Búsqueda de ciudades en dos capas.
 *
 * La lista local responde de forma síncrona, en el mismo fotograma en que el
 * usuario teclea. La búsqueda online se dispara en paralelo con retardo y va
 * añadiendo resultados debajo. La consecuencia práctica: escribir «Madrid»
 * muestra Madrid al instante, y quien escriba «Oaxaca» —que no está en la
 * lista— la ve aparecer un momento después.
 *
 * Si la red falla, los resultados locales se mantienen y el error se reporta
 * sin bloquear nada. Una app que calcula en el cliente no debería dejar de
 * funcionar porque un buscador de ciudades esté caído.
 */
export function useCitySearch(): CitySearchState & { search: (query: string) => void; reset: () => void } {
  const [results, setResults] = useState<readonly Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const abortRef = useRef<AbortController>();
  // Descarta respuestas de peticiones que ya no corresponden a lo escrito:
  // sin esto, una respuesta lenta de «Mad» puede pisar a la de «Madrid».
  const queryRef = useRef('');

  const cancelPending = useCallback(() => {
    clearTimeout(timerRef.current);
    abortRef.current?.abort();
  }, []);

  const search = useCallback(
    (query: string) => {
      cancelPending();
      queryRef.current = query;

      const local = searchCities(query);
      setResults(local);
      setError(null);

      if (query.trim().length < 2) {
        setLoading(false);
        return;
      }

      setLoading(true);
      timerRef.current = setTimeout(() => {
        const controller = new AbortController();
        abortRef.current = controller;

        searchOnline(query, controller.signal)
          .then((remote) => {
            if (queryRef.current !== query) return;
            setResults(mergeResults(local, remote, MAX_SUGGESTIONS));
            setLoading(false);
          })
          .catch((e: unknown) => {
            if (e instanceof DOMException && e.name === 'AbortError') return;
            if (queryRef.current !== query) return;
            setError(
              e instanceof GeocodingError
                ? e.message
                : 'No se pudo buscar en línea. Sigues teniendo la lista local.',
            );
            setLoading(false);
          });
      }, DEBOUNCE_MS);
    },
    [cancelPending],
  );

  const reset = useCallback(() => {
    cancelPending();
    queryRef.current = '';
    setResults([]);
    setLoading(false);
    setError(null);
  }, [cancelPending]);

  // Cancela lo que quede en vuelo al desmontar, para no llamar a setState
  // sobre un componente que ya no existe.
  useEffect(() => cancelPending, [cancelPending]);

  return { results, loading, error, search, reset };
}
