import { useState } from 'react';

import {
  aspectDetail,
  aspectsIntro,
  essence,
  planetReading,
  type Aspect,
  type BodyPosition,
  type NatalChart,
} from '../astro';
import { ScreenHeader, cardSurface } from '../components/Card';
import { InfoButton } from '../components/InfoButton';
import { SegmentedControl, type Segment } from '../components/SegmentedControl';
import { useHover } from '../hooks/useHover';
import {
  aspectColors,
  creamAlpha,
  extraAccent,
  font,
  gold,
  goldAlpha,
  inputSurface,
  surfaceAlpha,
} from '../styles/tokens';

type ResumenTab = 'planetas' | 'aspectos';

const SEGMENTS: readonly Segment<ResumenTab>[] = [
  { id: 'planetas', label: 'Tus astros', glyph: '☿' },
  { id: 'aspectos', label: 'Tus aspectos', glyph: '△' },
];

const panelId = (tab: ResumenTab) => `panel-${tab}`;

interface ResumenProps {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}

/** Resumen: la esencia de la carta, más el detalle de astros o de aspectos. */
export function Resumen({ chart, onOpenGlossary }: ResumenProps) {
  const [tab, setTab] = useState<ResumenTab>('planetas');
  const allBodies = [...chart.planets, ...chart.extras];

  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader eyebrow="PARA ENTENDERTE MEJOR" title="Tu resumen astrológico" />

      <blockquote
        style={{
          background: cardSurface,
          border: `1px solid ${goldAlpha(0.25)}`,
          borderRadius: 20,
          padding: '28px 26px',
          margin: '0 0 26px',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            fontFamily: font.serif,
            fontStyle: 'italic',
            fontSize: 'clamp(18px, 3vw, 23px)',
            lineHeight: 1.55,
            color: gold.cream,
            margin: 0,
            textWrap: 'pretty',
          }}
        >
          {essence(chart)}
        </p>
      </blockquote>

      <SegmentedControl
        segments={SEGMENTS}
        value={tab}
        onChange={setTab}
        label="Vista del resumen"
        panelId={panelId}
      />

      {tab === 'planetas' ? (
        <section role="tabpanel" id={panelId('planetas')} aria-labelledby="tab-planetas" tabIndex={0}>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, listStyle: 'none', margin: 0, padding: 0 }}>
            {allBodies.map((body) => (
              <BodyRow key={body.key} body={body} onOpenGlossary={onOpenGlossary} />
            ))}
          </ul>

          <NextViewButton label="Ver tus aspectos" arrow="→" onClick={() => setTab('aspectos')} />
        </section>
      ) : (
        <section role="tabpanel" id={panelId('aspectos')} aria-labelledby="tab-aspectos" tabIndex={0}>
          <AspectsPanel chart={chart} onOpenGlossary={onOpenGlossary} />
          <NextViewButton label="Ver tus astros" arrow="←" onClick={() => setTab('planetas')} leading />
        </section>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function BodyRow({
  body,
  onOpenGlossary,
}: {
  body: BodyPosition;
  onOpenGlossary: (term: string) => void;
}) {
  const accent = body.isExtra ? extraAccent.solid : gold.base;

  return (
    <li
      style={{
        display: 'flex',
        gap: 14,
        alignItems: 'flex-start',
        background: cardSurface,
        border: `1px solid ${goldAlpha(0.16)}`,
        borderRadius: 16,
        padding: '16px 18px',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: 38,
          height: 38,
          borderRadius: '50%',
          background: body.isExtra ? extraAccent.surface : goldAlpha(0.1),
          border: `1px solid ${body.isExtra ? extraAccent.border : goldAlpha(0.32)}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 19,
          color: accent,
        }}
      >
        {body.glyph}
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 15.5, color: gold.cream }}>{body.name}</span>
          <span style={{ fontSize: 13.5, color: accent }}>
            <span aria-hidden="true">{body.signGlyph}</span> {body.signName}
          </span>
          <span style={{ fontSize: 12.5, color: creamAlpha(0.5) }}>
            · {body.degree}° · Casa {romanOf(body.house)}
          </span>
        </div>
        <p
          style={{
            fontSize: 12.5,
            lineHeight: 1.5,
            color: creamAlpha(0.7),
            margin: '5px 0 0',
            textWrap: 'pretty',
          }}
        >
          {planetReading(body)}
        </p>
      </div>

      <InfoButton
        term={`${body.isExtra ? 'extra' : 'planet'}.${body.key}`}
        about={body.name}
        onOpen={onOpenGlossary}
      />
    </li>
  );
}

function AspectsPanel({
  chart,
  onOpenGlossary,
}: {
  chart: NatalChart;
  onOpenGlossary: (term: string) => void;
}) {
  const harmonic = chart.aspects.filter((a) => a.harmonic).length;
  const tense = chart.aspects.length - harmonic;

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
        <h2 style={{ fontFamily: font.serif, fontWeight: 500, fontSize: 26, margin: 0, color: gold.cream }}>
          Tus aspectos
        </h2>
        <InfoButton term="aspectos" about="los aspectos" onOpen={onOpenGlossary} />
      </div>

      <p style={{ fontSize: 13.5, lineHeight: 1.6, color: creamAlpha(0.7), margin: '0 0 20px', textWrap: 'pretty' }}>
        {aspectsIntro(chart)}
      </p>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
        <CountCard
          count={harmonic}
          color={aspectColors.trigono}
          text="aspectos armónicos — tus dones naturales, donde la energía fluye."
        />
        <CountCard
          count={tense}
          color={aspectColors.cuadratura}
          text="aspectos de tensión — tus retos, el motor de tu crecimiento."
        />
      </div>

      {chart.aspects.length === 0 ? (
        <p style={{ fontSize: 13.5, fontStyle: 'italic', color: creamAlpha(0.5) }}>
          Tu carta no forma aspectos mayores dentro de los orbes habituales — algo poco común, y una
          señal de planetas que operan con bastante independencia entre sí.
        </p>
      ) : (
        <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, listStyle: 'none', margin: 0, padding: 0 }}>
          {chart.aspects.map((aspect) => (
            <AspectRow key={`${aspect.a}-${aspect.b}`} aspect={aspect} />
          ))}
        </ul>
      )}
    </>
  );
}

function CountCard({ count, color, text }: { count: number; color: string; text: string }) {
  return (
    <div
      style={{
        flex: '1 1 220px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        background: inputSurface,
        border: `1px solid ${goldAlpha(0.16)}`,
        borderRadius: 14,
        padding: '14px 18px',
      }}
    >
      <span style={{ fontFamily: font.serif, fontSize: 34, color, lineHeight: 1 }}>{count}</span>
      <span style={{ fontSize: 12.5, lineHeight: 1.45, color: creamAlpha(0.68) }}>{text}</span>
    </div>
  );
}

function AspectRow({ aspect }: { aspect: Aspect }) {
  const color = aspectColors[aspect.type];

  return (
    <li
      style={{
        background: cardSurface,
        border: `1px solid ${goldAlpha(0.16)}`,
        borderRadius: 14,
        padding: '14px 18px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span aria-hidden="true" style={{ fontSize: 17, color }}>
          {aspect.symbol}
        </span>
        <span style={{ fontSize: 14.5, color: gold.cream }}>
          {aspect.aName} <span style={{ color }}>{aspect.name}</span> {aspect.bName}
        </span>
        <span
          style={{
            fontSize: 11,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: creamAlpha(0.45),
            border: `1px solid ${goldAlpha(0.2)}`,
            borderRadius: 20,
            padding: '2px 9px',
          }}
        >
          {aspect.exactness}
        </span>
        {/* El orbe es el dato que ordena la lista; mostrarlo evita que
            «exacto» y «cerrado» parezcan categorías arbitrarias. */}
        <span style={{ fontSize: 11.5, color: creamAlpha(0.4) }}>{aspect.absOrb.toFixed(1)}°</span>
      </div>

      <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.68), margin: '6px 0 0', textWrap: 'pretty' }}>
        {aspectDetail(aspect)}
      </p>
    </li>
  );
}

function NextViewButton({
  label,
  arrow,
  onClick,
  leading = false,
}: {
  label: string;
  arrow: string;
  onClick: () => void;
  leading?: boolean;
}) {
  const hover = useHover({ borderColor: goldAlpha(0.55), color: gold.cream });

  return (
    <div style={{ textAlign: 'center', marginTop: 24 }}>
      <button
        type="button"
        onClick={onClick}
        {...hover.props}
        style={{
          cursor: 'pointer',
          background: surfaceAlpha(0.03),
          border: `1px solid ${goldAlpha(0.3)}`,
          borderRadius: 12,
          padding: '11px 22px',
          fontFamily: 'inherit',
          fontSize: 14,
          color: creamAlpha(0.75),
          ...hover.style,
        }}
      >
        {leading && <span aria-hidden="true">{arrow}&nbsp;&nbsp;</span>}
        {label}
        {!leading && <span aria-hidden="true">&nbsp;&nbsp;{arrow}</span>}
      </button>
    </div>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const;
const romanOf = (house: number) => ROMAN[house - 1] ?? String(house);
