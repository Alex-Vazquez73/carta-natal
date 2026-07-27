/**
 * Rueda natal y diagrama de cuadrantes.
 *
 * El grueso de estos tests cubre la corrección de accesibilidad más
 * importante del port: en el prototipo la rueda solo respondía a
 * `onMouseEnter`. Sin ratón —es decir, en cualquier móvil— la pantalla
 * estrella de la app era una imagen decorativa.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { makeChart, type Place } from '../astro';
import { NatalWheel } from './NatalWheel';
import { QuadrantDiagram } from './QuadrantDiagram';
import { placeBodies, polar, visualLongitude } from './wheel/geometry';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);

describe('geometría', () => {
  const center = { x: 100, y: 100 };

  it('coloca el Ascendente a la izquierda', () => {
    // Convención de la carta astral occidental. Si esto cambia, la rueda
    // entera queda girada.
    const point = polar(50, 80, center, 50);
    expect(point.x).toBeCloseTo(20, 5);
    expect(point.y).toBeCloseTo(100, 5);
  });

  it('avanza en sentido antihorario', () => {
    // 90° después del Ascendente debe caer abajo, no arriba: el eje Y del
    // SVG crece hacia abajo.
    const point = polar(140, 80, center, 50);
    expect(point.x).toBeCloseTo(100, 5);
    expect(point.y).toBeCloseTo(180, 5);
  });

  it('separa astros que se solaparían', () => {
    const bodies = [{ lon: 10 }, { lon: 12 }, { lon: 14 }];
    const placed = placeBodies(bodies, (b) => b.lon, center, 0, {
      baseRadius: 100,
      angularThreshold: 7,
      step: 18,
      radialThreshold: 16,
    });

    // Tres planetas en conjunción cerrada caerían uno encima de otro.
    const radii = placed.map((p) => p.radius);
    expect(new Set(radii).size).toBe(3);
    expect(radii[0]).toBeGreaterThan(radii[1]!);
  });

  it('no mueve astros que ya están separados', () => {
    const bodies = [{ lon: 0 }, { lon: 120 }, { lon: 240 }];
    const placed = placeBodies(bodies, (b) => b.lon, center, 0, {
      baseRadius: 100,
      angularThreshold: 7,
      step: 18,
      radialThreshold: 16,
    });
    expect(placed.every((p) => p.radius === 100)).toBe(true);
  });

  it('reproyecta la longitud dentro de sectores iguales', () => {
    // Casa I de 60° reales; un astro a mitad de casa debe caer a mitad del
    // sector visual de 30°.
    const cusps = [0, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 350];
    expect(visualLongitude(30, 1, cusps, 0)).toBeCloseTo(15, 5);
  });

  it('nunca desborda un astro al sector siguiente', () => {
    const cusps = [0, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 350];
    // Justo antes de la cúspide siguiente.
    expect(visualLongitude(59.99, 1, cusps, 0)).toBeLessThan(30);
  });
});

describe('rueda — accesibilidad', () => {
  it('cada astro es un botón enfocable', () => {
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    // 10 planetas + 4 puntos calculados.
    expect(screen.getAllByRole('button')).toHaveLength(14);
  });

  it('el nombre de cada astro lleva signo, grado y casa', () => {
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    const sun = chart.planets[0]!;
    expect(
      screen.getByRole('button', {
        name: new RegExp(`^Sol en ${sun.signName}, ${sun.degree} grados`),
      }),
    ).toBeInTheDocument();
  });

  it('se recorre con el tabulador', async () => {
    const user = userEvent.setup();
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);

    await user.tab();
    expect(screen.getAllByRole('button')[0]).toHaveFocus();

    await user.tab();
    expect(screen.getAllByRole('button')[1]).toHaveFocus();
  });

  it('Enter abre el glosario del astro', async () => {
    // Un <g> con role="button" no hereda el teclado de un <button> nativo.
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<NatalWheel chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.tab();
    await user.keyboard('{Enter}');
    expect(onOpenGlossary).toHaveBeenCalledWith('planet.sun');
  });

  it('Espacio también activa', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<NatalWheel chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.tab();
    await user.keyboard(' ');
    expect(onOpenGlossary).toHaveBeenCalledWith('planet.sun');
  });

  it('un toque abre el glosario, que es lo que ocurre en móvil', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<NatalWheel chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: /^Luna en/ }));
    expect(onOpenGlossary).toHaveBeenCalledWith('planet.moon');
  });

  it('el foco marca el astro como activo, igual que el ratón', async () => {
    const user = userEvent.setup();
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);

    const first = screen.getAllByRole('button')[0]!;
    expect(first).toHaveAttribute('aria-pressed', 'false');

    await user.tab();
    expect(first).toHaveAttribute('aria-pressed', 'true');
  });

  it('el SVG se anuncia con instrucciones de uso', () => {
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('group', { name: /usa el tabulador/ })).toBeInTheDocument();
  });
});

describe('objetivo táctil', () => {
  /**
   * En un móvil de 375px la rueda escala a ~345px: factor 0.556 sobre un
   * `viewBox` de 620. Un planeta de radio 13 acabaría midiendo 14.5px de
   * diámetro real, muy por debajo de los 24px que recomienda la WCAG.
   */
  const MOBILE_SCALE = 345 / 620;

  it('cada astro tiene un área sensible invisible suficientemente grande', () => {
    const { container } = render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);

    const bodies = container.querySelectorAll('g[data-body^="planet-"], g[data-body^="extra-"]');
    expect(bodies).toHaveLength(14);

    for (const body of bodies) {
      const hit = body.querySelector('circle[fill="transparent"]');
      expect(hit, `${body.getAttribute('data-body')} no tiene área táctil`).not.toBeNull();

      const realDiameter = Number(hit!.getAttribute('r')) * 2 * MOBILE_SCALE;
      expect(realDiameter).toBeGreaterThanOrEqual(24);
    }
  });

  it('el área sensible es transparente, no `none`', () => {
    // `fill="none"` no recibe eventos de puntero: el área no serviría.
    const { container } = render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    expect(container.querySelectorAll('circle[fill="none"][r="22"]')).toHaveLength(0);
    expect(container.querySelectorAll('circle[fill="transparent"]').length).toBe(14);
  });
});

describe('rueda — contenido', () => {
  it('dibuja una línea por aspecto', () => {
    const { container } = render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    const wheel = container.querySelector('#natal-wheel')!;
    // 12 fronteras de signo + 12 cúspides + 2 ejes + 14 marcas + aspectos.
    const lines = wheel.querySelectorAll('line');
    expect(lines.length).toBeGreaterThanOrEqual(chart.aspects.length);
  });

  it('marca los ejes ASC y MC', () => {
    const { container } = render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    const text = container.textContent ?? '';
    expect(text).toContain('ASC');
    expect(text).toContain('MC');
  });

  it('acepta un id personalizado, para poder exportarla', () => {
    const { container } = render(
      <NatalWheel chart={chart} onOpenGlossary={() => {}} id="otra-rueda" />,
    );
    expect(container.querySelector('#otra-rueda')).toBeInTheDocument();
  });
});

describe('diagrama de cuadrantes', () => {
  it('los cuatro sectores son enfocables', () => {
    render(<QuadrantDiagram chart={chart} onOpenGlossary={() => {}} />);
    const sectors = screen.getAllByRole('button', { name: /^Cuadrante \d/ });
    expect(sectors).toHaveLength(4);
  });

  it('el nombre de cada sector dice cuántos planetas tiene', () => {
    render(<QuadrantDiagram chart={chart} onOpenGlossary={() => {}} />);
    const first = chart.quadrants[0]!;
    expect(
      screen.getByRole('button', {
        name: `Cuadrante 1, ${first.name}, ${first.range}, ${first.count} planetas`,
      }),
    ).toBeInTheDocument();
  });

  it('coloca los catorce astros', () => {
    render(<QuadrantDiagram chart={chart} onOpenGlossary={() => {}} />);
    const bodies = screen.getAllByRole('button').filter((b) => !/^Cuadrante/.test(b.getAttribute('aria-label') ?? ''));
    expect(bodies).toHaveLength(14);
  });

  it('activar un sector abre el glosario de cuadrantes', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<QuadrantDiagram chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: /^Cuadrante 1/ }));
    expect(onOpenGlossary).toHaveBeenCalledWith('cuadrantes');
  });

  it('muestra los puntos cardinales', () => {
    const { container } = render(<QuadrantDiagram chart={chart} onOpenGlossary={() => {}} />);
    const text = container.textContent ?? '';
    for (const label of ['SUR', 'NORTE', 'ESTE', 'OESTE']) {
      expect(text).toContain(label);
    }
  });
});

describe('equivalente textual', () => {
  it('los astros de la rueda coinciden con los del núcleo', () => {
    render(<NatalWheel chart={chart} onOpenGlossary={() => {}} />);
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? '');

    for (const body of [...chart.planets, ...chart.extras]) {
      expect(labels.some((l) => l.startsWith(`${body.name} en ${body.signName}`))).toBe(true);
    }
  });
});
