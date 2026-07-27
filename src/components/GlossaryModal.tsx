import { forwardRef, useEffect, useRef } from 'react';

import { glossaryEntry } from '../astro/glossary';
import { useHover } from '../hooks/useHover';
import {
  blur,
  creamAlpha,
  font,
  gold,
  goldAlpha,
  popoverSurface,
  radius,
  shadow,
} from '../styles/tokens';

interface GlossaryModalProps {
  /** Término abierto, o `null` si el modal está cerrado. */
  term: string | null;
  onClose: () => void;
}

/**
 * Modal del glosario.
 *
 * Es un diálogo modal de verdad, no una capa que tapa cosas. Lo que el
 * prototipo no hacía y aquí sí:
 *
 * - **Atrapa el foco.** Tabular dentro del modal no se escapa al contenido
 *   de detrás, que sigue ahí y sería navegable a ciegas.
 * - **Cierra con Escape**, no solo con clic fuera.
 * - **Devuelve el foco** al botón que lo abrió. Sin esto, cerrar el modal
 *   manda el foco al principio del documento y hay que volver a recorrer la
 *   página entera para seguir donde estabas.
 * - **`aria-modal` y `role="dialog"`**, con el título como nombre accesible.
 * - **Bloquea el scroll del fondo** mientras está abierto.
 */
export function GlossaryModal({ term, onClose }: GlossaryModalProps) {
  const entry = glossaryEntry(term);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const open = entry !== null;

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = overflow;
      // El foco vuelve exactamente al botón «i» desde el que se abrió.
      previouslyFocused.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      // Trampa de foco: el Tab circula entre el primer y el último elemento
      // enfocable del panel.
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!entry) return null;

  return (
    <div
      // El clic en el fondo cierra; el clic dentro del panel no debe
      // propagarse hasta aquí.
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(6, 4, 16, 0.72)',
        backdropFilter: blur.card,
        WebkitBackdropFilter: blur.card,
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-title"
        aria-describedby="glossary-body"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          maxWidth: 480,
          width: '100%',
          maxHeight: '80vh',
          overflowY: 'auto',
          background: popoverSurface,
          border: `1px solid ${goldAlpha(0.35)}`,
          borderRadius: radius.card,
          padding: '32px 28px 28px',
          boxShadow: shadow.cardDeep,
          textAlign: 'center',
        }}
      >
        <CloseButton ref={closeRef} onClose={onClose} />

        <div
          aria-hidden="true"
          style={{
            fontFamily: font.serif,
            fontSize: 46,
            lineHeight: 1,
            color: gold.base,
            marginBottom: 14,
          }}
        >
          {entry.glyph}
        </div>

        <h2
          id="glossary-title"
          style={{
            fontFamily: font.serif,
            fontWeight: 500,
            fontSize: 28,
            margin: '0 0 14px',
            color: gold.cream,
          }}
        >
          {entry.title}
        </h2>

        <p
          id="glossary-body"
          style={{
            fontSize: 14.5,
            lineHeight: 1.65,
            color: creamAlpha(0.82),
            margin: 0,
            textAlign: 'left',
            textWrap: 'pretty',
          }}
        >
          {entry.body}
        </p>

        {entry.caveat && (
          <p
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: `1px dashed ${goldAlpha(0.2)}`,
              fontSize: 13,
              lineHeight: 1.55,
              color: creamAlpha(0.62),
              textAlign: 'left',
              fontStyle: 'italic',
            }}
          >
            {entry.caveat}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * `forwardRef` es obligatorio aquí: en React 18 `ref` no llega como prop
 * normal a un componente de función. Sin esto la referencia queda vacía, el
 * `focus()` del efecto no hace nada, y el modal se abre sin foco — que es
 * justamente el fallo que este componente existe para evitar.
 */
const CloseButton = forwardRef<HTMLButtonElement, { onClose: () => void }>(function CloseButton(
  { onClose },
  ref,
) {
  const hover = useHover({ color: gold.cream, borderColor: goldAlpha(0.6) });

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClose}
      aria-label="Cerrar el glosario"
      {...hover.props}
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        width: 30,
        height: 30,
        borderRadius: '50%',
        border: `1px solid ${goldAlpha(0.3)}`,
        background: 'transparent',
        color: creamAlpha(0.6),
        cursor: 'pointer',
        fontSize: 14,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...hover.style,
      }}
    >
      <span aria-hidden="true">✕</span>
    </button>
  );
});
