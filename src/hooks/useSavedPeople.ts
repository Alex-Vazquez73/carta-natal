import { useCallback, useEffect, useState } from 'react';
import type { Place } from '../astro';

/** Una consulta guardada en el navegador. */
export interface SavedPerson {
  readonly name: string;
  /** `YYYY-MM-DD`, tal cual sale del input. */
  readonly date: string;
  /** `HH:MM`. */
  readonly time: string;
  readonly city: Place;
}

const STORAGE_KEY = 'leu_people';

/** Máximo de consultas guardadas. Al superarlo se descarta la más antigua. */
const MAX_PEOPLE = 8;

/** Identidad de una consulta: dos con los mismos datos son la misma. */
const identity = (p: SavedPerson): string =>
  [p.name.trim().toLowerCase(), p.date, p.time, p.city?.name ?? ''].join('|');

/**
 * Valida una entrada leída de `localStorage`.
 *
 * No es paranoia: el usuario pudo guardar consultas con una versión anterior
 * de la app, o editar el almacenamiento a mano. Una entrada corrupta que
 * llegue a `computeChart` produce una carta con `NaN` por todas partes, y el
 * fallo aparece lejos de su causa.
 */
function isValid(value: unknown): value is SavedPerson {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Record<string, unknown>;

  if (typeof p.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) return false;
  if (typeof p.time !== 'string' || !/^\d{2}:\d{2}$/.test(p.time)) return false;

  const city = p.city as Record<string, unknown> | undefined;
  if (!city || typeof city.name !== 'string') return false;
  if (typeof city.lat !== 'number' || typeof city.lon !== 'number') return false;
  // `tz` puede ser string IANA o número: las consultas anteriores a la
  // migración guardaban un offset fijo y se siguen soportando.
  if (typeof city.tz !== 'string' && typeof city.tz !== 'number') return false;

  return true;
}

function read(): SavedPerson[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValid).slice(0, MAX_PEOPLE);
  } catch {
    // Modo privado de Safari, cuota llena, JSON corrupto. Ninguno de esos
    // casos justifica romper la app: se empieza con la lista vacía.
    return [];
  }
}

function write(people: SavedPerson[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(people));
  } catch {
    // Silencio deliberado: no poder guardar es una degradación aceptable.
  }
}

/**
 * Consultas guardadas, persistidas en `localStorage`.
 *
 * La lectura se hace en un efecto y no en el inicializador de estado porque
 * `localStorage` no existe durante el render del servidor ni en los tests de
 * Node. Es también la razón de que el primer render muestre la lista vacía.
 */
export function useSavedPeople() {
  const [people, setPeople] = useState<SavedPerson[]>([]);

  useEffect(() => {
    setPeople(read());
  }, []);

  /** Guarda una consulta al frente, sin duplicar. */
  const save = useCallback((person: SavedPerson) => {
    setPeople((current) => {
      const next = [person, ...current.filter((p) => identity(p) !== identity(person))].slice(
        0,
        MAX_PEOPLE,
      );
      write(next);
      return next;
    });
  }, []);

  const remove = useCallback((index: number) => {
    setPeople((current) => {
      const next = current.filter((_, i) => i !== index);
      write(next);
      return next;
    });
  }, []);

  return { people, save, remove };
}
