import { useState } from 'react';

import { QUADRANT_DEFS, ROMAN, type BodyPosition, type NatalChart } from '../astro';
import { extraAccent, gold, goldAlpha, quadrantColors } from '../styles/tokens';
import { InteractiveBody } from './wheel/InteractiveBody';
import { SvgTooltip, type TooltipContent } from './wheel/SvgTooltip';
import { placeBodies, polar, sectorPath, visualLongitude, type Point } from './wheel/geometry';

const SIZE = 350;
const CENTER: Point = { x: 175, y: 175 };
const R_OUTER = 148;

interface QuadrantDiagramProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/**
 * Mapa de cuadrantes.
 *
 * A diferencia de la rueda natal, aquí las doce casas se dibujan como
 * sectores **iguales** de 30°. Es una decisión de diseño, no un error: con
 * casas Placidus reales la cruz de ejes saldría torcida y el mapa perdería
 * legibilidad como esquema. Cada astro se reproyecta proporcionalmente
 * dentro de su casa real — ver `visualLongitude`.
 *
 * Los grados exactos están en la rueda natal, y la pantalla lo dice.
 */
export function QuadrantDiagram({ chart, onOpenGlossary }: QuadrantDiagramProps) {
  const [hovered, setHovered] = useState<TooltipContent | null>(null);

  const ascLon = chart.ascendant.lon;
  const at = (lon: number, radius: number) => polar(lon, radius, CENTER, ascLon);

  const allBodies = [...chart.planets, ...chart.extras];
  const placed = placeBodies(
    allBodies,
    (body) => visualLongitude(body.lon, body.house, chart.cusps, ascLon),
    CENTER,
    ascLon,
    { baseRadius: R_OUTER * 0.78, angularThreshold: 8, step: 15, radialThreshold: 15 },
  );

  const horizon = { from: at(ascLon, R_OUTER), to: at(ascLon + 180, R_OUTER) };
  const meridian = { from: at(ascLon + 270, R_OUTER), to: at(ascLon + 90, R_OUTER) };

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width="100%"
      xmlns="http://www.w3.org/2000/svg"
      role="group"
      aria-label="Mapa de cuadrantes. Cada astro es un botón: usa el tabulador para recorrerlos."
      style={{ display: 'block', maxWidth: SIZE, margin: '0 auto' }}
    >
      {chart.quadrants.map((quadrant, i) => {
        const key = `quadrant-${quadrant.number}`;
        const active = hovered?.id === key;
        const labelAt = at(ascLon + i * 90 + 45, R_OUTER * 0.62);

        return (
          <InteractiveBody
            key={key}
            id={key}
            label={`Cuadrante ${quadrant.number}, ${quadrant.name}, ${quadrant.range}, ${quadrant.count} planetas`}
            active={active}
            onActivate={() => onOpenGlossary('cuadrantes')}
            onEnter={() =>
              setHovered({
                id: key,
                anchor: labelAt,
                title: `${quadrant.name} · C${quadrant.number}`,
                subtitle: quadrant.range,
              })
            }
            onLeave={() => setHovered(null)}
          >
            <path
              d={sectorPath(ascLon + i * 90, ascLon + (i + 1) * 90, R_OUTER, CENTER, ascLon)}
              fill={quadrantColors[i]}
              opacity={active ? 0.26 : 0.1}
            />
          </InteractiveBody>
        );
      })}

      <circle
        cx={CENTER.x}
        cy={CENTER.y}
        r={R_OUTER}
        fill="none"
        stroke={goldAlpha(0.4)}
        strokeWidth={1.2}
      />

      {/* Horizonte (ASC–DSC) y meridiano (MC–IC). */}
      <line
        x1={horizon.from.x}
        y1={horizon.from.y}
        x2={horizon.to.x}
        y2={horizon.to.y}
        stroke="rgba(244,233,200,0.55)"
        strokeWidth={1.4}
      />
      <line
        x1={meridian.from.x}
        y1={meridian.from.y}
        x2={meridian.to.x}
        y2={meridian.to.y}
        stroke="rgba(244,233,200,0.32)"
        strokeWidth={1}
      />

      <g aria-hidden="true" fill={gold.base} fontSize={11}>
        <text x={CENTER.x} y={15} textAnchor="middle" letterSpacing="0.16em">
          SUR
        </text>
        <text x={CENTER.x} y={SIZE - 5} textAnchor="middle" letterSpacing="0.16em">
          NORTE
        </text>
        <text x={8} y={CENTER.y - 3} textAnchor="start" letterSpacing="0.08em">
          ESTE
        </text>
        <text x={8} y={CENTER.y + 12} textAnchor="start" fontSize={9} fill="rgba(244,233,200,0.5)">
          ASC ▸
        </text>
        <text x={SIZE - 8} y={CENTER.y - 3} textAnchor="end" letterSpacing="0.08em">
          OESTE
        </text>
      </g>

      {chart.quadrants.map((quadrant, i) => {
        const labelAt = at(ascLon + i * 90 + 45, R_OUTER * 0.5);
        return (
          <g key={`label-${quadrant.number}`} aria-hidden="true" style={{ pointerEvents: 'none' }}>
            <text
              x={labelAt.x}
              y={labelAt.y - 7}
              fill={quadrantColors[i]}
              fontSize={22}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="serif"
            >
              C{quadrant.number}
            </text>
            <text
              x={labelAt.x}
              y={labelAt.y + 13}
              fill={gold.cream}
              fontSize={12.5}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {QUADRANT_DEFS[i]!.name}
            </text>
          </g>
        );
      })}

      {placed.map(({ body, position }) => {
        const key = `body-${body.key}`;
        const active = hovered?.id === key;
        const accent = body.isExtra ? extraAccent.solid : gold.cream;

        return (
          <InteractiveBody
            key={key}
            id={key}
            label={describeBody(body)}
            active={active}
            onActivate={() => onOpenGlossary(`${body.isExtra ? 'extra' : 'planet'}.${body.key}`)}
            onEnter={() =>
              setHovered({
                id: key,
                anchor: position,
                title: `${body.name}  ${body.glyph}`,
                subtitle: `${body.signGlyph} ${body.signName} · Casa ${ROMAN[body.house - 1]}`,
              })
            }
            onLeave={() => setHovered(null)}
            // El diagrama tiene viewBox 350: en móvil escala ~0.99, así que
            // 13 unidades ya son 13px. Aun así se amplía a 20 para llegar
            // a los 24px de objetivo táctil recomendado.
            hitArea={{ cx: position.x, cy: position.y, r: 20 }}
          >
            <circle
              cx={position.x}
              cy={position.y}
              r={active ? 13 : 10}
              fill={active ? goldAlpha(0.28) : 'rgba(20,14,41,0.92)'}
              stroke={active ? gold.cream : body.isExtra ? extraAccent.border : goldAlpha(0.5)}
              strokeWidth={active ? 1.6 : 1}
              strokeDasharray={body.isExtra ? '2 2' : undefined}
            />
            <text
              x={position.x}
              y={position.y}
              fill={accent}
              fontSize={active ? 15 : 13}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="serif"
              style={{ pointerEvents: 'none' }}
              aria-hidden="true"
            >
              {body.glyph}
            </text>
          </InteractiveBody>
        );
      })}

      {hovered && <SvgTooltip content={hovered} size={SIZE} />}
    </svg>
  );
}

const describeBody = (body: BodyPosition) =>
  `${body.name} en ${body.signName}, Casa ${ROMAN[body.house - 1]}`;
