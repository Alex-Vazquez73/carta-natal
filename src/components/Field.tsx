import type { CSSProperties, InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';

import { useFieldState } from '../hooks/useHover';
import { creamAlpha, font, gold, goldAlpha, inputSurface, radius, tracking } from '../styles/tokens';

const labelStyle: CSSProperties = {
  fontSize: 11,
  letterSpacing: tracking.label,
  textTransform: 'uppercase',
  color: goldAlpha(0.85),
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

export const inputBaseStyle: CSSProperties = {
  background: inputSurface,
  border: `1px solid ${goldAlpha(0.22)}`,
  borderRadius: radius.input,
  padding: '13px 15px',
  color: gold.cream,
  fontFamily: font.sans,
  // 16px no es estético: por debajo de eso, Safari en iOS hace zoom
  // automático al enfocar un input y descuadra toda la pantalla.
  fontSize: 16,
  outline: 'none',
  width: '100%',
};

const inputHoverStyle: CSSProperties = { borderColor: goldAlpha(0.4) };
const inputFocusStyle: CSSProperties = { borderColor: goldAlpha(0.7) };

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'style'> {
  label: string;
  /** Contenido extra junto a la etiqueta, como el botón «i» del glosario. */
  labelAdornment?: ReactNode;
  /** Texto de ayuda, asociado al input vía `aria-describedby`. */
  hint?: string;
  containerStyle?: CSSProperties;
}

/**
 * Campo de formulario etiquetado.
 *
 * La etiqueta se asocia por `htmlFor`/`id` en lugar de envolver al input.
 * Envolver funciona, pero rompe en cuanto la etiqueta contiene un botón —y
 * la de «Hora» contiene el botón del glosario—: al pulsarlo, el clic también
 * enfocaría el input.
 */
export function Field({
  label,
  labelAdornment,
  hint,
  containerStyle,
  ...inputProps
}: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const state = useFieldState(inputHoverStyle, inputFocusStyle);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, ...containerStyle }}>
      <label htmlFor={id} style={labelStyle}>
        {label}
        {labelAdornment}
      </label>

      <input
        id={id}
        aria-describedby={hint ? hintId : undefined}
        {...inputProps}
        {...state.props}
        style={{ ...inputBaseStyle, ...state.style }}
      />

      {hint && (
        <span id={hintId} style={{ fontSize: 11.5, color: creamAlpha(0.45) }}>
          {hint}
        </span>
      )}
    </div>
  );
}
