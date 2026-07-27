/**
 * Auditoría de accesibilidad automatizada.
 *
 * `axe-core` detecta una clase de problemas que los tests por rol no ven:
 * contraste insuficiente, jerarquía de encabezados rota, atributos ARIA
 * inválidos, campos sin etiqueta, `id` duplicados.
 *
 * No sustituye a los tests de teclado y foco que hay repartidos por el
 * proyecto — axe no puede saber si tabular funciona. Es el otro 50%.
 */

/// <reference lib="dom" />

import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import type { AxeResults } from 'axe-core';

import { makeChart, type Place } from './astro';
import { Carta } from './screens/Carta';
import { Casas } from './screens/Casas';
import { Clima } from './screens/Clima';
import { Conexion } from './screens/Conexion';
import { Cuadrantes } from './screens/Cuadrantes';
import { Imagen } from './screens/Imagen';
import { Resumen } from './screens/Resumen';
import { Welcome } from './screens/Welcome';
import { GlossaryModal } from './components/GlossaryModal';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);
const noop = () => {};

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Reglas desactivadas y por qué.
 *
 * `color-contrast` no puede evaluarse en jsdom: no hay motor de renderizado
 * que resuelva colores heredados ni superpuestos, así que da falsos positivos
 * en todo el proyecto. El contraste se revisa aparte, con Lighthouse sobre el
 * build real.
 */
const AXE_OPTIONS = {
  rules: {
    'color-contrast': { enabled: false },
  },
} as const;

/** Formatea las violaciones para que el fallo diga qué arreglar y dónde. */
function describeViolations(results: AxeResults): string {
  return results.violations
    .map((violation) => {
      const nodes = violation.nodes.map((n) => `      ${n.html.slice(0, 120)}`).join('\n');
      return `  [${violation.impact}] ${violation.id}: ${violation.help}\n${nodes}`;
    })
    .join('\n\n');
}

async function expectNoViolations(container: HTMLElement) {
  const results = (await axe(container, AXE_OPTIONS)) as AxeResults;
  expect(results.violations.length, `\n${describeViolations(results)}\n`).toBe(0);
}

describe('accesibilidad por pantalla', () => {
  it('Bienvenida', async () => {
    const { container } = render(
      <Welcome saved={[]} onSubmit={noop} onUseSaved={noop} onDeleteSaved={noop} />,
    );
    await expectNoViolations(container);
  });

  it('Bienvenida con consultas guardadas', async () => {
    const { container } = render(
      <Welcome
        saved={[{ name: 'Alex', date: '1990-03-14', time: '08:30', city: CDMX }]}
        onSubmit={noop}
        onUseSaved={noop}
        onDeleteSaved={noop}
      />,
    );
    await expectNoViolations(container);
  });

  it('Carta', async () => {
    const { container } = render(<Carta chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Casas', async () => {
    const { container } = render(<Casas chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Resumen', async () => {
    const { container } = render(<Resumen chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Cuadrantes', async () => {
    const { container } = render(<Cuadrantes chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Carta natal (rueda)', async () => {
    const { container } = render(<Imagen chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Conexión', async () => {
    const { container } = render(<Conexion chart={chart} onOpenGlossary={noop} />);
    await expectNoViolations(container);
  });

  it('Clima', async () => {
    const { container } = render(<Clima chart={chart} />);
    await expectNoViolations(container);
  });

  it('Modal del glosario', async () => {
    const { container } = render(<GlossaryModal term="asc" onClose={noop} />);
    await expectNoViolations(container);
  });
});
