import type { CSSProperties } from 'react';

import { useHover } from '../hooks/useHover';
import {
  blur,
  creamAlpha,
  ctaGradient,
  font,
  gold,
  goldAlpha,
  onGold,
} from '../styles/tokens';

/** Identificador de pantalla. Coincide con el `screen` del prototipo. */
export type ScreenId =
  | 'welcome'
  | 'carta'
  | 'casas'
  | 'cuadrantes'
  | 'imagen'
  | 'resumen'
  | 'conexion'
  | 'clima';

/**
 * Pestañas de navegación.
 *
 * Ojo: el identificador interno y la etiqueta visible **no siempre coinciden**
 * (`imagen` se muestra como «Carta natal», `conexion` como «Conexión»). Esta
 * lista es la fuente de verdad; el nombre del estado no lo es.
 */
export const NAV_TABS: readonly { id: ScreenId; label: string }[] = [
  { id: 'carta', label: 'Carta' },
  { id: 'casas', label: 'Casas' },
  { id: 'cuadrantes', label: 'Cuadrantes' },
  { id: 'imagen', label: 'Carta natal' },
  { id: 'resumen', label: 'Resumen' },
  { id: 'conexion', label: 'Conexión' },
  { id: 'clima', label: 'Clima' },
] as const;

const tabBaseStyle: CSSProperties = {
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  padding: '8px 14px',
  borderRadius: 10,
  fontSize: 13.5,
  letterSpacing: '0.03em',
  transition: 'color 0.2s, background 0.2s',
  border: 'none',
  background: 'transparent',
  fontFamily: 'inherit',
};

interface TabProps {
  label: string;
  active: boolean;
  onSelect: () => void;
}

function Tab({ label, active, onSelect }: TabProps) {
  const hover = useHover(active ? {} : { color: gold.cream });

  return (
    <button
      type="button"
      onClick={onSelect}
      // `aria-current` en vez de solo color: quien usa lector de pantalla
      // también necesita saber en qué pestaña está.
      aria-current={active ? 'page' : undefined}
      {...hover.props}
      style={{
        ...tabBaseStyle,
        ...(active
          ? { color: onGold, background: ctaGradient, fontWeight: 500 }
          : { color: creamAlpha(0.62) }),
        ...hover.style,
      }}
    >
      {label}
    </button>
  );
}

interface NavBarProps {
  current: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onGoHome: () => void;
}

export function NavBar({ current, onNavigate, onGoHome }: NavBarProps) {
  const brandHover = useHover({ opacity: 0.85 });

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        backdropFilter: blur.nav,
        WebkitBackdropFilter: blur.nav,
        background: 'linear-gradient(180deg, rgba(10,7,22,0.92), rgba(10,7,22,0.66))',
        borderBottom: `1px solid ${goldAlpha(0.18)}`,
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          padding: '13px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          justifyContent: 'space-between',
        }}
      >
        <button
          type="button"
          onClick={onGoHome}
          {...brandHover.props}
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
            border: 'none',
            background: 'transparent',
            padding: 0,
            ...brandHover.style,
          }}
        >
          <span aria-hidden="true" style={{ fontSize: 20, color: gold.base }}>
            ✦
          </span>
          <span
            className="leu-nav-brand"
            style={{
              fontFamily: font.serif,
              fontSize: 19,
              color: gold.cream,
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            La energía del Universo
          </span>
          <span className="sr-only">— volver al inicio</span>
        </button>

        <nav aria-label="Secciones de la carta">
          <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 2 }}>
            {NAV_TABS.map((tab) => (
              <Tab
                key={tab.id}
                label={tab.label}
                active={current === tab.id}
                onSelect={() => onNavigate(tab.id)}
              />
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
