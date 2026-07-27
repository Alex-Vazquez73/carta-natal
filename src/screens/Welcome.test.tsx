/**
 * Pantalla de bienvenida: comportamiento observable.
 *
 * Estos tests interactúan como lo haría una persona —escribir, tabular,
 * pulsar teclas— en vez de inspeccionar props. Buena parte de ellos cubre
 * accesibilidad, que es donde el prototipo fallaba: sin navegación por
 * teclado en el autocompletado, quien no usa ratón no podía ni elegir
 * ciudad ni, por tanto, generar una carta.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Welcome } from './Welcome';
import type { SavedPerson } from '../hooks/useSavedPeople';

const noop = () => {};

function setup(overrides: Partial<Parameters<typeof Welcome>[0]> = {}) {
  const onSubmit = vi.fn();
  const props = {
    saved: [] as readonly SavedPerson[],
    onSubmit,
    onUseSaved: noop,
    onDeleteSaved: noop,
    ...overrides,
  };
  render(<Welcome {...props} />);
  return { onSubmit, user: userEvent.setup() };
}

describe('estructura', () => {
  it('muestra el título de la app', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/La energía\s*del Universo/);
  });

  it('expone los campos por su etiqueta', () => {
    setup();
    expect(screen.getByLabelText('Tu nombre')).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha de nacimiento')).toBeInTheDocument();
    expect(screen.getByLabelText('Hora')).toBeInTheDocument();
    expect(screen.getByLabelText('Lugar de nacimiento')).toBeInTheDocument();
  });

  it('muestra la fase lunar de hoy con texto alternativo', () => {
    setup();
    // El disco es información, no adorno: debe anunciarse.
    expect(screen.getByRole('img', { name: /iluminada/ })).toBeInTheDocument();
  });
});

describe('validación del formulario', () => {
  it('empieza con el botón deshabilitado', () => {
    setup();
    expect(screen.getByRole('button', { name: /Revelar mi carta natal/ })).toBeDisabled();
  });

  it('explica qué falta en vez de dejar al usuario adivinando', () => {
    setup();
    expect(screen.getByText(/Falta tu fecha de nacimiento/)).toBeInTheDocument();
  });

  it('sigue deshabilitado si la ciudad no se eligió de la lista', async () => {
    const { user } = setup();

    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    // Escribir el nombre de una ciudad no basta: hacen falta sus coordenadas.
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');

    expect(screen.getByRole('button', { name: /Revelar mi carta natal/ })).toBeDisabled();
    expect(screen.getByText(/Elige una ciudad de la lista/)).toBeInTheDocument();
  });

  it('se habilita al completar fecha, hora y ciudad', async () => {
    const { user } = setup();

    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    await user.click(await screen.findByRole('option', { name: /Madrid/ }));

    expect(screen.getByRole('button', { name: /Revelar mi carta natal/ })).toBeEnabled();
  });

  it('envía los datos elegidos, no el texto escrito', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText('Tu nombre'), 'Alex');
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Ciudad de Méx');
    await user.click(await screen.findByRole('option', { name: /Ciudad de México/ }));
    await user.click(screen.getByRole('button', { name: /Revelar mi carta natal/ }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [name, date, time, place] = onSubmit.mock.calls[0]!;
    expect(name).toBe('Alex');
    expect(date).toBe('1990-03-14');
    expect(time).toBe('12:00');
    expect(place).toMatchObject({ name: 'Ciudad de México, MX', tz: 'America/Mexico_City' });
  });
});

describe('autocompletado de ciudad', () => {
  it('es un combobox cerrado al inicio', () => {
    setup();
    const input = screen.getByRole('combobox', { name: 'Lugar de nacimiento' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('busca sin acentos', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'mexico');
    expect(await screen.findByRole('option', { name: /Ciudad de México/ })).toBeInTheDocument();
  });

  it('coincide por subcadena, no solo por prefijo', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'aires');
    expect(await screen.findByRole('option', { name: /Buenos Aires/ })).toBeInTheDocument();
  });

  it('limita las sugerencias a seis', async () => {
    const { user } = setup();
    // «a» aparece en casi todas las ciudades de la lista.
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'a');
    const listbox = await screen.findByRole('listbox');
    expect(within(listbox).getAllByRole('option').length).toBeLessThanOrEqual(6);
  });

  it('permite elegir ciudad solo con el teclado', async () => {
    // Este es el test que el prototipo no habría pasado.
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(screen.getByLabelText('Lugar de nacimiento')).toHaveValue('Madrid, ES');
    await user.click(screen.getByRole('button', { name: /Revelar mi carta natal/ }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('marca la opción resaltada con aria-activedescendant', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');

    const input = screen.getByRole('combobox', { name: 'Lugar de nacimiento' });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
  });

  it('cierra la lista con Escape', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    expect(await screen.findByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('Enter sobre una opción no envía el formulario', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    await user.keyboard('{Enter}');

    // Elegir ciudad y enviar la carta son dos gestos distintos.
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('invalida la ciudad si se sigue escribiendo después de elegirla', async () => {
    const { user } = setup();

    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Madrid');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('button', { name: /Revelar mi carta natal/ })).toBeEnabled();

    // Editar el texto debe descartar las coordenadas: si no, se enviaría
    // «Madrid, ESX» con las coordenadas de Madrid.
    await user.type(screen.getByLabelText('Lugar de nacimiento'), 'X');
    expect(screen.getByRole('button', { name: /Revelar mi carta natal/ })).toBeDisabled();
  });
});

describe('consultas guardadas', () => {
  const saved: SavedPerson[] = [
    {
      name: 'Alex',
      date: '1990-03-14',
      time: '08:30',
      city: { name: 'Ciudad de México, MX', lat: 19.43, lon: -99.13, tz: 'America/Mexico_City' },
    },
  ];

  it('no muestra la sección cuando no hay ninguna', () => {
    setup();
    expect(screen.queryByText(/Tus consultas guardadas/)).not.toBeInTheDocument();
  });

  it('lista las guardadas con su fecha y ciudad', () => {
    setup({ saved });
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByText(/14 mar 1990 · Ciudad de México/)).toBeInTheDocument();
  });

  it('el botón de eliminar dice a quién elimina', () => {
    setup({ saved });
    // El prototipo solo tenía «✕», que se anuncia como "equis" sin contexto.
    expect(screen.getByRole('button', { name: 'Eliminar la consulta de Alex' })).toBeInTheDocument();
  });

  it('llama a onUseSaved con el índice correcto', async () => {
    const onUseSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <Welcome saved={saved} onSubmit={noop} onUseSaved={onUseSaved} onDeleteSaved={noop} />,
    );

    await user.click(screen.getByRole('button', { name: /^Ver la carta de Alex/ }));
    expect(onUseSaved).toHaveBeenCalledWith(0);
  });

  it('el botón de ver carta tiene nombre accesible propio', () => {
    setup({ saved });
    // Sin aria-label, el nombre sería la concatenación de todo el contenido:
    // «A Alex 14 mar 1990 · Ciudad de México Ver carta →».
    expect(
      screen.getByRole('button', { name: 'Ver la carta de Alex, 14 mar 1990 · Ciudad de México' }),
    ).toBeInTheDocument();
  });

  it('muestra «Sin nombre» cuando la consulta no tenía nombre', () => {
    setup({ saved: [{ ...saved[0]!, name: '' }] });
    expect(screen.getByText('Sin nombre')).toBeInTheDocument();
  });
});
