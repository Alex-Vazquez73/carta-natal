import { useState } from 'react';

import {
  ROMAN,
  SIGNS,
  norm,
  type BodyPosition,
  type NatalChart,
} from '../astro';
import { aspectColors, extraAccent, gold, goldAlpha } from '../styles/tokens';
import { InteractiveBody, MIN_HIT_RADIUS } from './wheel/InteractiveBody';
import { SvgTooltip, type TooltipContent } from './wheel/SvgTooltip';
import { placeBodies, polar, type Point } from './wheel/geometry';

/** Lado del `viewBox`. Todas las medidas de abajo son relativas a él. */
const SIZE = 620;
const CENTER: Point = { x: 310, y: 310 };

/** Radios de los anillos, de fuera a dentro. */
const R = {
  outer: 298,
  signInner: 200,
  signGlyphs: 277,
  houseBand: 158,
  houseInner: 116,
  planets: 228,
  ascMarker: 308,
  ascLabel: 315,
} as const;

interface NatalWheelProps {
  chart: NatalChart;
  /** Abre la entrada de glosario de un astro al activarlo. */
  onOpenGlossary: (term: string) => void;
  /** `id` del elemento SVG, para poder exportarlo. */
  id?: string;
}

/**
 * Rueda natal.
 *
 * Anillo exterior: los doce signos en sus 30° absolutos fijos. Anillo
 * interior: las cúspides Placidus **reales**, de tamaño desigual. Que ambos
 * anillos no coincidan es el punto: es lo que hace visible que las casas no
 * empiezan en el borde de un signo.
 *
 * Cada astro es interactivo con ratón, teclado y táctil — ver
 * `InteractiveBody`.
 */
export function NatalWheel({ chart, onOpenGlossary, id = 'natal-wheel' }: NatalWheelProps) {
  const [hovered, setHovered] = useState<TooltipContent | null>(null);

  const ascLon = chart.ascendant.lon;
  const at = (lon: number, radius: number) => polar(lon, radius, CENTER, ascLon);

  // Planetas y extras comparten el mapa de posiciones ocupadas, para que un
  // nodo no se dibuje encima de un planeta.
  const occupied: { lon: number; radius: number }[] = [];
  const placement = {
    baseRadius: R.planets,
    angularThreshold: 7,
    step: 18,
    radialThreshold: 16,
  };

  const planets = placeBodies(chart.planets, (p) => p.lon, CENTER, ascLon, placement, occupied);
  const extras = placeBodies(chart.extras, (p) => p.lon, CENTER, ascLon, placement, occupied);

  const describe = (body: BodyPosition) =>
    `${body.name} en ${body.signName}, ${body.degree} grados ${body.minute} minutos, Casa ${ROMAN[body.house - 1]}`;

  const show = (body: BodyPosition, key: string, position: Point) =>
    setHovered({
      id: key,
      anchor: position,
      title: `${body.name}  ${body.glyph}`,
      subtitle: `${body.signGlyph} ${body.signName} · ${body.degree}° · Casa ${ROMAN[body.house - 1]}`,
    });

  return (
    <svg
      id={id}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width="100%"
      xmlns="http://www.w3.org/2000/svg"
      role="group"
      aria-label={`Rueda natal de ${chart.birth.name || 'la carta'}. Cada astro es un botón: usa el tabulador para recorrerlos.`}
      style={{ display: 'block', maxWidth: SIZE, margin: '0 auto' }}
    >
      {/* Fondo del disco. Va primero: en SVG el orden del documento es el
          orden de apilamiento. */}
      <circle cx={CENTER.x} cy={CENTER.y} r={R.outer} fill="rgba(10,7,22,0.5)" />

      {[R.outer, 256, R.signInner, R.houseInner].map((radius, i) => (
        <circle
          key={radius}
          cx={CENTER.x}
          cy={CENTER.y}
          r={radius}
          fill="none"
          stroke={goldAlpha(i === 0 ? 0.55 : 0.3)}
          strokeWidth={i === 0 ? 1.4 : 1}
        />
      ))}

      {/* ── Anillo de signos: fronteras fijas cada 30° ───────── */}
      {SIGNS.map((sign, k) => {
        const boundary = k * 30;
        const from = at(boundary, R.signInner);
        const to = at(boundary, R.outer);
        const glyphAt = at(boundary + 15, R.signGlyphs);

        return (
          <g key={sign.name}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={goldAlpha(0.3)} strokeWidth={1} />
            <text
              x={glyphAt.x}
              y={glyphAt.y}
              fill={gold.base}
              fontSize={22}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="serif"
              aria-hidden="true"
            >
              {sign.glyph}
            </text>
          </g>
        );
      })}

      {/* Banda que asienta visualmente el anillo de casas. */}
      <circle
        cx={CENTER.x}
        cy={CENTER.y}
        r={R.houseBand}
        fill="none"
        stroke={goldAlpha(0.1)}
        strokeWidth={44}
      />

      {/* ── Anillo de casas: cúspides Placidus reales ────────── */}
      {chart.cusps.map((cusp, k) => {
        const span = norm(chart.cusps[(k + 1) % 12]! - cusp);
        // Casas I, IV, VII y X son los cuatro ángulos: se marcan más.
        const angular = k % 3 === 0;
        const from = at(cusp, R.houseInner);
        const to = at(cusp, R.signInner);
        const numberAt = at(cusp + span / 2, R.houseBand);

        return (
          <g key={`house-${k}`}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={goldAlpha(angular ? 0.5 : 0.22)}
              strokeWidth={angular ? 1.4 : 1}
            />
            <circle
              cx={numberAt.x}
              cy={numberAt.y}
              r={13}
              fill="rgba(12,8,28,0.94)"
              stroke={goldAlpha(angular ? 0.6 : 0.3)}
              strokeWidth={1}
            />
            <text
              x={numberAt.x}
              y={numberAt.y}
              fill={angular ? gold.cream : gold.base}
              fontSize={13.5}
              fontWeight={angular ? 600 : 400}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="serif"
              aria-hidden="true"
            >
              {ROMAN[k]}
            </text>
          </g>
        );
      })}

      {/* ── Ejes: Ascendente y Medio Cielo ───────────────────── */}
      <AxisMarker label="ASC" lon={ascLon} at={at} strong />
      <AxisMarker label="MC" lon={chart.cusps[9]!} at={at} />

      {/* ── Líneas de aspecto, en el disco central ───────────── */}
      {chart.aspects.map((aspect) => {
        const a = chart.planets.find((p) => p.key === aspect.a);
        const b = chart.planets.find((p) => p.key === aspect.b);
        if (!a || !b) return null;

        const from = at(a.lon, R.houseInner);
        const to = at(b.lon, R.houseInner);

        return (
          <line
            key={`${aspect.a}-${aspect.b}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={aspectColors[aspect.type]}
            strokeWidth={1}
            opacity={0.45}
          />
        );
      })}

      {/* ── Astros ──────────────────────────────────────────── */}
      {planets.map(({ body, position, radius }) => {
        const key = `planet-${body.key}`;
        const active = hovered?.id === key;
        const tick1 = at(body.lon, R.signInner);
        const tick2 = at(body.lon, 210);
        const degreeAt = at(body.lon, radius > 215 ? radius + 17 : radius - 17);

        return (
          <g key={key}>
            <line
              x1={tick1.x}
              y1={tick1.y}
              x2={tick2.x}
              y2={tick2.y}
              stroke={goldAlpha(0.5)}
              strokeWidth={1}
            />
            <InteractiveBody
              id={key}
              label={describe(body)}
              active={active}
              onActivate={() => onOpenGlossary(`planet.${body.key}`)}
              onEnter={() => show(body, key, position)}
              onLeave={() => setHovered(null)}
              hitArea={{ cx: position.x, cy: position.y, r: MIN_HIT_RADIUS }}
            >
              <circle
                cx={position.x}
                cy={position.y}
                r={active ? 17 : 13}
                fill={active ? goldAlpha(0.25) : 'rgba(20,14,41,0.9)'}
                stroke={active ? gold.cream : goldAlpha(0.45)}
                strokeWidth={active ? 1.8 : 1}
              />
              <text
                x={position.x}
                y={position.y}
                fill={gold.cream}
                fontSize={active ? 19 : 17}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="serif"
                style={{ pointerEvents: 'none' }}
                aria-hidden="true"
              >
                {body.glyph}
              </text>
            </InteractiveBody>
            <text
              x={degreeAt.x}
              y={degreeAt.y}
              fill="rgba(244,239,224,0.55)"
              fontSize={9}
              textAnchor="middle"
              dominantBaseline="central"
              style={{ pointerEvents: 'none' }}
              aria-hidden="true"
            >
              {body.degree}°
            </text>
          </g>
        );
      })}

      {extras.map(({ body, position }) => {
        const key = `extra-${body.key}`;
        const active = hovered?.id === key;
        const tick1 = at(body.lon, R.signInner);
        const tick2 = at(body.lon, 210);

        return (
          <g key={key}>
            <line
              x1={tick1.x}
              y1={tick1.y}
              x2={tick2.x}
              y2={tick2.y}
              stroke="rgba(150,180,220,0.45)"
              strokeWidth={1}
            />
            <InteractiveBody
              id={key}
              label={describe(body)}
              active={active}
              onActivate={() => onOpenGlossary(`extra.${body.key}`)}
              onEnter={() => show(body, key, position)}
              onLeave={() => setHovered(null)}
              hitArea={{ cx: position.x, cy: position.y, r: MIN_HIT_RADIUS }}
            >
              <circle
                cx={position.x}
                cy={position.y}
                r={active ? 16 : 12}
                fill={active ? 'rgba(150,180,220,0.25)' : 'rgba(16,12,34,0.92)'}
                stroke={active ? '#cddcf0' : extraAccent.border}
                strokeWidth={active ? 1.7 : 1}
                // El trazo discontinuo distingue los puntos calculados de
                // los planetas incluso en la exportación en blanco y negro.
                strokeDasharray="2 2"
              />
              <text
                x={position.x}
                y={position.y}
                fill="#cddcf0"
                fontSize={active ? 17 : 15}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="serif"
                style={{ pointerEvents: 'none' }}
                aria-hidden="true"
              >
                {body.glyph}
              </text>
            </InteractiveBody>
          </g>
        );
      })}

      <text
        x={CENTER.x}
        y={CENTER.y}
        fill={goldAlpha(0.5)}
        fontSize={30}
        textAnchor="middle"
        dominantBaseline="central"
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        ✦
      </text>

      {/* Último hijo: sin z-index en SVG, el orden del documento manda. */}
      {hovered && <SvgTooltip content={hovered} size={SIZE} />}
    </svg>
  );
}

function AxisMarker({
  label,
  lon,
  at,
  strong = false,
}: {
  label: string;
  lon: number;
  at: (lon: number, radius: number) => Point;
  strong?: boolean;
}) {
  const from = at(lon, R.signInner);
  const to = at(lon, R.ascMarker);
  const textAt = at(lon, R.ascLabel);

  return (
    <g aria-hidden="true">
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={strong ? gold.cream : 'rgba(244,233,200,0.75)'}
        strokeWidth={strong ? 2 : 1.6}
      />
      <text
        x={strong ? textAt.x - 6 : textAt.x}
        y={strong ? textAt.y : textAt.y - 4}
        fill={gold.cream}
        fontSize={13}
        textAnchor={strong ? 'end' : 'middle'}
        dominantBaseline="central"
      >
        {label}
      </text>
    </g>
  );
}
