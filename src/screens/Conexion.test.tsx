/**
 * Pantalla Conexión.
 *
 * El motor de sinastría está testeado desde la Fase 1 y verificado como
 * simétrico; aquí se comprueba la interfaz: que el formulario valide, que el
 * resultado muestre lo que el núcleo calculó, y que se pueda repetir.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { compatibleSigns, computeSynastry, makeChart, type Place } from '../astro';
import { Conexion } from './Conexion';

const CDMX: Place = {
  name: 'Ciudad de México, MX',
  lat: 19.43,
  lon: -99.13,
  tz: 'America/Mexico_City',
};

const chart = makeChart('Alex', '1990-03-14', '08:30', CDMX);
const sun = chart.planets[0]!;

/** Rellena el formulario de la segunda persona y lo envía. */
async function computeSynastryInUi(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Su nombre'), 'Marta');
  await user.type(screen.getByLabelText('Su fecha de nacimiento'), '1988-09-02');
  await user.type(screen.getByLabelText('Su lugar de nacimiento'), 'Madrid');
  await user.keyboard('{ArrowDown}{Enter}');
  await user.click(screen.getByRole('button', { name: /Revelar nuestra conexión/ }));
}

describe('afinidades del signo solar', () => {
  it('muestra los tres signos más afines', () => {
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);

    for (const affinity of compatibleSigns(sun.signIndex)) {
      expect(
        screen.getByRole('heading', { name: new RegExp(`${affinity.signName}$`) }),
      ).toBeInTheDocument();
    }
  });

  it('el ranking se anuncia, no solo se ve', () => {
    // El número va en un span decorativo en la esquina; sin el texto oculto
    // un lector no sabría cuál es el primero.
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    expect(
      screen.getByRole('heading', { name: /^Afinidad número 1:/ }),
    ).toBeInTheDocument();
  });

  it('menciona el signo solar de la persona', () => {
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(new RegExp(`tu Sol en ${sun.signName}`))).toBeInTheDocument();
  });
});

describe('signo opuesto', () => {
  it('muestra el eje completo', () => {
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/son polos opuestos/)).toBeInTheDocument();
  });
});

describe('formulario de sinastría', () => {
  it('empieza deshabilitado y explica qué falta', () => {
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByRole('button', { name: /Revelar nuestra conexión/ })).toBeDisabled();
    expect(screen.getByText(/Falta su fecha de nacimiento/)).toBeInTheDocument();
  });

  it('exige elegir la ciudad de la lista', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);

    await user.type(screen.getByLabelText('Su fecha de nacimiento'), '1988-09-02');
    await user.type(screen.getByLabelText('Su lugar de nacimiento'), 'Madrid');

    expect(screen.getByRole('button', { name: /Revelar nuestra conexión/ })).toBeDisabled();
  });

  it('avisa de que los datos de la otra persona no se guardan', () => {
    // La app persiste las consultas propias en localStorage pero no las
    // ajenas. Decirlo evita que el usuario lo suponga al revés.
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    expect(screen.getByText(/no se guardan/)).toBeInTheDocument();
  });

  it('el enlace del pie abre el glosario de aspectos', async () => {
    const onOpenGlossary = vi.fn();
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={onOpenGlossary} />);

    await user.click(screen.getByRole('button', { name: 'Qué son los aspectos' }));
    expect(onOpenGlossary).toHaveBeenCalledWith('aspectos');
  });
});

describe('resultado de la sinastría', () => {
  it('sustituye el formulario por el resultado', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);

    await computeSynastryInUi(user);

    expect(screen.queryByRole('button', { name: /Revelar nuestra conexión/ })).not.toBeInTheDocument();
    expect(screen.getByRole('meter', { name: /Afinidad/ })).toBeInTheDocument();
  });

  it('la puntuación coincide con la del núcleo', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    const expected = computeSynastry(
      chart,
      makeChart('Marta', '1988-09-02', '12:00', {
        name: 'Madrid, ES',
        lat: 40.42,
        lon: -3.7,
        tz: 'Europe/Madrid',
      }),
    );

    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', String(expected.score));
    expect(screen.getByText(`${expected.score}%`)).toBeInTheDocument();
  });

  it('el anillo es un medidor accesible, no solo un gradiente', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    expect(meter.getAttribute('aria-label')).toMatch(/por ciento/);
  });

  it('compara los tres pares clásicos', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    for (const label of ['Sol · Sol', 'Luna · Luna', 'Venus · Marte']) {
      expect(screen.getByRole('heading', { name: label })).toBeInTheDocument();
    }
  });

  it('muestra los nombres de ambas personas', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    expect(screen.getByText(/Alex/)).toBeInTheDocument();
    expect(screen.getByText(/Marta/)).toBeInTheDocument();
  });

  it('lista como mucho cuatro encuentros clave', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    const section = screen.getByRole('heading', { name: 'Encuentros planetarios clave' })
      .parentElement!;
    const items = within(section).queryAllByRole('listitem');
    expect(items.length).toBeLessThanOrEqual(4);
  });

  it('usa verbos de encuentro, no de conflicto interno', async () => {
    // En la carta propia una oposición «se tensa»; entre dos personas
    // «se atraen como imanes». Es el mismo ángulo con otra lectura.
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    const section = screen.getByRole('heading', { name: 'Encuentros planetarios clave' })
      .parentElement!;
    expect(section.textContent).toMatch(/Tu \w+ y su \w+/);
  });

  it('permite calcular con otra persona', async () => {
    const user = userEvent.setup();
    render(<Conexion chart={chart} onOpenGlossary={() => {}} />);
    await computeSynastryInUi(user);

    await user.click(screen.getByRole('button', { name: /Calcular con otra persona/ }));

    expect(screen.getByRole('button', { name: /Revelar nuestra conexión/ })).toBeInTheDocument();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
  });
});
