/**
 * Autocompletado de dos capas.
 *
 * Lo que se verifica aquí es la promesa del diseño: lo local aparece de
 * inmediato, lo remoto se suma después, y si la red falla nada se rompe.
 */

/// <reference lib="dom" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CityAutocomplete } from './CityAutocomplete';
import type { Place } from '../astro';

const TROMSO_RESPONSE = {
  results: [
    {
      id: 3133895,
      name: 'Tromsø',
      latitude: 69.6489,
      longitude: 18.95508,
      timezone: 'Europe/Oslo',
      country_code: 'NO',
      admin1: 'Troms',
      population: 52436,
    },
  ],
};

function stubFetch(body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body }),
  );
}

function setup(selected: Place | null = null) {
  const onSelect = vi.fn();
  const onQueryChange = vi.fn();

  function Harness() {
    return (
      <CityAutocomplete
        label="Lugar de nacimiento"
        value={value}
        onQueryChange={(q) => {
          value = q;
          onQueryChange(q);
          rerender();
        }}
        onSelect={onSelect}
        selected={selected}
      />
    );
  }

  let value = '';
  const utils = render(<Harness />);
  const rerender = () => utils.rerender(<Harness />);

  return { onSelect, onQueryChange, user: userEvent.setup() };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('capa local', () => {
  it('muestra resultados locales sin esperar a la red', async () => {
    // fetch que nunca resuelve: si lo local dependiera de la red, este test
    // se colgaría en lugar de pasar.
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    expect(await screen.findByRole('option', { name: /Madrid, ES/ })).toBeInTheDocument();
  });

  it('indica que está buscando sin alterar el nombre del campo', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');

    // Regresión: el indicador «buscando…» estuvo dentro del <label>, lo que
    // convertía el nombre accesible en «Lugar de nacimiento buscando…».
    // El nombre de un campo no debe cambiar según su estado de carga.
    const input = screen.getByLabelText('Lugar de nacimiento');
    expect(input).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('buscando…')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('capa remota', () => {
  it('añade ciudades que no están en la lista local', async () => {
    stubFetch(TROMSO_RESPONSE);
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Tromso');

    expect(await screen.findByRole('option', { name: /Tromsø, Troms, NO/ }, { timeout: 3000 }))
      .toBeInTheDocument();
  });

  it('no consulta la red con un solo carácter', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'M');
    await new Promise((r) => setTimeout(r, 500));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('agrupa las pulsaciones en una sola petición', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({ results: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Tromso');
    await waitFor(() => expect(fetchMock).toHaveBeenCalled(), { timeout: 3000 });

    // Seis pulsaciones, no seis peticiones.
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(2);
  });
});

describe('degradación ante fallos de red', () => {
  it('mantiene los resultados locales si la red falla', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');

    // El aviso aparece, pero Madrid sigue ahí y se puede elegir.
    expect(await screen.findByText(/No se pudo conectar/, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Madrid, ES/ })).toBeInTheDocument();
  });

  it('permite generar la carta sin red usando la lista local', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { user, onSelect } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Madrid, ES', tz: 'Europe/Madrid' }),
    );
  });

  it('avisa cuando no hay ninguna coincidencia', async () => {
    stubFetch({ results: [] });
    const { user } = setup();

    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'zzzzqqq');
    expect(await screen.findByText(/No encontramos esa ciudad/, {}, { timeout: 3000 }))
      .toBeInTheDocument();
  });
});

describe('aviso de latitud polar', () => {
  it('advierte del cambio de sistema de casas', () => {
    setup({ name: 'Tromsø, Troms, NO', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo' });
    // El aviso solo es posible desde que hay búsqueda libre: la lista local
    // no llega a los 53° de latitud.
    expect(screen.getByText(/Placidus no está definido/)).toBeInTheDocument();
  });

  it('no advierte en latitudes normales', () => {
    setup({ name: 'Madrid, ES', lat: 40.42, lon: -3.7, tz: 'Europe/Madrid' });
    expect(screen.queryByText(/Placidus no está definido/)).not.toBeInTheDocument();
  });

  it('muestra coordenadas y zona horaria de la ciudad elegida', () => {
    setup({ name: 'Madrid, ES', lat: 40.42, lon: -3.7, tz: 'Europe/Madrid' });
    expect(screen.getByText(/40\.42° N, 3\.70° O · Europe\/Madrid/)).toBeInTheDocument();
  });
});
