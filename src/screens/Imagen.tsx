import { useState } from 'react';

import { ELEMENT_NAMES, PLANETS, ROMAN, SIGNS, type NatalChart } from '../astro';
import { Card, ScreenHeader, cardSurface } from '../components/Card';
import { InfoButton } from '../components/InfoButton';
import { NatalWheel } from '../components/NatalWheel';
import { useHover } from '../hooks/useHover';
import { downloadPng, downloadSvg } from '../lib/exportChart';
import {
  creamAlpha,
  ctaGradient,
  elementColors,
  font,
  gold,
  goldAlpha,
  onGold,
  surfaceAlpha,
} from '../styles/tokens';

const WHEEL_ID = 'natal-wheel';

interface ImagenProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/** La rueda natal, con sus leyendas y la descarga. */
export function Imagen({ chart, onOpenGlossary }: ImagenProps) {
  const [status, setStatus] = useState<string | null>(null);
  const name = chart.birth.name;

  async function handlePng() {
    setStatus('Generando la imagen…');
    try {
      await downloadPng({ svgId: WHEEL_ID, name });
      setStatus('Imagen descargada.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'No se pudo generar la imagen.');
    }
  }

  function handleSvg() {
    try {
      downloadSvg({ svgId: WHEEL_ID, name });
      setStatus('Archivo SVG descargado.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'No se pudo generar el archivo.');
    }
  }

  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader
        eyebrow="EL MAPA COMPLETO"
        title="Tu carta natal"
        description="El anillo exterior son los signos; el interior, tus casas reales. Pasa el cursor o tabula por cada astro para ver su posición exacta."
        term="rueda"
        about="cómo leer la rueda"
        onOpenGlossary={onOpenGlossary}
      />

      <div style={{ maxWidth: 620, margin: '0 auto 22px' }}>
        <NatalWheel chart={chart} onOpenGlossary={onOpenGlossary} id={WHEEL_ID} />
      </div>

      {/*
       * Tabla equivalente para lectores de pantalla.
       *
       * La rueda es navegable con teclado, pero recorrer catorce botones para
       * hacerse una idea del conjunto es agotador. Una tabla da la misma
       * información de un vistazo — y es también lo que necesita quien
       * quiera copiar los datos.
       */}
      <table className="sr-only">
        <caption>Posiciones de la carta natal de {name || 'la carta'}</caption>
        <thead>
          <tr>
            <th scope="col">Astro</th>
            <th scope="col">Signo</th>
            <th scope="col">Grado</th>
            <th scope="col">Casa</th>
          </tr>
        </thead>
        <tbody>
          {[...chart.planets, ...chart.extras].map((body) => (
            <tr key={body.key}>
              <th scope="row">{body.name}</th>
              <td>{body.signName}</td>
              <td>
                {body.degree}° {body.minute}′
              </td>
              <td>{ROMAN[body.house - 1]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <DownloadButton primary onClick={handlePng}>
          ⬇ &nbsp;Descargar imagen
        </DownloadButton>
        <DownloadButton onClick={handleSvg}>Descargar SVG</DownloadButton>
      </div>

      {/* `role="status"` anuncia el resultado sin robar el foco. */}
      <p
        role="status"
        aria-live="polite"
        style={{
          textAlign: 'center',
          fontSize: 12.5,
          color: creamAlpha(0.55),
          minHeight: 18,
          margin: '12px 0 0',
        }}
      >
        {status}
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 14,
          marginTop: 30,
        }}
      >
        <Card style={{ padding: 22 }}>
          <LegendHeading>Los astros</LegendHeading>
          <ul style={legendListStyle}>
            {PLANETS.map((planet) => (
              <li key={planet.key} style={legendRowStyle}>
                <span aria-hidden="true" style={{ ...legendGlyphStyle, color: gold.base }}>
                  {planet.glyph}
                </span>
                <span style={{ fontSize: 13, color: creamAlpha(0.8) }}>
                  <strong style={{ fontWeight: 400, color: gold.cream }}>{planet.name}</strong> —{' '}
                  {planet.represents}
                </span>
                <InfoButton
                  term={`planet.${planet.key}`}
                  about={planet.name}
                  onOpen={onOpenGlossary}
                  size={16}
                />
              </li>
            ))}
          </ul>
        </Card>

        <Card style={{ padding: 22 }}>
          <LegendHeading>Los signos</LegendHeading>
          <ul style={legendListStyle}>
            {SIGNS.map((sign, index) => (
              <li key={sign.name} style={legendRowStyle}>
                <span
                  aria-hidden="true"
                  style={{ ...legendGlyphStyle, color: elementColors[sign.element].solid }}
                >
                  {sign.glyph}
                </span>
                <span style={{ fontSize: 13, color: creamAlpha(0.8) }}>
                  <strong style={{ fontWeight: 400, color: gold.cream }}>{sign.name}</strong> —{' '}
                  {ELEMENT_NAMES[sign.element]}, {sign.modality}
                </span>
                <InfoButton
                  term={`sign.${index}`}
                  about={sign.name}
                  onOpen={onOpenGlossary}
                  size={16}
                />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

const legendListStyle = {
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 9,
  listStyle: 'none',
  margin: 0,
  padding: 0,
};

const legendRowStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
};

const legendGlyphStyle = {
  fontSize: 17,
  width: 22,
  textAlign: 'center' as const,
  flexShrink: 0,
  fontFamily: font.serif,
};

function LegendHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2
      style={{
        fontSize: 11,
        letterSpacing: '0.2em',
        textTransform: 'uppercase',
        color: goldAlpha(0.8),
        margin: '0 0 14px',
        fontWeight: 400,
      }}
    >
      {children}
    </h2>
  );
}

function DownloadButton({
  children,
  onClick,
  primary = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  const hover = useHover(
    primary ? { transform: 'translateY(-2px)' } : { borderColor: goldAlpha(0.55), color: gold.cream },
  );

  return (
    <button
      type="button"
      onClick={onClick}
      {...hover.props}
      style={{
        cursor: 'pointer',
        borderRadius: 13,
        padding: '13px 24px',
        fontFamily: font.sans,
        fontSize: 14,
        letterSpacing: '0.06em',
        transition: 'transform 0.2s, border-color 0.2s, color 0.2s',
        ...(primary
          ? { border: 'none', background: ctaGradient, color: onGold, fontWeight: 500 }
          : {
              border: `1px solid ${goldAlpha(0.3)}`,
              background: surfaceAlpha(0.03),
              color: creamAlpha(0.75),
            }),
        ...hover.style,
      }}
    >
      {children}
    </button>
  );
}

export { cardSurface };
