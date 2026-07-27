import type { CSSProperties, ReactNode } from 'react';

import { creamAlpha, font, gold, goldAlpha, surfaceAlpha } from '../styles/tokens';
import { InfoButton } from './InfoButton';

/** Superficie translúcida estándar de las tarjetas. */
export const cardSurface = `linear-gradient(180deg, ${surfaceAlpha(0.045)}, ${surfaceAlpha(0.012)})`;

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  /** Borde más marcado. Se usa para destacar las casas con planetas. */
  emphasized?: boolean;
}

export function Card({ children, style, emphasized = false }: CardProps) {
  return (
    <div
      style={{
        background: cardSurface,
        border: `1px solid ${goldAlpha(emphasized ? 0.4 : 0.2)}`,
        borderRadius: 20,
        padding: 26,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

interface SectionHeadingProps {
  children: ReactNode;
  /** Término del glosario que abre el botón «i» adjunto. */
  term?: string;
  about?: string;
  onOpenGlossary?: (term: string) => void;
  style?: CSSProperties;
}

/** Encabezado de sección con botón de glosario opcional. */
export function SectionHeading({
  children,
  term,
  about,
  onOpenGlossary,
  style,
}: SectionHeadingProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 20, ...style }}>
      <h2
        style={{
          fontFamily: font.serif,
          fontWeight: 500,
          fontSize: 26,
          margin: 0,
          color: gold.cream,
        }}
      >
        {children}
      </h2>
      {term && about && onOpenGlossary && (
        <InfoButton term={term} about={about} onOpen={onOpenGlossary} />
      )}
    </div>
  );
}

interface ScreenHeaderProps {
  /** Línea superior en versalitas espaciadas. */
  eyebrow: string;
  title: string;
  description?: string;
  term?: string;
  about?: string;
  onOpenGlossary?: (term: string) => void;
}

/** Cabecera de pantalla: eyebrow, título serif grande y descripción. */
export function ScreenHeader({
  eyebrow,
  title,
  description,
  term,
  about,
  onOpenGlossary,
}: ScreenHeaderProps) {
  return (
    <header style={{ textAlign: 'center', marginBottom: 26 }}>
      <p
        style={{
          fontSize: 12,
          letterSpacing: '0.34em',
          color: gold.base,
          opacity: 0.8,
          margin: 0,
        }}
      >
        {eyebrow}
      </p>

      <h1
        style={{
          fontFamily: font.serif,
          fontWeight: 500,
          fontSize: 'clamp(32px, 5vw, 46px)',
          margin: '8px 0 6px',
          color: gold.cream,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        {title}
        {term && about && onOpenGlossary && (
          <InfoButton term={term} about={about} onOpen={onOpenGlossary} size={22} />
        )}
      </h1>

      {description && (
        <p
          style={{
            color: creamAlpha(0.6),
            fontSize: 14,
            margin: '0 auto',
            maxWidth: 540,
            lineHeight: 1.5,
          }}
        >
          {description}
        </p>
      )}
    </header>
  );
}

interface ProgressBarProps {
  /** Porcentaje, 0–100. */
  value: number;
  /** Gradiente o color de relleno. */
  fill: string;
  label: string;
}

/**
 * Barra de proporción.
 *
 * Lleva `role="meter"` con sus valores: la barra transmite información que
 * de otro modo solo existiría como color y anchura, invisible para quien usa
 * lector de pantalla.
 */
export function ProgressBar({ value, fill, label }: ProgressBarProps) {
  return (
    <div
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      style={{
        height: 8,
        borderRadius: 6,
        background: surfaceAlpha(0.06),
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${value}%`,
          borderRadius: 6,
          background: fill,
        }}
      />
    </div>
  );
}
