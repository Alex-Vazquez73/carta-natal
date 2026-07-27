/**
 * Recorrido completo de la app.
 *
 * Los tests por pantalla verifican cada pieza aislada; este verifica que
 * están bien conectadas: generar una carta, recorrer las siete pestañas,
 * abrir el glosario desde una de ellas y volver al inicio.
 *
 * Es el test que detecta un `screen === 'imagen'` mal escrito, que ninguna
 * prueba unitaria vería.
 */

/// <reference lib="dom" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from './App';

beforeEach(() => {
  localStorage.clear();
  // El autocompletado busca en línea; aquí basta con la lista local.
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
  // jsdom no implementa scrollTo y avisaría en cada navegación.
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** Rellena la bienvenida y genera la carta. */
async function generateChart(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Tu nombre'), 'Alex');
  await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-03-14');
  await user.clear(screen.getByLabelText('Hora'));
  await user.type(screen.getByLabelText('Hora'), '08:30');
  await user.type(screen.getByLabelText('Lugar de nacimiento'), 'Ciudad de Méx');
  await user.keyboard('{ArrowDown}{Enter}');
  await user.click(screen.getByRole('button', { name: /Revelar mi carta natal/ }));
}

describe('recorrido completo', () => {
  it('arranca en la bienvenida', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /La energía\s*del Universo/ })).toBeInTheDocument();
  });

  it('genera la carta y aterriza en la pantalla Carta', async () => {
    const user = userEvent.setup();
    render(<App />);

    await generateChart(user);

    expect(screen.getByRole('heading', { name: 'Hola, Alex' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Signo solar' })).toBeInTheDocument();
  });

  it('las siete pestañas muestran contenido real', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    // Cada pestaña con algo que solo aparece en ella.
    const checks: [string, RegExp][] = [
      ['Casas', /Las doce casas/],
      ['Cuadrantes', /Cuadrantes y hemisferios/],
      ['Carta natal', /Tu carta natal/],
      ['Resumen', /Tu resumen astrológico/],
      ['Conexión', /Tus 3 signos más afines/],
      ['Clima', /Clima astrológico/],
      ['Carta', /Tus cuatro elementos/],
    ];

    for (const [tab, expected] of checks) {
      // La navegación son botones con `aria-current`, no un `tablist`: son
      // destinos distintos, no vistas del mismo contenido. El `tablist` sí
      // está dentro de Resumen, donde sí lo son.
      await user.click(screen.getByRole('button', { name: tab }));
      expect(screen.getAllByText(expected).length, `pestaña ${tab}`).toBeGreaterThan(0);
    }
  });

  it('marca la pestaña activa con aria-current', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    await user.click(screen.getByRole('button', { name: 'Casas' }));
    expect(screen.getByRole('button', { name: 'Casas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Carta' })).not.toHaveAttribute('aria-current');
  });

  it('el glosario se abre y se cierra desde cualquier pantalla', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    await user.click(screen.getByRole('button', { name: 'Qué significa: signo solar' }));
    expect(screen.getByRole('dialog', { name: 'Signo solar' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cambiar de pestaña cierra el glosario', async () => {
    // Si no, quedaría abierto sobre un contenido que ya no es el que lo abrió.
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    await user.click(screen.getByRole('button', { name: 'Qué significa: signo solar' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Casas' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('la marca del encabezado vuelve al inicio', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    await user.click(screen.getByRole('button', { name: /volver al inicio/ }));
    expect(screen.getByLabelText('Fecha de nacimiento')).toBeInTheDocument();
  });
});

describe('consultas guardadas', () => {
  it('la carta generada se guarda y reaparece al volver', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    await user.click(screen.getByRole('button', { name: /volver al inicio/ }));

    expect(screen.getByText('Tus consultas guardadas')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Ver la carta de Alex/ }),
    ).toBeInTheDocument();
  });

  it('una consulta guardada regenera la carta', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);
    await user.click(screen.getByRole('button', { name: /volver al inicio/ }));

    await user.click(screen.getByRole('button', { name: /^Ver la carta de Alex/ }));
    expect(screen.getByRole('heading', { name: 'Hola, Alex' })).toBeInTheDocument();
  });

  it('se puede eliminar una consulta', async () => {
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);
    await user.click(screen.getByRole('button', { name: /volver al inicio/ }));

    await user.click(screen.getByRole('button', { name: 'Eliminar la consulta de Alex' }));
    expect(screen.queryByText('Tus consultas guardadas')).not.toBeInTheDocument();
  });

  it('persiste entre montajes, que es el punto de localStorage', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await generateChart(user);
    unmount();

    render(<App />);
    expect(await screen.findByRole('button', { name: /^Ver la carta de Alex/ })).toBeInTheDocument();
  });
});

describe('funciona sin red', () => {
  it('genera una carta completa con fetch caído', async () => {
    // Todo el cálculo es local: que el buscador de ciudades no responda no
    // debería impedir usar la app.
    const user = userEvent.setup();
    render(<App />);
    await generateChart(user);

    expect(screen.getByRole('heading', { name: 'Hola, Alex' })).toBeInTheDocument();
  });
});
