import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';

import { MONTHS, moonToday, type Place } from '../astro';
import { CityAutocomplete } from '../components/CityAutocomplete';
import { Field } from '../components/Field';
import { MoonDisc } from '../components/MoonDisc';
import { useHover } from '../hooks/useHover';
import type { SavedPerson } from '../hooks/useSavedPeople';
import {
  blur,
  creamAlpha,
  ctaDisabled,
  ctaGradient,
  font,
  gold,
  goldAlpha,
  heroGradient,
  layout,
  motion,
  onGold,
  radius,
  shadow,
  surfaceAlpha,
  tracking,
} from '../styles/tokens';

interface WelcomeProps {
  saved: readonly SavedPerson[];
  onSubmit: (name: string, date: string, time: string, place: Place) => void;
  onUseSaved: (index: number) => void;
  onDeleteSaved: (index: number) => void;
}

export function Welcome({ saved, onSubmit, onUseSaved, onDeleteSaved }: WelcomeProps) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('12:00');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);

  // La fase lunar de hoy no cambia mientras la pantalla está abierta.
  const moon = useMemo(() => moonToday(), []);
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
  }, []);

  const ready = Boolean(date && time && place);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || !place) return;
    onSubmit(name, date, time, place);
  }

  return (
    <main
      className="leu-welcome"
      style={{
        position: 'relative',
        zIndex: 2,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '56px 22px',
        textAlign: 'center',
      }}
    >
      <TodayBadge label={today} moon={moon} />

      <div
        style={{
          animation: `riseIn ${motion.riseIn}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          maxWidth: layout.heroMax,
          width: '100%',
        }}
      >
        <p
          className="leu-eyebrow"
          style={{
            fontSize: 13,
            letterSpacing: tracking.hero,
            color: gold.base,
            opacity: 0.85,
            margin: '0 0 22px',
            fontWeight: 400,
          }}
        >
          ✦ &nbsp; C A R T A &nbsp; N A T A L &nbsp; ✦
        </p>

        <h1
          style={{
            fontFamily: font.serif,
            fontWeight: 500,
            fontSize: 'clamp(42px, 8vw, 76px)',
            lineHeight: 1.02,
            margin: 0,
            background: heroGradient,
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            animation: `shimmer ${motion.shimmer}`,
          }}
        >
          La energía
          <br />
          del Universo
        </h1>

        <p
          style={{
            fontFamily: font.serif,
            fontStyle: 'italic',
            fontSize: 'clamp(17px, 3vw, 21px)',
            color: creamAlpha(0.8),
            maxWidth: 420,
            margin: '22px 0 0',
            lineHeight: 1.5,
          }}
        >
          «Naciste bajo un cielo que no se repetirá jamás. Aquí aprendes a leerlo.»
        </p>

        {saved.length > 0 && (
          <SavedList people={saved} onUse={onUseSaved} onDelete={onDeleteSaved} />
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: 22,
            width: '100%',
            background: `linear-gradient(180deg, ${surfaceAlpha(0.045)}, ${surfaceAlpha(0.015)})`,
            border: `1px solid ${goldAlpha(0.28)}`,
            borderRadius: radius.card,
            padding: '30px 26px 28px',
            backdropFilter: blur.card,
            WebkitBackdropFilter: blur.card,
            boxShadow: shadow.cardDeep,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' }}>
            <Field
              label="Tu nombre"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="¿Cómo te llamas?"
            />

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <Field
                label="Fecha de nacimiento"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min="1900-01-01"
                max="2035-12-31"
                required
                containerStyle={{ flex: '1 1 150px' }}
              />
              <Field
                label="Hora"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                containerStyle={{ flex: '1 1 120px' }}
                hint="Si no la sabes, 12:00 es la convención."
              />
            </div>

            <CityAutocomplete
              label="Lugar de nacimiento"
              value={placeQuery}
              onQueryChange={(q) => {
                setPlaceQuery(q);
                // Cambiar el texto invalida la ciudad elegida: si no, se
                // podría enviar «Madr» con las coordenadas de Madrid.
                setPlace(null);
              }}
              onSelect={(p) => {
                setPlace(p);
                setPlaceQuery(p.name);
              }}
              selected={place}
            />
          </div>

          <SubmitButton ready={ready} />

          {/* Explica por qué el botón está deshabilitado, en vez de dejar
              al usuario adivinando. */}
          {!ready && (
            <p
              style={{
                margin: '12px 0 0',
                fontSize: 11.5,
                color: creamAlpha(0.45),
                textAlign: 'center',
              }}
            >
              {!date
                ? 'Falta tu fecha de nacimiento.'
                : !place
                  ? 'Elige una ciudad de la lista para fijar sus coordenadas.'
                  : 'Falta la hora.'}
            </p>
          )}
        </form>

        <p
          style={{
            marginTop: 20,
            fontSize: 11.5,
            letterSpacing: '0.05em',
            color: creamAlpha(0.4),
          }}
        >
          Cálculo astronómico con fines de autoconocimiento.
        </p>
      </div>
    </main>
  );
}

// ─────────────────────────────────────────────────────────────

function TodayBadge({
  label,
  moon,
}: {
  label: string;
  moon: ReturnType<typeof moonToday>;
}) {
  return (
    <aside
      className="leu-today"
      aria-label="Cielo de hoy"
      style={{ position: 'absolute', top: 22, right: 26, textAlign: 'right', zIndex: 3 }}
    >
      <div
        style={{
          fontSize: 10,
          letterSpacing: tracking.eyebrow,
          textTransform: 'uppercase',
          color: goldAlpha(0.7),
        }}
      >
        Hoy
      </div>
      <div style={{ fontFamily: font.serif, fontSize: 18, color: gold.cream }}>{label}</div>

      <div
        className="leu-today-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 9,
          marginTop: 11,
          paddingTop: 10,
          borderTop: `1px solid ${goldAlpha(0.18)}`,
        }}
      >
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 12.5, color: gold.cream }}>
            <span aria-hidden="true">{moon.signGlyph}</span> &nbsp;{moon.name}
          </div>
          <div style={{ fontSize: 10.5, color: creamAlpha(0.55), marginTop: 1 }}>
            {moon.illumination}% iluminada · Luna en {moon.signName}
          </div>
        </div>
        <MoonDisc
          illumination={moon.illumination}
          waxing={moon.waxing}
          phaseName={moon.name}
        />
      </div>
    </aside>
  );
}

function SavedList({
  people,
  onUse,
  onDelete,
}: {
  people: readonly SavedPerson[];
  onUse: (index: number) => void;
  onDelete: (index: number) => void;
}) {
  return (
    <section style={{ marginTop: 30, width: '100%', textAlign: 'left' }}>
      <h2
        style={{
          fontSize: 11,
          letterSpacing: tracking.label,
          textTransform: 'uppercase',
          color: goldAlpha(0.8),
          margin: '0 0 11px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 400,
        }}
      >
        <span aria-hidden="true" style={{ color: gold.base }}>
          ✦
        </span>
        Tus consultas guardadas
      </h2>

      <ul style={{ display: 'flex', flexDirection: 'column', gap: 9, listStyle: 'none', margin: 0, padding: 0 }}>
        {people.map((person, index) => (
          <SavedRow
            key={`${person.name}-${person.date}-${person.time}-${person.city.name}`}
            person={person}
            onUse={() => onUse(index)}
            onDelete={() => onDelete(index)}
          />
        ))}
      </ul>

      <p
        style={{
          textAlign: 'center',
          fontSize: 11,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: creamAlpha(0.4),
          margin: '18px 0 2px',
        }}
      >
        — o crea una nueva —
      </p>
    </section>
  );
}

const savedRowStyle: CSSProperties = {
  cursor: 'pointer',
  flex: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 15px',
  borderRadius: radius.button,
  background: surfaceAlpha(0.04),
  border: `1px solid ${goldAlpha(0.22)}`,
  textAlign: 'left',
  fontFamily: 'inherit',
};

function SavedRow({
  person,
  onUse,
  onDelete,
}: {
  person: SavedPerson;
  onUse: () => void;
  onDelete: () => void;
}) {
  const rowHover = useHover({ borderColor: goldAlpha(0.55), background: goldAlpha(0.08) });
  const deleteHover = useHover({ color: '#e0925f', borderColor: 'rgba(224,146,95,0.5)' });

  const displayName = person.name.trim() || 'Sin nombre';
  const initial = (person.name.trim().charAt(0) || '✦').toUpperCase();
  const detail = `${shortDate(person.date)} · ${person.city.name.split(',')[0]}`;

  return (
    <li style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
      <button
        type="button"
        onClick={onUse}
        // Sin esto, el nombre accesible sería la concatenación de todo el
        // contenido: «A Alex 14 mar 1990 · Ciudad de México Ver carta →».
        aria-label={`Ver la carta de ${displayName}, ${detail}`}
        {...rowHover.props}
        style={{ ...savedRowStyle, ...rowHover.style }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: goldAlpha(0.12),
            border: `1px solid ${goldAlpha(0.35)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: gold.base,
            fontFamily: font.serif,
            fontSize: 19,
            flexShrink: 0,
          }}
        >
          {initial}
        </span>

        <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0, flex: 1 }}>
          <span
            style={{
              fontSize: 15,
              color: gold.cream,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {displayName}
          </span>
          <span style={{ fontSize: 12, color: creamAlpha(0.55) }}>{detail}</span>
        </span>

        <span
          aria-hidden="true"
          style={{
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: gold.base,
            whiteSpace: 'nowrap',
          }}
        >
          Ver carta →
        </span>
      </button>

      <button
        type="button"
        onClick={onDelete}
        // El prototipo solo tenía «✕», que un lector de pantalla lee como
        // "equis" sin decir de qué.
        aria-label={`Eliminar la consulta de ${displayName}`}
        {...deleteHover.props}
        style={{
          cursor: 'pointer',
          width: 42,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.button,
          background: surfaceAlpha(0.03),
          border: `1px solid ${goldAlpha(0.18)}`,
          color: creamAlpha(0.5),
          fontSize: 14,
          ...deleteHover.style,
        }}
      >
        <span aria-hidden="true">✕</span>
      </button>
    </li>
  );
}

function SubmitButton({ ready }: { ready: boolean }) {
  const hover = useHover(ready ? { transform: 'translateY(-2px)' } : {});

  return (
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
        boxShadow: ready ? '0 14px 36px -16px rgba(212, 175, 55, 0.7)' : 'none',
        transition: 'transform 0.2s, opacity 0.2s',
        ...hover.style,
      }}
    >
      ✦ &nbsp;Revelar mi carta natal&nbsp; ✦
    </button>
  );
}

/** Fecha compacta para las consultas guardadas: «14 mar 1990». */
function shortDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  const monthName = MONTHS[parseInt(month, 10) - 1]?.slice(0, 3) ?? '';
  return `${parseInt(day, 10)} ${monthName} ${year}`;
}
