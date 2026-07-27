import { goldAlpha, moonDisc } from '../styles/tokens';

interface MoonDiscProps {
  /** Porcentaje iluminado, 0–100. */
  illumination: number;
  /** `true` si es creciente. Determina de qué lado queda la sombra. */
  waxing: boolean;
  size?: number;
  /** Nombre de la fase, para el texto alternativo. */
  phaseName: string;
}

/**
 * Disco de fase lunar.
 *
 * Un gradiente horizontal de dos paradas duras: la posición del corte es el
 * porcentaje iluminado, y el lado depende de si crece o mengua. No es un
 * modelo geométrico del terminador —que sería una elipse—, sino la
 * simplificación del prototipo, legible a 20 px.
 *
 * Lleva `role="img"` con etiqueta: la fase es información, no decoración, y
 * un lector de pantalla debe poder anunciarla.
 */
export function MoonDisc({ illumination, waxing, size = 26, phaseName }: MoonDiscProps) {
  const cut = waxing ? 100 - illumination : illumination;
  const background = waxing
    ? `linear-gradient(90deg, ${moonDisc.shadow} ${cut}%, ${moonDisc.lit} ${cut}%)`
    : `linear-gradient(90deg, ${moonDisc.lit} ${cut}%, ${moonDisc.shadow} ${cut}%)`;

  return (
    <span
      role="img"
      aria-label={`${phaseName}, ${illumination}% iluminada`}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background,
        border: `1px solid ${goldAlpha(0.45)}`,
        boxShadow: `inset 0 0 ${size / 3}px rgba(0, 0, 0, 0.45)`,
        flexShrink: 0,
        display: 'inline-block',
      }}
    />
  );
}
