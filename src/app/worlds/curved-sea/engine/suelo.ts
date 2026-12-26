/*
 * The ground is a number at each place of the ball: how high it is. The hand only pushes it, and the islands
 * are the lines where that number goes through some heights.
 */
import { punto, type V3 } from './esfera';
import type { Isla } from './tipos';

/** From which height there is each thing: a floor that shows through the water, a beach, grass, terraces. */
export const ES_BAJO = 0.07,
  ES_CLARO = 0.24,
  ES_ARENA = 0.42,
  ES_PASTO = 0.58,
  ES_LOMA = [1.5, 2.5, 3.5] as const;
/** Over the sea, in units: water, beach, grass, and the three terraces. */
export const ALTURA = [0, 5, 15, 60, 108, 158] as const;
export type Nivel = 0 | 1 | 2 | 3 | 4 | 5;
export const nivelDe = (f: number): Nivel =>
  f < ES_ARENA
    ? 0
    : f < ES_PASTO
      ? 1
      : f < ES_LOMA[0]
        ? 2
        : f < ES_LOMA[1]
          ? 3
          : f < ES_LOMA[2]
            ? 4
            : 5;

// --- What is asked of the ground --------------------------------------------------------------------
export const estaEn = (p: V3, i: Pick<Isla, 'c' | 'cos'>): boolean => punto(p, i.c) > i.cos;

/** How high an island is at `p`, read from the same grid that its lines came from. */
export function altoEnIsla({ mapa: m, n, paso, rad, F }: Isla, p: V3): number {
  const [x, y] = m.xy(p),
    u = (x + rad) / paso,
    v = (y + rad) / paso,
    i = Math.floor(u),
    j = Math.floor(v);
  if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0;
  const k = j * n + i,
    s = u - i,
    t = v - j;
  return (F[k] * (1 - s) + F[k + 1] * s) * (1 - t) + (F[k + n] * (1 - s) + F[k + n + 1] * s) * t;
}
export function altoEn(p: V3, islas: readonly Isla[]): number {
  let f = 0;
  for (const i of islas) if (estaEn(p, i)) f = Math.max(f, altoEnIsla(i, p));
  return f;
}
export const nivelEn = (p: V3, islas: readonly Isla[]): Nivel => nivelDe(altoEn(p, islas));
