import { useState, type FormEvent } from 'react';

import {
  SIGNS,
  compatibleSigns,
  computeSynastry,
  makeChart,
  oppositeSign,
  sharedElementText,
  synastryHighlightText,
  type NatalChart,
  type Place,
  type SynastryResult,
} from '../astro';
import { Card, ScreenHeader, cardSurface } from '../components/Card';
import { CityAutocomplete } from '../components/CityAutocomplete';
import { Field } from '../components/Field';
import { useHover } from '../hooks/useHover';
import {
  aspectColors,
  creamAlpha,
  ctaDisabled,
  ctaGradient,
  elementColors,
  font,
  gold,
  goldAlpha,
  inputSurface,
  onGold,
  radius,
  surfaceAlpha,
  tracking,
} from '../styles/tokens';

interface ConexionProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/**
 * Conexión: afinidades del signo solar y sinastría con una segunda persona.
 *
 * El cálculo vive entero en `astro/synastry.ts` desde la Fase 1, testeado y
 * verificado como simétrico. Esta pantalla es solo interfaz.
 */
export function Conexion({ chart, onOpenGlossary }: ConexionProps) {
  const [synastry, setSynastry] = useState<SynastryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sun = chart.planets[0]!;
  const affinities = compatibleSigns(sun.signIndex);
  const opposite = oppositeSign(sun.signIndex);

  function handleCompute(name: string, date: string, time: string, place: Place) {
    try {
      const other = makeChart(name, date, time, place);
      setSynastry(computeSynastry(chart, other));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo calcular la sinastría.');
    }
  }

  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader
        eyebrow="DOS CIELOS QUE SE ENCUENTRAN"
        title="Conexión"
        description="Descubre tus signos más afines y revela la sinastría con alguien especial."
      />

      <SectionTitle>Tus 3 signos más afines</SectionTitle>
      <SectionLead>
        Las energías del zodiaco que mejor resuenan con tu Sol en {sun.signName}.
      </SectionLead>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 14,
          marginBottom: 36,
        }}
      >
        {affinities.map((affinity, index) => (
          <article
            key={affinity.signIndex}
            style={{
              position: 'relative',
              background: cardSurface,
              border: `1px solid ${goldAlpha(0.25)}`,
              borderRadius: 18,
              padding: '24px 20px',
              textAlign: 'center',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 12,
                left: 14,
                fontFamily: font.serif,
                fontSize: 26,
                color: goldAlpha(0.35),
              }}
            >
              {index + 1}
            </span>

            <div
              aria-hidden="true"
              style={{
                fontFamily: font.serif,
                fontSize: 44,
                lineHeight: 1,
                color: elementColors[SIGNS[affinity.signIndex]!.element].solid,
              }}
            >
              {affinity.signGlyph}
            </div>

            <h3
              style={{
                fontFamily: font.serif,
                fontWeight: 500,
                fontSize: 24,
                margin: '8px 0 2px',
                color: gold.cream,
              }}
            >
              <span className="sr-only">Afinidad número {index + 1}: </span>
              {affinity.signName}
            </h3>

            <p
              style={{
                fontSize: 11,
                letterSpacing: tracking.label,
                textTransform: 'uppercase',
                color: goldAlpha(0.75),
                margin: '0 0 10px',
              }}
            >
              {affinity.relation}
            </p>

            <p
              style={{
                fontSize: 12.5,
                lineHeight: 1.55,
                color: creamAlpha(0.7),
                margin: 0,
                textWrap: 'pretty',
              }}
            >
              {affinity.text}
            </p>
          </article>
        ))}
      </div>

      <SectionTitle>Tu signo opuesto</SectionTitle>
      <SectionLead>
        El otro extremo de tu eje zodiacal — la energía que te complementa y te completa.
      </SectionLead>

      <Card style={{ marginBottom: 36, textAlign: 'center' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 22,
            flexWrap: 'wrap',
            marginBottom: 16,
          }}
        >
          <AxisSign glyph={sun.signGlyph} name={sun.signName} element={sun.element} />
          <span aria-hidden="true" style={{ fontSize: 26, color: goldAlpha(0.6) }}>
            ⟷
          </span>
          <AxisSign
            glyph={opposite.signGlyph}
            name={opposite.signName}
            element={opposite.element}
          />
        </div>

        <p
          style={{
            fontSize: 13.5,
            lineHeight: 1.6,
            color: creamAlpha(0.75),
            margin: '0 auto',
            maxWidth: 620,
            textWrap: 'pretty',
          }}
        >
          {opposite.text}
        </p>
      </Card>

      <SectionTitle>Sinastría · vuestra conexión</SectionTitle>

      {synastry ? (
        <SynastryResultView
          result={synastry}
          onReset={() => {
            setSynastry(null);
            setError(null);
          }}
        />
      ) : (
        <SynastryForm onCompute={handleCompute} error={error} onOpenGlossary={onOpenGlossary} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2
      style={{
        fontFamily: font.serif,
        fontWeight: 500,
        fontSize: 26,
        margin: '0 0 4px',
        color: gold.cream,
        textAlign: 'center',
      }}
    >
      {children}
    </h2>
  );
}

function SectionLead({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: 13.5,
        lineHeight: 1.5,
        color: creamAlpha(0.6),
        margin: '0 auto 18px',
        maxWidth: 560,
        textAlign: 'center',
      }}
    >
      {children}
    </p>
  );
}

function AxisSign({
  glyph,
  name,
  element,
}: {
  glyph: string;
  name: string;
  element: keyof typeof elementColors;
}) {
  return (
    <div>
      <div
        aria-hidden="true"
        style={{
          fontFamily: font.serif,
          fontSize: 46,
          lineHeight: 1,
          color: elementColors[element].solid,
        }}
      >
        {glyph}
      </div>
      <p style={{ fontFamily: font.serif, fontSize: 22, color: gold.cream, margin: '4px 0 0' }}>
        {name}
      </p>
    </div>
  );
}

// ── Formulario de la segunda persona ─────────────────────────

function SynastryForm({
  onCompute,
  error,
  onOpenGlossary,
}: {
  onCompute: (name: string, date: string, time: string, place: Place) => void;
  error: string | null;
  onOpenGlossary: (term: string) => void;
}) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('12:00');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);

  const ready = Boolean(date && time && place);
  const hover = useHover(ready ? { transform: 'translateY(-2px)' } : {});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || !place) return;
    onCompute(name, date, time, place);
  }

  return (
    <Card>
      <p
        style={{
          fontSize: 13.5,
          lineHeight: 1.55,
          color: creamAlpha(0.7),
          margin: '0 0 20px',
          textAlign: 'center',
        }}
      >
        Ingresa los datos de nacimiento de la otra persona para tejer vuestras dos cartas en una
        sola lectura.
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field
            label="Su nombre"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="¿Cómo se llama?"
          />

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <Field
              label="Su fecha de nacimiento"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min="1900-01-01"
              max="2035-12-31"
              required
              containerStyle={{ flex: '1 1 150px' }}
            />
            <Field
              label="Su hora"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
              containerStyle={{ flex: '1 1 120px' }}
              hint="Si no la sabes, 12:00 es la convención."
            />
          </div>

          <CityAutocomplete
            label="Su lugar de nacimiento"
            value={placeQuery}
            onQueryChange={(q) => {
              setPlaceQuery(q);
              setPlace(null);
            }}
            onSelect={(p) => {
              setPlace(p);
              setPlaceQuery(p.name);
            }}
            selected={place}
          />
        </div>

        <button
          type="submit"
          disabled={!ready}
          {...hover.props}
          style={{
            marginTop: 22,
            width: '100%',
            cursor: ready ? 'pointer' : 'not-allowed',
            border: 'none',
            borderRadius: radius.button,
            padding: 16,
            fontFamily: font.sans,
            fontSize: 15,
            fontWeight: 500,
            letterSpacing: tracking.button,
            textTransform: 'uppercase',
            color: onGold,
            background: ready ? ctaGradient : ctaDisabled,
            opacity: ready ? 1 : 0.5,
            transition: 'transform 0.2s, opacity 0.2s',
            ...hover.style,
          }}
        >
          ✦ &nbsp;Revelar nuestra conexión&nbsp; ✦
        </button>

        {!ready && (
          <p style={{ margin: '12px 0 0', fontSize: 11.5, color: creamAlpha(0.45), textAlign: 'center' }}>
            {!date
              ? 'Falta su fecha de nacimiento.'
              : !place
                ? 'Elige una ciudad de la lista para fijar sus coordenadas.'
                : 'Falta la hora.'}
          </p>
        )}

        {error && (
          <p role="alert" style={{ margin: '12px 0 0', fontSize: 12.5, color: 'rgba(224,146,95,0.9)', textAlign: 'center' }}>
            {error}
          </p>
        )}
      </form>

      <p style={{ margin: '18px 0 0', fontSize: 11.5, color: creamAlpha(0.4), textAlign: 'center' }}>
        Sus datos no se guardan: la sinastría se calcula y se olvida.{' '}
        <button
          type="button"
          onClick={() => onOpenGlossary('aspectos')}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            font: 'inherit',
            color: goldAlpha(0.8),
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Qué son los aspectos
        </button>
      </p>
    </Card>
  );
}

// ── Resultado ────────────────────────────────────────────────

function SynastryResultView({
  result,
  onReset,
}: {
  result: SynastryResult;
  onReset: () => void;
}) {
  const resetHover = useHover({ borderColor: goldAlpha(0.55), color: gold.cream });

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <AffinityRing score={result.score} label={result.band.label} />

        <p
          style={{
            fontFamily: font.serif,
            fontSize: 26,
            color: gold.cream,
            margin: '16px 0 2px',
          }}
        >
          {result.band.label}
        </p>
        <p style={{ fontSize: 13, color: creamAlpha(0.55), margin: 0 }}>
          {result.nameA} &nbsp;·&nbsp; {result.nameB}
        </p>
      </div>

      <Card style={{ marginBottom: 18 }}>
        <p
          style={{
            fontSize: 14,
            lineHeight: 1.6,
            color: creamAlpha(0.82),
            margin: 0,
            textAlign: 'center',
            textWrap: 'pretty',
          }}
        >
          {result.band.text}
        </p>
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 12,
          marginBottom: 18,
        }}
      >
        {result.pairs.map((pair) => (
          <article
            key={pair.label}
            style={{
              background: inputSurface,
              border: `1px solid ${goldAlpha(0.18)}`,
              borderRadius: 14,
              padding: '16px 18px',
            }}
          >
            <h3
              style={{
                fontSize: 10.5,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: goldAlpha(0.75),
                margin: '0 0 10px',
                fontWeight: 400,
              }}
            >
              {pair.label}
            </h3>

            <p style={{ fontSize: 13.5, color: gold.cream, margin: '0 0 6px' }}>
              {pair.aSignName} <span aria-hidden="true">{pair.aSignGlyph}</span>
              <span aria-hidden="true" style={{ color: goldAlpha(0.5) }}> ⟷ </span>
              <span className="sr-only"> y </span>
              {pair.bSignName} <span aria-hidden="true">{pair.bSignGlyph}</span>
            </p>

            <p
              style={{
                display: 'inline-block',
                fontSize: 11,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: creamAlpha(0.6),
                border: `1px solid ${goldAlpha(0.25)}`,
                borderRadius: 20,
                padding: '2px 10px',
                margin: '0 0 8px',
              }}
            >
              {pair.relation.label}
            </p>

            <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.68), margin: 0 }}>
              {pair.relation.note}
            </p>
          </article>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
        <Card style={{ padding: 22 }}>
          <SubHeading>Elementos compartidos</SubHeading>
          <p style={{ fontSize: 13, lineHeight: 1.55, color: creamAlpha(0.72), margin: 0, textWrap: 'pretty' }}>
            {sharedElementText(result.dominantElementA, result.dominantElementB)}
          </p>
        </Card>

        <Card style={{ padding: 22 }}>
          <SubHeading>Encuentros planetarios clave</SubHeading>
          {result.highlights.length > 0 ? (
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 9, listStyle: 'none', margin: 0, padding: 0 }}>
              {result.highlights.map((highlight, index) => (
                <li
                  key={`${highlight.aName}-${highlight.bName}-${index}`}
                  style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}
                >
                  <span
                    aria-hidden="true"
                    style={{ fontSize: 15, color: aspectColors[highlight.type], flexShrink: 0 }}
                  >
                    {highlight.symbol}
                  </span>
                  <span style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.72) }}>
                    {synastryHighlightText(highlight)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: 12.5, fontStyle: 'italic', color: creamAlpha(0.5), margin: 0 }}>
              Vuestros planetas personales no forman aspectos dentro de los orbes habituales. La
              conexión se juega en otros terrenos.
            </p>
          )}
        </Card>
      </div>

      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <button
          type="button"
          onClick={onReset}
          {...resetHover.props}
          style={{
            cursor: 'pointer',
            background: surfaceAlpha(0.03),
            border: `1px solid ${goldAlpha(0.3)}`,
            borderRadius: 12,
            padding: '11px 22px',
            fontFamily: 'inherit',
            fontSize: 14,
            color: creamAlpha(0.75),
            ...resetHover.style,
          }}
        >
          <span aria-hidden="true">↺ </span>Calcular con otra persona
        </button>
      </div>
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3
      style={{
        fontSize: 11,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color: goldAlpha(0.8),
        margin: '0 0 12px',
        fontWeight: 400,
      }}
    >
      {children}
    </h3>
  );
}

/**
 * Anillo de afinidad.
 *
 * Un `conic-gradient` en una capa propia, recortada a corona con `mask`. La
 * cifra va en una capa hermana, **fuera** de la enmascarada: aplicar la
 * máscara al contenedor recortaría también el texto del centro, que es
 * justamente el hueco que la corona deja libre.
 *
 * Lleva `role="meter"` porque el porcentaje es un dato, no un adorno.
 */
const RING_SIZE = 150;

function AffinityRing({ score, label }: { score: number; label: string }) {
  const sweep = `${score * 3.6}deg`;
  const donut = 'radial-gradient(circle, transparent 60%, black 61%)';

  return (
    <div
      role="meter"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Afinidad: ${score} por ciento. ${label}`}
      style={{
        position: 'relative',
        width: RING_SIZE,
        height: RING_SIZE,
        margin: '0 auto',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: `conic-gradient(${gold.base} 0deg, ${gold.base} ${sweep}, ${surfaceAlpha(0.07)} ${sweep})`,
          maskImage: donut,
          WebkitMaskImage: donut,
        }}
      />

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontFamily: font.serif, fontSize: 42, lineHeight: 1, color: gold.cream }}>
          {score}%
        </span>
        <span
          style={{
            fontSize: 10.5,
            letterSpacing: tracking.eyebrow,
            textTransform: 'uppercase',
            color: goldAlpha(0.75),
            marginTop: 4,
          }}
        >
          afinidad
        </span>
      </div>
    </div>
  );
}
