/*
 * The projection. x goes down to the right, y down to the left and z up, all in units: a square of the ground is
 * U on each side, and twice as wide as it is tall on the screen.
 */
export type Punto = readonly [x: number, y: number];

export const U = 48;
/** One step of height, how deep the water is, and how many steps there can be. */
export const ESCALON = 20,
  NIVEL_DEL_AGUA = -10,
  TOPE = 4;
/** A circle on the ground is an ellipse this much wider, and as much lower. */
export const R2 = Math.SQRT2;

export const P = (x: number, y: number, z = 0): Punto => [x - y, (x + y) / 2 - z];

/** The way back: which point at the height z is seen there. */
export const enPlano = (sx: number, sy: number, z: number): Punto => [
  sy + z + sx / 2,
  sy + z - sx / 2,
];

/**
 * The square under a point of the drawing. The look comes from above and from the front, so it goes down until
 * something stops it: the top of a square, or the wall of one that is higher than those in front.
 */
export function mirar(
  sx: number,
  sy: number,
  /** How high the ground is in a square, or null where there is none. */
  alturaDe: (x: number, y: number) => number | null,
): { readonly x: number; readonly y: number; readonly fx: number; readonly fy: number } | null {
  for (let z = TOPE * ESCALON; z >= NIVEL_DEL_AGUA; z--) {
    const [px, py] = enPlano(sx, sy, z),
      x = Math.floor(px / U),
      y = Math.floor(py / U),
      alto = alturaDe(x, y);
    if (alto !== null && alto >= z) return { x, y, fx: px / U, fy: py / U };
  }
  return null;
}
