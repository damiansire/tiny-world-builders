/* The measures of the town, and how a point of it is seen. */
import type { Punto, Volumen } from './tipos';

/** Half the width and half the depth of the planet. */
export const A = 1060,
  B = 565;
/** How much of the depth is seen: we look down at it from some 40 degrees. */
export const K = 0.64;
/** How high one floor is, and one step of the ground. */
export const PISO = 46,
  ESCALON = 32;
export const MAX_NIVEL = 5,
  MAX_PISOS = 6;
/** The four sides of a piece, and also its four corners: side `k` goes from corner `k` to the next one. */
export const LADOS = [0, 1, 2, 3] as const;

/** How high the ground of each level is: 0 is the water, 1 the meadow. */
export const altura = (nivel: number): number => (nivel === 0 ? -14 : (nivel - 1) * ESCALON);
/** How high what fills a piece gets. */
export const tope = (v: Pick<Volumen, 'nivel' | 'pisos'>): number =>
  altura(v.nivel) + v.pisos * PISO;

/** Where a point of the planet is seen, `h` over the meadow. It bends down to its edges: it is a ball. */
export const ver = (x: number, y: number, h = 0): Punto => [
  x,
  y * K + x * x * 0.0001 + y * y * 0.00012 - h,
];
