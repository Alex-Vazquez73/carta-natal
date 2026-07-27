import {
  formatDegree,
  planetReading,
  type BodyPosition,
  type House,
  type NatalChart,
} from '../astro';
import { ScreenHeader, cardSurface } from '../components/Card';
import { InfoButton } from '../components/InfoButton';
import { creamAlpha, font, gold, goldAlpha } from '../styles/tokens';

interface CasasProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/**
 * Las doce casas, con su cúspide real y los astros que contienen.
 *
 * Muestra el grado exacto de cada cúspide, que el prototipo omitía. Bajo
 * Placidus las casas no miden 30°, así que saber dónde empieza cada una es
 * la única forma de entender por qué un planeta cae donde cae.
 */
export function Casas({ chart, onOpenGlossary }: CasasProps) {
  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader
        eyebrow="LOS DOCE ESCENARIOS DE TU VIDA"
        title="Las doce casas"
        description="Cada casa es un área de la vida. Los planetas que la habitan muestran dónde se concentra tu energía."
        term="casas"
        about="las doce casas"
        onOpenGlossary={onOpenGlossary}
      />

      {chart.houseSystem === 'whole-sign' && (
        <p
          style={{
            maxWidth: 620,
            margin: '0 auto 24px',
            fontSize: 13,
            lineHeight: 1.55,
            color: creamAlpha(0.7),
            border: `1px solid ${goldAlpha(0.28)}`,
            borderRadius: 12,
            padding: '12px 16px',
            textAlign: 'center',
          }}
        >
          <span aria-hidden="true" style={{ color: gold.base }}>
            ✦{' '}
          </span>
          Estas casas usan el sistema de signo completo, no Placidus: en tu latitud de nacimiento
          hay grados del zodiaco que nunca salen ni se ponen, y Placidus no tiene solución.
        </p>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 14,
          marginTop: 26,
        }}
      >
        {chart.houses.map((house) => (
          <HouseCard key={house.number} house={house} onOpenGlossary={onOpenGlossary} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function HouseCard({
  house,
  onOpenGlossary,
}: {
  house: House;
  onOpenGlossary: (term: string) => void;
}) {
  const occupied = house.bodies.length > 0;

  return (
    <article
      style={{
        background: cardSurface,
        // Las casas ocupadas se marcan más: es la señal visual de dónde
        // está la energía de la carta.
        border: `1px solid ${goldAlpha(occupied ? 0.4 : 0.14)}`,
        borderRadius: 18,
        padding: 20,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginBottom: 12 }}>
        <div
          aria-hidden="true"
          style={{
            flexShrink: 0,
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: `1px solid ${goldAlpha(0.4)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: font.serif,
            fontSize: 24,
            color: gold.base,
            background: goldAlpha(0.06),
          }}
        >
          {house.roman}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {/*
             * El número de casa se anuncia vía `aria-label`, no con un span
             * oculto. Concatenar «Casa I: » + «Personalidad» produce el nombre
             * accesible «Casa I:Personalidad» pegado: el cálculo del nombre
             * recorta los espacios de cada nodo antes de unirlos. Con
             * `aria-label` la cadena es exactamente la que se decide aquí.
             *
             * El número sigue visible en el círculo de al lado, que es
             * `aria-hidden` justamente para no duplicarlo.
             */}
            <h2
              aria-label={`Casa ${house.roman}: ${house.name}`}
              style={{ fontSize: 16, color: gold.cream, margin: 0, fontWeight: 400 }}
            >
              {house.name}
            </h2>
            <InfoButton
              term={`house.${house.number}`}
              about={`la casa ${house.roman}, ${house.name.toLowerCase()}`}
              onOpen={onOpenGlossary}
              size={17}
            />
          </div>

          <p style={{ fontSize: 12.5, color: creamAlpha(0.5), margin: 0 }}>
            Cúspide en {formatDegree({ ...cuspParts(house), signName: house.signName })}{' '}
            <span aria-hidden="true">{house.signGlyph}</span>
          </p>
        </div>
      </div>

      <p style={{ fontSize: 13, lineHeight: 1.5, color: creamAlpha(0.66), margin: '0 0 12px' }}>
        {house.theme}
      </p>

      {occupied ? (
        <ul
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
            borderTop: `1px solid ${goldAlpha(0.14)}`,
            paddingTop: 12,
            listStyle: 'none',
            paddingLeft: 0,
            margin: 0,
          }}
        >
          {house.bodies.map((body) => (
            <HouseBody key={body.key} body={body} onOpenGlossary={onOpenGlossary} />
          ))}
        </ul>
      ) : (
        <p style={{ fontSize: 12, fontStyle: 'italic', color: creamAlpha(0.4), margin: 0 }}>
          Casa en silencio — se vive a través de su regente.
        </p>
      )}
    </article>
  );
}

function HouseBody({
  body,
  onOpenGlossary,
}: {
  body: BodyPosition;
  onOpenGlossary: (term: string) => void;
}) {
  // Los puntos calculados se distinguen en azul de los planetas en dorado:
  // no son astros y no cuentan en el balance elemental.
  const accent = body.isExtra ? '#a9c6e6' : gold.base;
  const term = `${body.isExtra ? 'extra' : 'planet'}.${body.key}`;

  return (
    <li style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: 30,
          height: 30,
          borderRadius: '50%',
          background: body.isExtra ? 'rgba(150,180,220,0.1)' : goldAlpha(0.1),
          border: `1px solid ${body.isExtra ? 'rgba(150,180,220,0.32)' : goldAlpha(0.32)}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
          color: accent,
        }}
      >
        {body.glyph}
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, color: gold.cream }}>
            {body.name}{' '}
            <span style={{ color: creamAlpha(0.55) }}>
              en {body.signName} <span aria-hidden="true">{body.signGlyph}</span>
            </span>
          </span>
          <InfoButton term={term} about={body.name} onOpen={onOpenGlossary} size={15} />
        </div>
        <p
          style={{
            fontSize: 12.5,
            lineHeight: 1.5,
            color: creamAlpha(0.7),
            margin: '4px 0 0',
            textWrap: 'pretty',
          }}
        >
          {planetReading(body)}
        </p>
      </div>
    </li>
  );
}

/** Descompone la cúspide en grado y minuto para formatearla. */
function cuspParts(house: House): { degree: number; minute: number } {
  const within = house.cusp - house.signIndex * 30;
  const degree = Math.floor(within);
  return { degree, minute: Math.floor((within - degree) * 60) };
}
