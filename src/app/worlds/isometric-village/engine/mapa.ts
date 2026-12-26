/* The map: which squares there are, how they are named, and what was already standing. */
import type { Celdas, Lugar, Terreno } from './tipos';

const ANCHO = 64,
  MEDIO = 32;
/** The number of a square. Numbers are compared and kept in a set much faster than pairs or text. */
export const celda = (x: number, y: number): number => (y + MEDIO) * ANCHO + x + MEDIO;
/** Whether a column is on the map. Past its sides, a square would have the number of one of another row. */
export const cabe = (x: number): boolean => x >= -MEDIO && x < ANCHO - MEDIO;
export const xDe = (c: number): number => (c % ANCHO) - MEDIO;
export const yDe = (c: number): number => Math.floor(c / ANCHO) - MEDIO;

export const LADOS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;
export const vecinas = (c: number): readonly number[] => [c + 1, c + ANCHO, c - 1, c - ANCHO];
/** The squares of a block, from its corner. */
export const bloque = ({ x, y }: Lugar, w: number, h = w): readonly number[] =>
  Array.from({ length: w * h }, (_, k) => celda(x + (k % w), y + Math.floor(k / w)));

export const alto = (t: Terreno, c: number): number => t.get(c) ?? 0;
/** Where somebody would stand: over the water it is the shore. */
export const piso = (t: Terreno, c: number): number => Math.max(0, alto(t, c));

// The edge of the land: an oval that is wide on the screen, with a few bites. In squares.
const BORDE_A = 15.7,
  BORDE_B = 10.4;
const mordido = (a: number): number =>
  1 + 0.03 * Math.sin(3 * a + 0.6) + 0.022 * Math.sin(5 * a + 2.1) + 0.012 * Math.sin(9 * a + 1);
/** The point of the edge towards an angle of the screen. With `e` below 1, inside of it. */
export function puntoDelBorde(a: number, e = 1): readonly [x: number, y: number] {
  const r = mordido(a) * e,
    u = Math.cos(a) * BORDE_A * r,
    v = Math.sin(a) * BORDE_B * r;
  return [(v + u) / Math.SQRT2, (v - u) / Math.SQRT2];
}
export function adentro(x: number, y: number, e = 1): boolean {
  const u = (x - y) / Math.SQRT2 / BORDE_A,
    v = (x + y) / Math.SQRT2 / BORDE_B;
  return Math.hypot(u, v) < mordido(Math.atan2(v, u)) * e;
}
/** The squares that are whole inside of the edge. */
export const CELDAS: Celdas = new Set(
  bloque({ x: -20, y: -20 }, 40).filter((c) =>
    [0, 1, 2, 3].every((k) => adentro(xDe(c) + (k % 2), yDe(c) + (k >> 1), 0.985)),
  ),
);

/** What came with the planet. Nobody digs, builds or sows there. */
export const OBRAS = [
  { id: 'tesoreria', x: -4, y: -4, w: 3, h: 3 },
  { id: 'mercado', x: 3, y: -3, w: 3, h: 2 },
  { id: 'baliza', x: 1, y: -10, w: 2, h: 2 },
] as const;
/** Remache is parked, and it takes four squares. */
export const REMACHE: Lugar = { x: 5.2, y: 7.1 };
export const EN_OBRA: Celdas = new Set([
  ...OBRAS.flatMap((o) => bloque(o, o.w, o.h)),
  ...bloque({ x: 4, y: 6 }, 2),
]);
