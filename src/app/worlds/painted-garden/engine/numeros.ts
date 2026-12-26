/* Numbers that every other file uses: chance with a seed and soft noise. */
import { salePasado } from '../../../drawings/pincel';

export const mez = (a: number, b: number, t: number): number => a + (b - a) * t;

/** From 0 to 1, a little too far on its way. */
export const salta = (t: number): number => (t >= 1 ? 1 : t <= 0 ? 0 : salePasado(t));

/**
 * The same three whole numbers always give the same number from 0 to 1. A piece of ground that is painted
 * again comes out the same, stroke by stroke.
 */
export function azar(i: number, j = 0, k = 0): number {
  let h =
    Math.imul(i | 0, 374761393) ^
    Math.imul((j | 0) + 1013, 668265263) ^
    Math.imul((k | 0) + 77, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Chance that changes softly from one place to the next. Each `k` is another field. */
export function ruido(x: number, y: number, k = 0): number {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return mez(
    mez(azar(i, j, k), azar(i + 1, j, k), a),
    mez(azar(i, j + 1, k), azar(i + 1, j + 1, k), a),
    b,
  );
}
