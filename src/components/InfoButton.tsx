import { useHover } from '../hooks/useHover';
import { gold, goldAlpha } from '../styles/tokens';

interface InfoButtonProps {
  /** Clave del glosario, p. ej. `'sun-sign'` o `'house.4'`. */
  term: string;
  /** De qué se va a explicar. Se usa para el nombre accesible. */
  about: string;
  onOpen: (term: string) => void;
  size?: number;
}

/**
 * Botón «i» que abre el glosario.
 *
 * El prototipo lo dejaba como una «i» suelta sin etiqueta: un lector de
 * pantalla anunciaba «i, botón» treinta veces por pantalla, sin distinguir
 * cuál explicaba qué. Aquí cada uno dice de qué habla.
 *
 * El área táctil se extiende con un pseudo-margen invisible: el círculo mide
 * 19 px, muy por debajo de los 24 px mínimos recomendados para el dedo.
 */
export function InfoButton({ term, about, onOpen, size = 19 }: InfoButtonProps) {
  const hover = useHover({ background: goldAlpha(0.15) });

  return (
    <button
      type="button"
      onClick={() => onOpen(term)}
      aria-label={`Qué significa: ${about}`}
      {...hover.props}
      style={{
        cursor: 'pointer',
        width: size,
        height: size,
        borderRadius: '50%',
        border: `1px solid ${goldAlpha(0.5)}`,
        background: 'transparent',
        color: gold.base,
        fontSize: size * 0.58,
        fontStyle: 'italic',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        padding: 0,
        flexShrink: 0,
        outlineOffset: 2,
        // Necesario para posicionar el área táctil de abajo.
        position: 'relative',
        ...hover.style,
      }}
    >
      {/*
       * Área táctil ampliada, invisible.
       *
       * El círculo mide 19px, muy por debajo de los 24px que la WCAG marca
       * como mínimo para un objetivo táctil. Ampliarlo visualmente rompería
       * la densidad del diseño —hay hasta treinta de estos por pantalla—,
       * así que se extiende solo el área sensible.
       *
       * Va dentro del botón: los eventos sobre él burbujean al padre. Y con
       * `position: absolute` no ocupa espacio, de modo que el layout no se
       * mueve ni un píxel.
       */}
      <span
        aria-hidden="true"
        style={{ position: 'absolute', inset: -Math.max(0, (24 - size) / 2) }}
      />
      <span aria-hidden="true">i</span>
    </button>
  );
}
