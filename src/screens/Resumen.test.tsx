/**
 * Resumen, Cuadrantes y Clima.
 *
 * Todas se renderizan con una carta real del núcleo, no con datos de
 * mentira: si `astro/` cambia de forma, estos tests lo notan.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { makeChart, type Place } from '../astro';
import { Clima } from './Clima';
import { Cuadrantes } from './Cuadrantes';
import { Resumen } from './Resumen';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);

describe('Resumen — estructura', () => {
  it('muestra la frase de esencia con el nombre', () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/Alex, eres un/)).toBeInTheDocument();
  });

  it('empieza en la vista de astros', () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('tab', { name: /Tus astros/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Tus aspectos/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('lista los catorce astros', () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    const panel = screen.getByRole('tabpanel');
    // 10 planetas + 4 puntos calculados.
    expect(within(panel).getAllByRole('listitem')).toHaveLength(14);
  });

  it('cada astro muestra signo, grado y casa', () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getAllByText(/· \d+° · Casa [IVX]+/)).toHaveLength(14);
  });
});

describe('Resumen — conmutador', () => {
  it('es un conjunto de pestañas ARIA, no dos botones sueltos', () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('tablist', { name: 'Vista del resumen' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('cambia a la vista de aspectos al pulsar', async () => {
    const user = userEvent.setup();
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);

    await user.click(screen.getByRole('tab', { name: /Tus aspectos/ }));
    expect(screen.getByRole('heading', { name: 'Tus aspectos' })).toBeInTheDocument();
  });

  it('se navega con las flechas del teclado', async () => {
    const user = userEvent.setup();
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);

    await user.tab();
    // Solo la pestaña activa es tabulable: el grupo cuesta un solo Tab.
    const astros = screen.getByRole('tab', { name: /Tus astros/ });
    expect(astros).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Tus aspectos/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /Tus aspectos/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('las flechas dan la vuelta al llegar al final', async () => {
    const user = userEvent.setup();
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);

    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /Tus aspectos/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('el panel está enlazado con su pestaña', async () => {
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    const tab = screen.getByRole('tab', { name: /Tus astros/ });
    const panel = screen.getByRole('tabpanel');

    expect(tab).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
  });

  it('el botón del pie también cambia de vista', async () => {
    const user = userEvent.setup();
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);

    await user.click(screen.getByRole('button', { name: /Ver tus aspectos/ }));
    expect(screen.getByRole('tab', { name: /Tus aspectos/ })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Resumen — aspectos', () => {
  async function openAspects() {
    const user = userEvent.setup();
    render(<Resumen chart={chart} onOpenGlossary={() => {}} />);
    await user.click(screen.getByRole('tab', { name: /Tus aspectos/ }));
    return user;
  }

  it('separa armónicos de tensos y suman el total', async () => {
    await openAspects();
    const harmonic = chart.aspects.filter((a) => a.harmonic).length;
    const tense = chart.aspects.length - harmonic;

    expect(screen.getByText(String(harmonic))).toBeInTheDocument();
    expect(screen.getByText(String(tense))).toBeInTheDocument();
  });

  it('lista todos los aspectos de la carta', async () => {
    await openAspects();
    const panel = screen.getByRole('tabpanel');
    // Dos tarjetas de conteo no son <li>, así que solo cuentan los aspectos.
    expect(within(panel).getAllByRole('listitem')).toHaveLength(chart.aspects.length);
  });

  it('muestra el orbe numérico junto a la etiqueta', async () => {
    await openAspects();
    // «exacto» y «cerrado» parecerían categorías arbitrarias sin el dato
    // que las produce.
    expect(screen.getAllByText(/^\d+\.\d°$/).length).toBe(chart.aspects.length);
  });

  it('el número de aspectos del texto coincide con la lista', async () => {
    await openAspects();
    expect(screen.getByText(new RegExp(`Tienes ${chart.aspects.length} aspectos principales`)))
      .toBeInTheDocument();
  });
});

describe('Cuadrantes', () => {
  it('muestra los cuatro con sus nombres', () => {
    render(<Cuadrantes chart={chart} onOpenGlossary={() => {}} />);
    for (const name of ['El Yo', 'El Alma', 'El Otro', 'El Mundo']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
  });

  it('reparte los diez planetas sin perder ninguno', () => {
    render(<Cuadrantes chart={chart} onOpenGlossary={() => {}} />);
    const total = chart.quadrants.reduce((sum, q) => sum + q.count, 0);
    expect(total).toBe(10);
  });

  it('muestra los hemisferios con sus conteos', () => {
    render(<Cuadrantes chart={chart} onOpenGlossary={() => {}} />);
    const { north, south, east, west } = chart.hemispheres;

    expect(screen.getByText(`Norte (${north.length}) · Sur (${south.length})`)).toBeInTheDocument();
    expect(screen.getByText(`Este (${east.length}) · Oeste (${west.length})`)).toBeInTheDocument();
  });

  it('incluye las lecturas de ambos ejes', () => {
    render(<Cuadrantes chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/hemisferio (norte|sur)/)).toBeInTheDocument();
    expect(screen.getByText(/Predomina el (oriente|occidente)/)).toBeInTheDocument();
  });

  it('abre el glosario de cuadrantes', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Cuadrantes chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: /Qué significa: los cuadrantes/ }));
    expect(onOpenGlossary).toHaveBeenCalledWith('cuadrantes');
  });
});

describe('Clima', () => {
  it('muestra siete días', () => {
    render(<Clima chart={chart} />);
    const days = screen.getByRole('list', { name: 'Día a día' });
    expect(within(days).getAllByRole('listitem')).toHaveLength(7);
  });

  it('etiqueta el primer día como Hoy', () => {
    render(<Clima chart={chart} />);
    const days = screen.getByRole('list', { name: 'Día a día' });
    expect(within(days).getAllByRole('listitem')[0]).toHaveTextContent('Hoy');
  });

  it('relaciona cada día con una casa natal', () => {
    render(<Clima chart={chart} />);
    expect(screen.getAllByText(/Activa tu Casa [IVX]+/)).toHaveLength(7);
  });

  it('declara sus dos simplificaciones al usuario', () => {
    render(<Clima chart={chart} />);
    // Ambas son deliberadas, y ocultarlas sería presentar como preciso algo
    // que no lo es.
    expect(screen.getByText(/12:00 UTC de cada día/)).toBeInTheDocument();
    expect(screen.getByText(/casas asignadas por signo completo/)).toBeInTheDocument();
  });

  it('muestra la fase lunar de hoy como imagen etiquetada', () => {
    render(<Clima chart={chart} />);
    expect(screen.getAllByRole('img', { name: /iluminada/ }).length).toBeGreaterThanOrEqual(8);
  });
});
