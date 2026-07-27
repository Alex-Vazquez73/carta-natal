import {
  ELEMENT_DESCRIPTIONS,
  ELEMENT_GLYPHS,
  MODALITY_DESCRIPTIONS,
  PLANET_TINTS,
  SIGNS,
  bigThree,
  elementReading,
  type Distribution,
  type ElementKey,
  type ModalityKey,
  type NatalChart,
  type PlanetKey,
} from '../astro';
import { Card, ProgressBar, SectionHeading, cardSurface } from '../components/Card';
import { InfoButton } from '../components/InfoButton';
import { creamAlpha, elementColors, font, gold, goldAlpha, inputSurface } from '../styles/tokens';

interface CartaProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/**
 * Pantalla principal: los tres grandes, el reparto elemental y las modalidades.
 *
 * Es la primera que ve el usuario tras generar la carta, así que resume lo
 * esencial antes de entrar en el detalle de casas y aspectos.
 */
export function Carta({ chart, onOpenGlossary }: CartaProps) {
  const three = bigThree(chart);

  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 28,
        }}
      >
        {three.map((big) => (
          <BigThreeCard key={big.term} big={big} onOpenGlossary={onOpenGlossary} />
        ))}
      </div>

      <Card style={{ marginBottom: 18 }}>
        <SectionHeading term="elementos" about="los cuatro elementos" onOpenGlossary={onOpenGlossary}>
          Tus cuatro elementos
        </SectionHeading>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 18,
          }}
        >
          {chart.elements.map((element) => (
            <ElementBlock key={element.key} element={element} />
          ))}
        </div>

        <p
          style={{
            fontSize: 14,
            lineHeight: 1.6,
            color: creamAlpha(0.82),
            margin: '22px 0 0',
            paddingTop: 18,
            borderTop: `1px solid ${goldAlpha(0.14)}`,
            textWrap: 'pretty',
          }}
        >
          {elementReading(chart)}
        </p>
      </Card>

      <Card>
        <SectionHeading
          term="modalidades"
          about="las modalidades"
          onOpenGlossary={onOpenGlossary}
          style={{ marginBottom: 18 }}
        >
          Tus modalidades
        </SectionHeading>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {chart.modalities.map((modality) => (
            <ModalityCard key={modality.key} modality={modality} />
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function BigThreeCard({
  big,
  onOpenGlossary,
}: {
  big: ReturnType<typeof bigThree>[number];
  onOpenGlossary: (term: string) => void;
}) {
  return (
    <article
      style={{
        position: 'relative',
        background: cardSurface,
        border: `1px solid ${goldAlpha(0.25)}`,
        borderRadius: 20,
        padding: '26px 22px',
        textAlign: 'center',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 13, right: 13 }}>
        <InfoButton term={big.term} about={big.label.toLowerCase()} onOpen={onOpenGlossary} />
      </div>

      <h3
        style={{
          fontSize: 11,
          letterSpacing: '0.26em',
          textTransform: 'uppercase',
          color: goldAlpha(0.8),
          margin: 0,
          fontWeight: 400,
        }}
      >
        {big.label}
      </h3>

      <div
        aria-hidden="true"
        style={{
          fontFamily: font.serif,
          fontSize: 58,
          lineHeight: 1,
          margin: '12px 0 4px',
          color: gold.cream,
        }}
      >
        {big.glyph}
      </div>

      <p style={{ fontFamily: font.serif, fontSize: 27, color: gold.base, margin: 0 }}>
        {big.signName}
      </p>
      <p style={{ fontSize: 12.5, color: creamAlpha(0.5), margin: '2px 0 0' }}>{big.degree}</p>
      <p
        style={{
          fontSize: 13.5,
          lineHeight: 1.55,
          color: creamAlpha(0.78),
          margin: '14px 0 0',
          textWrap: 'pretty',
        }}
      >
        {big.text}
      </p>
    </article>
  );
}

function ElementBlock({ element }: { element: Distribution<ElementKey> }) {
  const colors = elementColors[element.key];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: 7,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: gold.cream }}>
          <span aria-hidden="true" style={{ fontSize: 17 }}>
            {ELEMENT_GLYPHS[element.key]}
          </span>
          {element.name}
        </span>
        <span style={{ fontFamily: font.serif, fontSize: 22, color: colors.solid }}>
          {element.pct}%
        </span>
      </div>

      <ProgressBar
        value={element.pct}
        fill={colors.gradient}
        label={`${element.name}: ${element.pct}% de tu carta`}
      />

      <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.62), margin: '9px 0 0' }}>
        {ELEMENT_DESCRIPTIONS[element.key]}
      </p>

      {element.bodies.length > 0 && (
        <ul
          style={{
            marginTop: 11,
            paddingTop: 10,
            borderTop: `1px dashed ${goldAlpha(0.16)}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            listStyle: 'none',
            paddingLeft: 0,
            marginBottom: 0,
          }}
        >
          {element.bodies.map((body) => (
            <ElementContributor
              key={body.key}
              body={body}
              color={colors.solid}
              // La parte de cada astro dentro del elemento, no dentro de la
              // carta: por eso se divide entre el total del elemento.
              share={Math.round((body.weight / element.count) * 100)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ElementContributor({
  body,
  color,
  share,
}: {
  body: Distribution<ElementKey>['bodies'][number];
  color: string;
  share: number;
}) {
  const tint = PLANET_TINTS[body.key as PlanetKey | 'asc'] ?? '';

  return (
    <li style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12.5,
            color: creamAlpha(0.82),
          }}
        >
          <span aria-hidden="true" style={{ color, fontSize: 14, width: 16, textAlign: 'center', flexShrink: 0 }}>
            {body.glyph}
          </span>
          {body.name}
        </span>
        {tint && (
          <span
            style={{
              fontSize: 11,
              fontStyle: 'italic',
              color: creamAlpha(0.5),
              paddingLeft: 23,
            }}
          >
            {tint}
          </span>
        )}
      </span>
      <span style={{ fontFamily: font.serif, fontSize: 15, color, flexShrink: 0 }}>{share}%</span>
    </li>
  );
}

function ModalityCard({ modality }: { modality: Distribution<ModalityKey> }) {
  return (
    <div
      style={{
        flex: '1 1 160px',
        background: inputSurface,
        border: `1px solid ${goldAlpha(0.16)}`,
        borderRadius: 14,
        padding: '16px 18px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 15, color: gold.cream }}>{modality.name}</span>
        <span style={{ fontFamily: font.serif, fontSize: 21, color: gold.base }}>
          {modality.pct}%
        </span>
      </div>
      <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.6), margin: '7px 0 0' }}>
        {MODALITY_DESCRIPTIONS[modality.key]}
      </p>
    </div>
  );
}

export { SIGNS };
