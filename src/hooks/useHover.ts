import { useMemo, useState, type CSSProperties } from 'react';

/**
 * Sustituto de `style-hover`, el atributo del runtime del prototipo.
 *
 * React no tiene pseudo-clases en style objects, así que el hover se lleva en
 * estado. La diferencia importante con el prototipo: aquí **el foco de
 * teclado activa el mismo estilo que el ratón**. Un usuario que navega con
 * Tab ve exactamente lo mismo que uno que apunta con el cursor, en lugar de
 * moverse a ciegas por una interfaz que no reacciona.
 *
 * ```tsx
 * const hover = useHover({ borderColor: goldAlpha(0.55) });
 * return <button {...hover.props} style={{ ...base, ...hover.style }} />;
 * ```
 */
export function useHover(hoverStyle: CSSProperties) {
  const [active, setActive] = useState(false);

  return useMemo(
    () => ({
      /** Estilo a fusionar con el base. Vacío cuando no hay interacción. */
      style: active ? hoverStyle : {},
      active,
      props: {
        onMouseEnter: () => setActive(true),
        onMouseLeave: () => setActive(false),
        onFocus: () => setActive(true),
        onBlur: () => setActive(false),
      },
    }),
    [active, hoverStyle],
  );
}

/**
 * Variante para inputs, donde hover y foco deben verse distinto: el hover es
 * una insinuación, el foco es un estado real que persiste mientras escribes.
 */
export function useFieldState(hoverStyle: CSSProperties, focusStyle: CSSProperties) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return useMemo(
    () => ({
      // El foco gana: si estás escribiendo, el borde no debe cambiar porque
      // el ratón pase por encima.
      style: focused ? focusStyle : hovered ? hoverStyle : {},
      focused,
      props: {
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
        onFocus: () => setFocused(true),
        onBlur: () => setFocused(false),
      },
    }),
    [focused, hovered, focusStyle, hoverStyle],
  );
}
