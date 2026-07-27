import {
  QUADRANT_DEFS,
  hemisphereEastWest,
  hemisphereNorthSouth,
  quadrantReading,
  type BodyPosition,
  type NatalChart,
  type Quadrant,
} from '../astro';
import { Card, ScreenHeader, cardSurface } from '../components/Card';
import { QuadrantDiagram } from '../components/QuadrantDiagram';
import {
  creamAlpha,
  extraAccent,
  font,
  gold,
  goldAlpha,
  inputSurface,
  quadrantColors,
} from '../styles/tokens';

interface CuadrantesProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/**
 * Cuadrantes y hemisferios: dónde se concentra la energía de la carta.
 *
 * El diagrama SVG llega en la Fase 4, junto con la rueda natal: comparten
 * la misma geometría polar y los mismos tooltips accesibles, y construirlos
 * por separado duplicaría el trabajo.
 */
export function Cuadrantes({ chart, onOpenGlossary }: CuadrantesProps) {
  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader
        eyebrow="LA FORMA DE TU CIELO"
        title="Cuadrantes y hemisferios"
        description="Cómo se reparten tus planetas entre las cuatro grandes zonas del cielo revela hacia dónde se inclina tu energía."
        term="cuadrantes"
        about="los cuadrantes y hemisferios"
        onOpenGlossary={onOpenGlossary}
      />

      <Card style={{ marginBottom: 24, padding: 24 }}>
        <h2
          style={{
            fontSize: 11,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: goldAlpha(0.8),
            margin: '0 0 8px',
            fontWeight: 400,
            textAlign: 'center',
          }}
        >
          El mapa de tu cielo
        </h2>
        <p
          style={{
            fontSize: 12.5,
            lineHeight: 1.55,
            color: creamAlpha(0.6),
            margin: '0 auto 18px',
            maxWidth: 520,
            textAlign: 'center',
          }}
        >
          Cada glifo se ubica en su casa y cuadrante — en dorado los planetas, en azul los puntos
          calculados. Los sectores se dibujan iguales para que el mapa se lea sin torcerse; los
          grados exactos están en la rueda de «Carta natal».
        </p>

        <QuadrantDiagram chart={chart} onOpenGlossary={onOpenGlossary} />
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 14,
          marginBottom: 30,
        }}
      >
        {chart.quadrants.map((quadrant) => (
          <QuadrantCard key={quadrant.number} chart={chart} quadrant={quadrant} />
        ))}
      </div>

      <h2
        style={{
          fontFamily: font.serif,
          fontWeight: 500,
          fontSize: 26,
          margin: '0 0 6px',
          color: gold.cream,
          textAlign: 'center',
        }}
      >
        Tus hemisferios
      </h2>
      <p
        style={{
          fontSize: 13.5,
          lineHeight: 1.55,
          color: creamAlpha(0.6),
          margin: '0 auto 20px',
          maxWidth: 560,
          textAlign: 'center',
        }}
      >
        Dos ejes dividen tu cielo en mitades. El horizonte (Este–Oeste) separa lo personal de lo
        relacional; el meridiano (Norte–Sur) separa lo íntimo de lo público.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        <HemisphereCard
          title={`Norte (${chart.hemispheres.north.length}) · Sur (${chart.hemispheres.south.length})`}
          rows={[
            { label: 'Norte (casas I–VI)', bodies: chart.hemispheres.north },
            { label: 'Sur (casas VII–XII)', bodies: chart.hemispheres.south },
          ]}
          reading={hemisphereNorthSouth(chart)}
        />
        <HemisphereCard
          title={`Este (${chart.hemispheres.east.length}) · Oeste (${chart.hemispheres.west.length})`}
          rows={[
            { label: 'Este (casas X–III · ASC)', bodies: chart.hemispheres.east },
            { label: 'Oeste (casas IV–IX)', bodies: chart.hemispheres.west },
          ]}
          reading={hemisphereEastWest(chart)}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function QuadrantCard({ chart, quadrant }: { chart: NatalChart; quadrant: Quadrant }) {
  const color = quadrantColors[quadrant.number - 1]!;
  const def = QUADRANT_DEFS[quadrant.number - 1]!;
  const reading = quadrantReading(chart, quadrant.number);

  return (
    <article
      style={{
        background: cardSurface,
        // El borde se tiñe del color del cuadrante: es lo que enlazará estas
        // tarjetas con el diagrama SVG de la Fase 4.
        border: `1px solid ${quadrant.count > 0 ? color + '66' : goldAlpha(0.14)}`,
        borderRadius: 18,
        padding: 20,
      }}
    >
      <p
        style={{
          fontSize: 10.5,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: creamAlpha(0.45),
          margin: 0,
        }}
      >
        Cuadrante {quadrant.number} · {quadrant.range}
      </p>

      <h3 style={{ fontFamily: font.serif, fontWeight: 500, fontSize: 25, margin: '6px 0 2px', color }}>
        {quadrant.name}
      </h3>

      <p style={{ fontSize: 11.5, color: creamAlpha(0.45), margin: '0 0 10px' }}>{def.position}</p>

      <p style={{ fontSize: 13, lineHeight: 1.5, color: creamAlpha(0.68), margin: 0 }}>
        {def.description}
      </p>

      {quadrant.bodies.length > 0 ? (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px dashed ${goldAlpha(0.16)}` }}>
          <p
            style={{
              fontSize: 10.5,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: creamAlpha(0.45),
              margin: '0 0 9px',
            }}
          >
            Astros en esta zona
          </p>

          <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 6, listStyle: 'none', margin: 0, padding: 0 }}>
            {quadrant.bodies.map((body) => (
              <BodyChip key={body.key} body={body} />
            ))}
          </ul>

          <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.7), margin: '11px 0 0', textWrap: 'pretty' }}>
            {reading}
          </p>
        </div>
      ) : (
        <p style={{ fontSize: 12, fontStyle: 'italic', color: creamAlpha(0.4), margin: '14px 0 0' }}>
          Sin planetas — una zona que vives de forma más sutil, a través de sus regentes.
        </p>
      )}
    </article>
  );
}

function BodyChip({ body }: { body: BodyPosition }) {
  const accent = body.isExtra ? extraAccent : { solid: gold.base, surface: goldAlpha(0.1), border: goldAlpha(0.26) };

  return (
    <li
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: accent.surface,
        border: `1px solid ${accent.border}`,
        borderRadius: 20,
        padding: '4px 11px 4px 8px',
        fontSize: 12.5,
        color: creamAlpha(0.82),
      }}
    >
      <span aria-hidden="true" style={{ color: accent.solid, fontSize: 14 }}>
        {body.glyph}
      </span>
      {body.name}
    </li>
  );
}

function HemisphereCard({
  title,
  rows,
  reading,
}: {
  title: string;
  rows: readonly { label: string; bodies: readonly BodyPosition[] }[];
  reading: string;
}) {
  return (
    <Card style={{ padding: 22 }}>
      <h3
        style={{
          fontSize: 11,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: goldAlpha(0.8),
          margin: '0 0 14px',
          fontWeight: 400,
        }}
      >
        {title}
      </h3>

      {rows.map((row) => (
        <div
          key={row.label}
          style={{
            fontSize: 13,
            color: creamAlpha(0.75),
            marginBottom: 8,
            background: inputSurface,
            borderRadius: 10,
            padding: '9px 12px',
          }}
        >
          <span style={{ color: gold.base }}>{row.label}:</span>{' '}
          {row.bodies.length > 0 ? row.bodies.map((b) => b.name).join(', ') : '—'}
        </div>
      ))}

      <p style={{ fontSize: 13, lineHeight: 1.55, color: creamAlpha(0.7), margin: '12px 0 0', textWrap: 'pretty' }}>
        {reading}
      </p>
    </Card>
  );
}
