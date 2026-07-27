/**
 * Modal del glosario.
 *
 * Casi todo lo que se prueba aquí es accesibilidad, porque casi todo lo que
 * el prototipo no hacía era accesibilidad: su modal no atrapaba el foco, no
 * cerraba con Escape, no devolvía el foco al cerrar y no se anunciaba como
 * diálogo. Con teclado o lector de pantalla era una trampa.
 */

/// <reference lib="dom" />

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { GlossaryModal } from './GlossaryModal';
import { InfoButton } from './InfoButton';

describe('contenido', () => {
  it('no renderiza nada cuando no hay término', () => {
    render(<GlossaryModal term={null} onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no renderiza nada si el término no existe', () => {
    render(<GlossaryModal term="termino.inventado" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra título y cuerpo de una entrada fija', () => {
    render(<GlossaryModal term="asc" onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Ascendente' })).toBeInTheDocument();
    expect(screen.getByText(/horizonte oriental/)).toBeInTheDocument();
  });

  it('resuelve entradas generadas de signos, planetas y casas', () => {
    const { rerender } = render(<GlossaryModal term="sign.0" onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Aries' })).toBeInTheDocument();

    rerender(<GlossaryModal term="planet.venus" onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Venus' })).toBeInTheDocument();

    rerender(<GlossaryModal term="house.4" onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: /Casa IV · Hogar/ })).toBeInTheDocument();
  });

  it('advierte de la precisión de Quirón', () => {
    // Es el único astro cuya posición puede desviarse de forma perceptible.
    // Decirlo es más honesto que mostrarlo como si fuera exacto.
    render(<GlossaryModal term="extra.chiron" onClose={() => {}} />);
    expect(screen.getByText(/puede desviarse cerca de un grado/)).toBeInTheDocument();
  });

  it('no advierte de precisión en los planetas', () => {
    render(<GlossaryModal term="planet.saturn" onClose={() => {}} />);
    expect(screen.queryByText(/puede desviarse/)).not.toBeInTheDocument();
  });

  it('explica que las casas Placidus no miden 30°', () => {
    render(<GlossaryModal term="casas" onClose={() => {}} />);
    expect(screen.getByText(/no miden 30° cada una/)).toBeInTheDocument();
  });
});

describe('semántica de diálogo', () => {
  it('se anuncia como diálogo modal con nombre', () => {
    render(<GlossaryModal term="asc" onClose={() => {}} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName('Ascendente');
  });

  it('el botón de cerrar dice qué cierra', () => {
    render(<GlossaryModal term="asc" onClose={() => {}} />);
    expect(screen.getByRole('button', { name: 'Cerrar el glosario' })).toBeInTheDocument();
  });
});

describe('teclado y foco', () => {
  it('enfoca el botón de cerrar al abrir', () => {
    render(<GlossaryModal term="asc" onClose={() => {}} />);
    expect(screen.getByRole('button', { name: 'Cerrar el glosario' })).toHaveFocus();
  });

  it('cierra con Escape', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<GlossaryModal term="asc" onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('atrapa el foco dentro del panel', async () => {
    const user = userEvent.setup();
    render(<GlossaryModal term="asc" onClose={() => {}} />);

    const close = screen.getByRole('button', { name: 'Cerrar el glosario' });
    expect(close).toHaveFocus();

    // Con un solo elemento enfocable, tabular debe volver a él y no
    // escaparse al contenido de detrás, que sigue en el documento.
    await user.tab();
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(close).toHaveFocus();
  });

  it('devuelve el foco al botón que lo abrió', async () => {
    // Sin esto, cerrar el modal manda el foco al principio del documento y
    // hay que recorrer la página entera para volver donde estabas.
    const user = userEvent.setup();

    function Harness() {
      const [term, setTerm] = useState<string | null>(null);
      return (
        <>
          <InfoButton term="asc" about="el ascendente" onOpen={setTerm} />
          <GlossaryModal term={term} onClose={() => setTerm(null)} />
        </>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: /Qué significa/ });

    await user.click(trigger);
    expect(screen.getByRole('button', { name: 'Cerrar el glosario' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });
});

describe('interacción con el ratón', () => {
  it('cierra al hacer clic en el fondo', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<GlossaryModal term="asc" onClose={onClose} />);

    await user.click(container.firstElementChild as HTMLElement);
    expect(onClose).toHaveBeenCalled();
  });

  it('no cierra al hacer clic dentro del panel', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<GlossaryModal term="asc" onClose={onClose} />);

    await user.click(screen.getByRole('heading', { name: 'Ascendente' }));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('bloqueo del scroll', () => {
  it('bloquea el fondo mientras está abierto y lo restaura al cerrar', () => {
    const { unmount } = render(<GlossaryModal term="asc" onClose={() => {}} />);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).not.toBe('hidden');
  });
});

describe('InfoButton', () => {
  it('dice de qué habla en vez de anunciarse como «i»', () => {
    const onOpen = vi.fn();
    render(<InfoButton term="sun-sign" about="el signo solar" onOpen={onOpen} />);
    // El prototipo tenía treinta botones «i» indistinguibles por pantalla.
    expect(screen.getByRole('button', { name: 'Qué significa: el signo solar' })).toBeInTheDocument();
  });

  it('pasa el término al abrir', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<InfoButton term="house.7" about="la casa VII" onOpen={onOpen} />);

    await user.click(screen.getByRole('button'));
    expect(onOpen).toHaveBeenCalledWith('house.7');
  });
});
