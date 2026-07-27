/**
 * Pantallas Carta y Casas.
 *
 * Se renderizan con una carta real calculada por el núcleo, no con datos
 * inventados: así los tests también detectan si un cambio en `astro/` rompe
 * la forma que la UI espera.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { makeChart, type Place } from '../astro';
import { Carta } from './Carta';
import { Casas } from './Casas';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const TROMSO: Place = { name: 'Tromsø, Troms, NO', lat: 69.66761, lon: 18.9258, tz: 'Europe/Oslo' };

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);

describe('Carta — los tres grandes', () => {
  it('muestra las tres tarjetas', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Signo solar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ascendente' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Signo lunar' })).toBeInTheDocument();
  });

  it('cada tarjeta lleva su botón de glosario identificado', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('button', { name: 'Qué significa: signo solar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Qué significa: signo lunar' })).toBeInTheDocument();
  });

  it('abre el glosario con el término correcto', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Carta chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: 'Qué significa: signo solar' }));
    expect(onOpenGlossary).toHaveBeenCalledWith('sun-sign');
  });

  it('muestra el grado exacto, no solo el signo', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    // Formato «23° 45′ Piscis».
    expect(screen.getAllByText(/\d+° \d{2}′ \w+/).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Carta — elementos', () => {
  it('muestra los cuatro elementos', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    for (const name of ['Fuego', 'Tierra', 'Aire', 'Agua']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('las barras son medidores accesibles con su valor', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    const meters = screen.getAllByRole('meter');
    expect(meters).toHaveLength(4);

    for (const meter of meters) {
      const value = Number(meter.getAttribute('aria-valuenow'));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('los porcentajes de los elementos suman aproximadamente 100', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    const total = screen
      .getAllByRole('meter')
      .reduce((sum, m) => sum + Number(m.getAttribute('aria-valuenow')), 0);
    // El redondeo de cuatro porcentajes puede desviar un par de puntos.
    expect(total).toBeGreaterThan(96);
    expect(total).toBeLessThan(104);
  });

  it('vienen ordenados de mayor a menor', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    const values = screen
      .getAllByRole('meter')
      .map((m) => Number(m.getAttribute('aria-valuenow')));

    for (let i = 1; i < values.length; i++) {
      expect(values[i]!).toBeLessThanOrEqual(values[i - 1]!);
    }
  });

  it('incluye la lectura del elemento dominante y el de crecimiento', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/Tu energía se inclina hacia el/)).toBeInTheDocument();
    expect(screen.getByText(/terreno de crecimiento/)).toBeInTheDocument();
  });
});

describe('Carta — modalidades', () => {
  it('muestra las tres modalidades', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    for (const name of ['Cardinal', 'Fijo', 'Mutable']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });
});

describe('Casas', () => {
  it('muestra las doce', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    for (const roman of ['I', 'II', 'VI', 'XII']) {
      expect(screen.getByRole('heading', { name: new RegExp(`^Casa ${roman}:`) })).toBeInTheDocument();
    }
  });

  it('cada casa dice el grado de su cúspide', () => {
    // Bajo Placidus las casas no miden 30°, así que saber dónde empieza
    // cada una es lo único que explica por qué un planeta cae donde cae.
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getAllByText(/Cúspide en \d+° \d{2}′/)).toHaveLength(12);
  });

  it('reparte los catorce astros entre las casas', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    const planetInfoButtons = screen
      .getAllByRole('button', { name: /^Qué significa:/ })
      .filter((b) => !/casa|las doce casas/i.test(b.getAttribute('aria-label') ?? ''));
    // 10 planetas + 4 puntos extra.
    expect(planetInfoButtons).toHaveLength(14);
  });

  it('marca las casas vacías', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getAllByText(/Casa en silencio/).length).toBeGreaterThan(0);
  });

  it('el nombre accesible de cada casa incluye su número, con espaciado correcto', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);

    // Visualmente el número está en un círculo aparte, marcado `aria-hidden`.
    // Sin `aria-label` un lector anunciaría solo «Personalidad».
    //
    // Regresión: con un span oculto + texto adyacente el nombre salía como
    // «Casa I:Personalidad», todo pegado — el cálculo del nombre accesible
    // recorta los espacios de cada nodo antes de concatenarlos.
    expect(screen.getByRole('heading', { name: 'Casa I: Personalidad' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Casa XII: Trascendencia' })).toBeInTheDocument();
  });

  it('abre el glosario de una casa concreta', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Casas chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: /Qué significa: la casa IV/ }));
    expect(onOpenGlossary).toHaveBeenCalledWith('house.4');
  });

  it('no avisa de Whole Sign en una carta Placidus', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.queryByText(/sistema de signo completo/)).not.toBeInTheDocument();
  });

  it('avisa de Whole Sign en una carta polar', () => {
    const polar = makeChart('Prueba', '1990-06-21', '04:00', TROMSO);
    render(<Casas chart={polar} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/sistema de signo completo/)).toBeInTheDocument();
  });
});

describe('Casas — puntos calculados', () => {
  it('distingue los extras de los planetas', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Casas chart={chart} onOpenGlossary={onOpenGlossary} />);

    // Los nodos, Quirón y Lilith usan el prefijo `extra.`, que el glosario
    // aprovecha para aclarar que no cuentan en el balance de elementos.
    await user.click(screen.getByRole('button', { name: 'Qué significa: Quirón' }));
    expect(onOpenGlossary).toHaveBeenCalledWith('extra.chiron');
  });

  it('muestra los cuatro puntos extra', () => {
    render(<Casas chart={chart} onOpenGlossary={() => {}} />);
    // Se consultan por su botón de glosario: es el único elemento con un
    // nombre accesible único por astro.
    for (const name of ['Nodo Norte', 'Nodo Sur', 'Quirón', 'Lilith']) {
      expect(screen.getByRole('button', { name: `Qué significa: ${name}` })).toBeInTheDocument();
    }
  });
});

describe('coherencia con el núcleo', () => {
  it('el signo mostrado coincide con el calculado', () => {
    render(<Carta chart={chart} onOpenGlossary={() => {}} />);
    const sun = chart.planets[0]!;
    const solarCard = screen.getByRole('heading', { name: 'Signo solar' }).closest('article')!;
    expect(within(solarCard).getByText(sun.signName)).toBeInTheDocument();
  });
});
