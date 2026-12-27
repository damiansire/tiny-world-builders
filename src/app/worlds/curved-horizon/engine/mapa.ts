/* The grid of the world. It closes on itself both ways: walking straight on, you come back. */
import { TAU } from '../../../drawings/pincel';

/** The side of a cell, how many there are, and how much they measure together. */
export const C = 50,
  NU = 64,
  NV = 44,
  N = NU * NV,
  MU = NU * C,
  MV = NV * C;
/** What one level of ground rises, and how many there are. */
export const ALZA = 56,
  TOPE = 4;
/** The four neighbours: right, back, left, front. */
export const DI = [1, 0, -1, 0],
  DJ = [0, 1, 0, -1];

export const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** How far two numbers are when after `n` comes 0 again. */
export const lejos = (a: number, b: number, n: number): number =>
  Math.abs(mod(a - b + n / 2, n) - n / 2);
export const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
export const celda = (i: number, j: number): number => mod(j, NV) * NU + mod(i, NU);
export const columna = (c: number): number => c % NU;
export const fila = (c: number): number => (c / NU) | 0;
export const vecina = (c: number, d: number): number => celda(columna(c) + DI[d], fila(c) + DJ[d]);
/** The cell where a place is. */
export const celdaDe = (u: number, v: number): number =>
  celda(Math.floor(u / C), Math.floor(v / C));

/** Where the last place that was asked about went. It is only good until the next question. */
export const O = { u: 0, v: 0 };
/** Nothing on the ground is a straight line: every point is pushed a little, always the same. */
export function ondular(u: number, v: number): void {
  const a = (u * TAU) / MU,
    b = (v * TAU) / MV;
  O.u = u + 11 * Math.sin(5 * b + 2 * a + 0.7) + 6 * Math.sin(9 * b - 4 * a + 2.1);
  O.v = v + 10 * Math.sin(7 * a + 2 * b + 1.3) + 6 * Math.sin(13 * a - 3 * b + 0.4);
}
