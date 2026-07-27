import { tooltip } from '../../styles/tokens';
import type { Point } from './geometry';

export interface TooltipContent {
  readonly id: string;
  readonly anchor: Point;
  readonly title: string;
  readonly subtitle: string;
}

interface SvgTooltipProps {
  content: TooltipContent;
  /** Lado del `viewBox`, para no dibujar fuera. */
  size: number;
}

/**
 * Tooltip dibujado dentro del SVG.
 *
 * Se reposiciona para no salirse del `viewBox`: al lado derecho por defecto,
 * y al izquierdo si no cabe. Sin eso, los astros del borde derecho mostrarían
 * su etiqueta cortada.
 *
 * Es `aria-hidden` a propósito. La información que contiene ya la anuncia el
 * `aria-label` del astro al recibir el foco, y duplicarla haría que un lector
 * de pantalla la leyera dos veces.
 *
 * Debe renderizarse como último hijo del SVG: no hay `z-index` en SVG, así
 * que el orden del documento *es* el orden de apilamiento.
 */
export function SvgTooltip({ content, size }: SvgTooltipProps) {
  // El ancho se estima a partir de la longitud del texto. No es exacto —el
  // SVG no puede medir texto antes de pintarlo— pero los coeficientes están
  // calibrados para las fuentes del proyecto.
  const width = Math.max(content.title.length * 7.2, content.subtitle.length * 5.8) + 26;
  const height = 42;
  const margin = 4;

  let x = content.anchor.x + 18;
  let y = content.anchor.y - height / 2;

  if (x + width > size - margin) x = content.anchor.x - 18 - width;
  x = Math.max(margin, x);
  y = Math.min(Math.max(margin, y), size - margin - height);

  return (
    <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={9}
        fill={tooltip.bg}
        stroke={tooltip.border}
        strokeWidth={1}
      />
      <text x={x + 13} y={y + 17} fill={tooltip.title} fontSize={13.5} fontFamily="serif">
        {content.title}
      </text>
      <text x={x + 13} y={y + 32} fill={tooltip.subtitle} fontSize={10.5}>
        {content.subtitle}
      </text>
    </g>
  );
}
