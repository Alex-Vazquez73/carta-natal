import { useRef, type KeyboardEvent } from 'react';

import { useHover } from '../hooks/useHover';
import { creamAlpha, ctaGradient, goldAlpha, onGold, surfaceAlpha } from '../styles/tokens';

export interface Segment<T extends string> {
  readonly id: T;
  readonly label: string;
  /** Glifo decorativo que precede a la etiqueta. */
  readonly glyph?: string;
}

interface SegmentedControlProps<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Nombre del grupo, para lectores de pantalla. */
  label: string;
  /** `id` del panel que cada pestaña controla, derivado del `id` del segmento. */
  panelId: (id: T) => string;
}

/**
 * Conmutador de dos o más vistas, implementado como conjunto de pestañas ARIA.
 *
 * El prototipo lo resolvía con dos botones sueltos: funcionaba con ratón,
 * pero un lector de pantalla no tenía forma de saber que eran vistas
 * alternativas del mismo contenido ni cuál estaba activa.
 *
 * Aquí sigue el patrón de pestañas: solo la activa entra en el orden de
 * tabulación, y las flechas mueven entre ellas. Es la convención que ya
 * conoce quien navega con teclado, y evita que un control de dos opciones
 * cueste dos pulsaciones de Tab.
 */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  label,
  panelId,
}: SegmentedControlProps<T>) {
  const refs = useRef<Map<T, HTMLButtonElement>>(new Map());

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = segments.findIndex((s) => s.id === value);
    if (index < 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % segments.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + segments.length) % segments.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = segments.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();

    const next = segments[nextIndex]!;
    onChange(next.id);
    // El foco sigue a la selección: es lo que se espera de un tablist con
    // activación automática.
    refs.current.get(next.id)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      style={{
        display: 'flex',
        gap: 10,
        justifyContent: 'center',
        flexWrap: 'wrap',
        margin: '0 auto 26px',
      }}
    >
      {segments.map((segment) => (
        <Tab
          key={segment.id}
          segment={segment}
          active={segment.id === value}
          panelId={panelId(segment.id)}
          onSelect={() => onChange(segment.id)}
          register={(el) => {
            if (el) refs.current.set(segment.id, el);
            else refs.current.delete(segment.id);
          }}
        />
      ))}
    </div>
  );
}

function Tab<T extends string>({
  segment,
  active,
  panelId,
  onSelect,
  register,
}: {
  segment: Segment<T>;
  active: boolean;
  panelId: string;
  onSelect: () => void;
  register: (el: HTMLButtonElement | null) => void;
}) {
  const hover = useHover(active ? {} : { borderColor: goldAlpha(0.55) });

  return (
    <button
      ref={register}
      type="button"
      role="tab"
      id={`tab-${segment.id}`}
      aria-selected={active}
      aria-controls={panelId}
      // Solo la pestaña activa es tabulable; entre ellas se navega con
      // flechas. Así el grupo entero cuesta un solo Tab.
      tabIndex={active ? 0 : -1}
      onClick={onSelect}
      {...hover.props}
      style={{
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        padding: '12px 24px',
        borderRadius: 12,
        fontSize: 15,
        letterSpacing: '0.04em',
        fontFamily: 'inherit',
        transition: 'background 0.2s, color 0.2s, border-color 0.2s',
        ...(active
          ? { color: onGold, background: ctaGradient, border: '1px solid transparent', fontWeight: 500 }
          : {
              color: creamAlpha(0.7),
              background: surfaceAlpha(0.03),
              border: `1px solid ${goldAlpha(0.3)}`,
            }),
        ...hover.style,
      }}
    >
      {segment.glyph && (
        <span aria-hidden="true" style={{ marginRight: 8 }}>
          {segment.glyph}
        </span>
      )}
      {segment.label}
    </button>
  );
}
