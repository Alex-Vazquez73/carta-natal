/**
 * Geometría polar compartida por la rueda natal y el diagrama de cuadrantes.
 *
 * Convención de la carta: el Ascendente se dibuja **siempre a la izquierda**
 * y el zodiaco avanza en sentido antihorario. Es la orientación estándar en
 * astrología occidental, y por eso la longitud se convierte con
 * `180 + (lon − ascLon)` antes de pasar a coordenadas cartesianas.
 */

import { norm, rad } from '../../astro';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Convierte longitud eclíptica y radio en coordenadas SVG.
 *
 * El eje Y del SVG crece hacia abajo, de ahí el signo negativo: sin él la
 * carta saldría reflejada verticalmente.
 */
export function polar(
  lon: number,
  radius: number,
  center: Point,
  ascLon: number,
): Point {
  const angle = rad(180 + (lon - ascLon));
  return {
    x: center.x + radius * Math.cos(angle),
    y: center.y - radius * Math.sin(angle),
  };
}

/** Un astro ya colocado, con el radio que le tocó. */
export interface Placed<T> {
  readonly body: T;
  readonly lon: number;
  readonly radius: number;
  readonly position: Point;
}

interface PlacementOptions {
  /** Radio de partida. Los astros apiñados bajan desde aquí. */
  readonly baseRadius: number;
  /** Separación angular por debajo de la cual dos astros se solapan. */
  readonly angularThreshold: number;
  /** Cuánto baja un astro cuando choca con otro. */
  readonly step: number;
  /** Distancia radial por debajo de la cual dos astros aún chocan. */
  readonly radialThreshold: number;
}

/**
 * Coloca astros evitando que se solapen.
 *
 * Dos planetas en conjunción cerrada caerían uno encima del otro. La solución
 * del prototipo —y la que se conserva— es bajar el radio del segundo hasta
 * que deje de chocar, formando escalones hacia el centro.
 *
 * Es un algoritmo voraz, no óptimo: el orden de entrada determina quién se
 * queda arriba. Se recorre en el orden canónico (Sol primero) para que el
 * resultado sea estable y el Sol nunca se hunda.
 */
export function placeBodies<T>(
  bodies: readonly T[],
  lonOf: (body: T) => number,
  center: Point,
  ascLon: number,
  options: PlacementOptions,
  occupied: { lon: number; radius: number }[] = [],
): Placed<T>[] {
  const placed: Placed<T>[] = [];

  for (const body of bodies) {
    const lon = lonOf(body);
    let radius = options.baseRadius;

    // Separación angular mínima en el círculo, tomando el camino corto.
    const tooClose = (other: { lon: number; radius: number }) =>
      Math.abs((((other.lon - lon + 540) % 360) - 180)) < options.angularThreshold &&
      Math.abs(other.radius - radius) < options.radialThreshold;

    while (occupied.some(tooClose)) {
      radius -= options.step;
    }

    occupied.push({ lon, radius });
    placed.push({ body, lon, radius, position: polar(lon, radius, center, ascLon) });
  }

  return placed;
}

/**
 * Longitud «visual» de un astro dentro del diagrama de cuadrantes.
 *
 * El diagrama dibuja doce sectores iguales de 30° aunque las casas Placidus
 * reales sean desiguales — así la cruz de ejes sale simétrica y el mapa no se
 * ve torcido. Para que cada astro caiga en su sector correcto se reproyecta
 * su posición: se calcula qué fracción de su casa real ocupa y se aplica esa
 * misma fracción al sector visual.
 *
 * Los grados exactos viven en la rueda natal, que sí respeta Placidus.
 */
export function visualLongitude(
  lon: number,
  house: number,
  cusps: readonly number[],
  ascLon: number,
): number {
  const index = house - 1;
  const start = cusps[index];
  if (start === undefined) return lon;

  const next = cusps[(index + 1) % 12];
  const span = next === undefined ? 30 : norm(next - start) || 30;

  // Se acota a [0, 0.999) para que un astro justo en la cúspide siguiente
  // no se desborde al sector de al lado.
  const fraction = Math.min(Math.max(norm(lon - start) / span, 0), 0.999);

  return ascLon + index * 30 + fraction * 30;
}

/**
 * Describe un sector circular como `path` SVG, desde el centro.
 * Se usa para los cuatro cuadrantes coloreados.
 */
export function sectorPath(
  startLon: number,
  endLon: number,
  radius: number,
  center: Point,
  ascLon: number,
): string {
  const from = polar(startLon, radius, center, ascLon);
  const to = polar(endLon, radius, center, ascLon);
  // `sweep-flag` a 0 porque el zodiaco avanza en antihorario en pantalla.
  return `M ${center.x} ${center.y} L ${from.x} ${from.y} A ${radius} ${radius} 0 0 0 ${to.x} ${to.y} Z`;
}
