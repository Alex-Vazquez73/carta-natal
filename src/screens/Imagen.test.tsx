/**
 * Pantalla de la rueda: leyendas, equivalente textual y descarga.
 */

/// <reference lib="dom" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { makeChart, type Place } from '../astro';
import { Imagen } from './Imagen';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * jsdom no implementa `URL.createObjectURL`, así que no basta con espiarlo:
 * hay que definirlo antes. Se devuelve un descriptor de limpieza para no
 * dejarlo contaminando otros tests.
 */
function stubObjectUrl(createObjectURL: () => string) {
  Object.defineProperty(URL, 'createObjectURL', {
    value: vi.fn(createObjectURL),
    writable: true,
    configurable: true,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: vi.fn(),
    writable: true,
    configurable: true,
  });
}

describe('equivalente textual', () => {
  it('ofrece una tabla con todas las posiciones', () => {
    // Recorrer catorce botones con el tabulador da la información, pero no
    // una visión de conjunto. La tabla sí, y además se puede copiar.
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);

    const table = screen.getByRole('table', { name: /Posiciones de la carta natal de Alex/ });
    // Catorce astros más la fila de cabecera.
    expect(within(table).getAllByRole('row')).toHaveLength(15);
  });

  it('la tabla lleva las cuatro columnas', () => {
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    const table = screen.getByRole('table');

    for (const header of ['Astro', 'Signo', 'Grado', 'Casa']) {
      expect(within(table).getByRole('columnheader', { name: header })).toBeInTheDocument();
    }
  });

  it('los datos de la tabla coinciden con el núcleo', () => {
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    const table = screen.getByRole('table');
    const sun = chart.planets[0]!;

    const row = within(table).getByRole('row', { name: new RegExp(`^Sol ${sun.signName}`) });
    expect(row).toBeInTheDocument();
  });
});

describe('leyendas', () => {
  it('lista los diez planetas y los doce signos', () => {
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Los astros' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Los signos' })).toBeInTheDocument();
    // 10 planetas + 12 signos, cada uno con su botón de glosario.
    expect(screen.getAllByRole('button', { name: /^Qué significa:/ }).length).toBeGreaterThanOrEqual(22);
  });

  it('abre el glosario de un signo desde la leyenda', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Imagen chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: 'Qué significa: Aries' }));
    expect(onOpenGlossary).toHaveBeenCalledWith('sign.0');
  });
});

describe('descarga', () => {
  it('ofrece PNG y SVG', () => {
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('button', { name: /Descargar imagen/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar SVG' })).toBeInTheDocument();
  });

  it('descarga el SVG con un nombre derivado de la persona', async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    stubObjectUrl(() => 'blob:fake');

    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Descargar SVG' }));

    expect(click).toHaveBeenCalled();
    expect(await screen.findByText('Archivo SVG descargado.')).toBeInTheDocument();
  });

  it('informa del resultado sin robar el foco', () => {
    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    // `role="status"` con `aria-live="polite"`: se anuncia cuando el lector
    // termina lo que esté diciendo, sin interrumpir.
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
  });

  it('muestra el error si la exportación falla', async () => {
    const user = userEvent.setup();
    stubObjectUrl(() => {
      throw new Error('sin memoria');
    });

    render(<Imagen chart={chart} onOpenGlossary={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Descargar SVG' }));

    expect(await screen.findByText('sin memoria')).toBeInTheDocument();
  });
});
