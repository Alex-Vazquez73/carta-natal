import { useMemo } from 'react';

import { SIGNS, computeWeather, type NatalChart, type WeatherDay, type WeatherEvent } from '../astro';
import { ScreenHeader, cardSurface } from '../components/Card';
import { MoonDisc } from '../components/MoonDisc';
import { creamAlpha, elementColors, font, gold, goldAlpha, inputSurface } from '../styles/tokens';

interface ClimaProps {
  chart: NatalChart;
}

/** Icono y color por tipo de evento. */
const EVENT_STYLE: Record<WeatherEvent['kind'], { icon: string; color: string }> = {
  'moon-ingress': { icon: '☽', color: '#c9b6e0' },
  'new-moon': { icon: '●', color: '#d4af37' },
  'full-moon': { icon: '○', color: '#f4e9c8' },
  'planet-ingress': { icon: '✦', color: '#e0925f' },
};

/**
 * Clima astrológico de los próximos siete días.
 *
 * Dos simplificaciones deliberadas, ambas heredadas del prototipo y ambas
 * declaradas al usuario al pie de la pantalla: las posiciones se calculan a
 * las 12:00 UTC de cada día, y las casas se asignan por signo completo en
 * lugar de por Placidus.
 */
export function Clima({ chart }: ClimaProps) {
  // Se calcula una vez por montaje: recorrer siete días implica siete
  // evaluaciones completas de efemérides.
  const weather = useMemo(() => computeWeather(chart), [chart]);
  const today = weather.today;

  return (
    <div style={{ animation: 'riseIn 0.7s ease both' }}>
      <ScreenHeader
        eyebrow="EL CIELO DE LOS PRÓXIMOS 7 DÍAS"
        title="Clima astrológico"
        description="Los movimientos del cielo esta semana y cómo tocan tu carta. La Luna marca el ritmo emocional de cada día."
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          background: cardSurface,
          border: `1px solid ${goldAlpha(0.25)}`,
          borderRadius: 18,
          padding: '18px 22px',
          marginBottom: 26,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <MoonDisc
            illumination={today.phase.illumination}
            waxing={today.phase.waxing}
            phaseName={today.phase.name}
            size={38}
          />
          <div>
            <p
              style={{
                fontSize: 10.5,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: goldAlpha(0.75),
                margin: 0,
              }}
            >
              Hoy
            </p>
            <p style={{ fontFamily: font.serif, fontSize: 22, color: gold.cream, margin: '2px 0 0' }}>
              Luna en {today.moonSignName} <span aria-hidden="true">{today.moonSignGlyph}</span>
            </p>
          </div>
        </div>

        <p style={{ fontSize: 13, color: creamAlpha(0.65), margin: 0 }}>
          {today.phase.name} · {today.phase.illumination}% iluminada
        </p>
      </div>

      {weather.events.length > 0 && (
        <section style={{ marginBottom: 30 }}>
          <h2
            style={{
              fontFamily: font.serif,
              fontWeight: 500,
              fontSize: 24,
              margin: '0 0 14px',
              color: gold.cream,
            }}
          >
            Movimientos destacados
          </h2>

          <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, listStyle: 'none', margin: 0, padding: 0 }}>
            {weather.events.map((event, index) => (
              <EventRow key={`${event.kind}-${event.title}-${index}`} event={event} />
            ))}
          </ul>
        </section>
      )}

      <h2
        id="clima-dia-a-dia"
        style={{ fontFamily: font.serif, fontWeight: 500, fontSize: 24, margin: '0 0 14px', color: gold.cream }}
      >
        Día a día
      </h2>

      <ul
        aria-labelledby="clima-dia-a-dia"
        style={{ display: 'flex', flexDirection: 'column', gap: 8, listStyle: 'none', margin: 0, padding: 0 }}
      >
        {weather.days.map((day, index) => (
          <DayRow key={`${day.label}-${day.dateLabel}-${index}`} day={day} />
        ))}
      </ul>

      <p
        style={{
          fontSize: 11.5,
          lineHeight: 1.55,
          color: creamAlpha(0.45),
          margin: '22px 0 0',
          textAlign: 'center',
        }}
      >
        Posiciones planetarias calculadas para las 12:00 UTC de cada día, y casas asignadas por signo
        completo. Una guía simbólica, no un dato astronómico de precisión.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function EventRow({ event }: { event: WeatherEvent }) {
  const style = EVENT_STYLE[event.kind];

  return (
    <li
      style={{
        display: 'flex',
        gap: 13,
        alignItems: 'flex-start',
        background: cardSurface,
        border: `1px solid ${goldAlpha(0.18)}`,
        borderRadius: 14,
        padding: '14px 18px',
      }}
    >
      <span
        aria-hidden="true"
        style={{ fontSize: 18, color: style.color, flexShrink: 0, lineHeight: 1.3 }}
      >
        {style.icon}
      </span>

      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 14.5, color: gold.cream, margin: 0 }}>{event.title}</p>
        <p style={{ fontSize: 12.5, lineHeight: 1.5, color: creamAlpha(0.65), margin: '3px 0 0' }}>
          <span style={{ color: goldAlpha(0.8) }}>
            {event.dayLabel} {event.dateLabel}
          </span>{' '}
          — {event.text}
        </p>
      </div>
    </li>
  );
}

function DayRow({ day }: { day: WeatherDay }) {
  const element = SIGNS[day.moonSignIndex]!.element;
  const color = elementColors[element].solid;
  const isToday = day.label === 'Hoy';

  return (
    <li
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        flexWrap: 'wrap',
        background: isToday ? goldAlpha(0.07) : inputSurface,
        border: `1px solid ${goldAlpha(isToday ? 0.3 : 0.14)}`,
        borderRadius: 14,
        padding: '13px 16px',
      }}
    >
      <div style={{ width: 62, flexShrink: 0 }}>
        <p style={{ fontSize: 13.5, color: gold.cream, margin: 0 }}>{day.label}</p>
        <p style={{ fontSize: 11.5, color: creamAlpha(0.45), margin: 0 }}>{day.dateLabel}</p>
      </div>

      <MoonDisc
        illumination={day.phase.illumination}
        waxing={day.phase.waxing}
        phaseName={day.phase.name}
        size={22}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 7, width: 128, flexShrink: 0 }}>
        <span aria-hidden="true" style={{ fontSize: 16, color }}>
          {day.moonSignGlyph}
        </span>
        <span style={{ fontSize: 13.5, color: creamAlpha(0.85) }}>{day.moonSignName}</span>
      </div>

      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <p style={{ fontSize: 12.5, color: creamAlpha(0.7), margin: 0 }}>
          {day.phase.name} · {day.phase.illumination}% iluminada
        </p>
        {day.houseRoman && (
          <p style={{ fontSize: 11.5, color: goldAlpha(0.75), margin: '2px 0 0' }}>
            Activa tu Casa {day.houseRoman} · {day.houseName}
          </p>
        )}
      </div>
    </li>
  );
}
