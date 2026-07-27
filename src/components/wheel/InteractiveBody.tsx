import type { KeyboardEvent, ReactNode } from 'react';

/**
 * Astro interactivo dentro de un SVG.
 *
 * Aquí está la corrección de accesibilidad más importante de todo el port.
 * El prototipo usaba `onMouseEnter`/`onMouseLeave` y nada más: la rueda —la
 * pantalla estrella de la app— **no respondía ni a teclado ni a táctil**. En
 * un móvil era una imagen decorativa.
 *
 * Este componente la convierte en un control real:
 *
 * - `role="button"` y `tabIndex={0}`, así que entra en el orden de tabulación.
 * - `onFocus`/`onBlur` muestran el mismo tooltip que el ratón.
 * - Enter y Espacio activan, igual que un botón nativo — que un `<g>` no es.
 * - `onClick` cubre el táctil sin código específico: un toque genera clic.
 * - `aria-label` lleva la información completa, porque el tooltip visual es
 *   `aria-hidden` y no serviría de nada anunciado dos veces.
 */

interface InteractiveBodyProps {
  /** Identificador único dentro del SVG. */
  id: string;
  /** Texto completo para lectores de pantalla: nombre, signo, grado y casa. */
  label: string;
  active: boolean;
  onActivate: () => void;
  onEnter: () => void;
  onLeave: () => void;
  /**
   * Área táctil invisible. Ver la nota de abajo: sin ella los astros son
   * inalcanzables con el dedo en una pantalla pequeña.
   */
  hitArea?: { cx: number; cy: number; r: number };
  children: ReactNode;
}

export function InteractiveBody({
  id,
  label,
  active,
  onActivate,
  onEnter,
  onLeave,
  hitArea,
  children,
}: InteractiveBodyProps) {
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    // Un <g> con role="button" no hereda el comportamiento de teclado de un
    // <button> nativo: hay que implementarlo.
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate();
    }
  }

  return (
    <g
      data-body={id}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={active}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={onActivate}
      onKeyDown={handleKeyDown}
      style={{ cursor: 'pointer', outline: 'none' }}
    >
      {/*
       * Área táctil ampliada, invisible.
       *
       * La rueda tiene un `viewBox` de 620 y en un móvil de 375px se reduce a
       * ~345px: escala 0.556. Un planeta de radio 13 acaba midiendo 14.5px de
       * diámetro real, muy por debajo de los 24px que recomienda la WCAG para
       * un objetivo táctil. Con el dedo es prácticamente inalcanzable.
       *
       * `fill="transparent"` y no `fill="none"`: `none` no recibe eventos de
       * puntero, y entonces esto no serviría de nada.
       */}
      {hitArea && (
        <circle cx={hitArea.cx} cy={hitArea.cy} r={hitArea.r} fill="transparent" />
      )}
      {children}
    </g>
  );
}

/**
 * Radio mínimo del área táctil, en unidades del `viewBox`.
 *
 * Se calcula para que en el peor caso —un móvil de 375px— el objetivo real
 * llegue a 24px: 24 / 2 / (345/620) ≈ 21.6, redondeado a 22.
 */
export const MIN_HIT_RADIUS = 22;
