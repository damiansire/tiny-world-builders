/* The piece of the ground that is being painted. */
import { CZ, FONDO, G, N, O, TECHO } from '../suelo';
import type { Caja } from '../tipos';

/** Where the painting begins, and its side: the planet with a bit of air around. */
export const X0 = -1230,
  LADO = 2460;

export interface Pedazo {
  readonly caja: Caja;
  /** Whether something that is seen at (x, y) and reaches `m` around touches it. */
  toca(x: number, y: number, m: number): boolean;
}
/** How far from its sample a stroke gets: how big it is, and how much its place changes by chance. */
export const PINCELADA = 26;
const ALREDEDOR = PINCELADA + 4;
/** Which samples can be seen in it: a high one is seen further up than where it is, and a deep one further down. */
export function muestrasDe({ caja: [x0, y0, x1, y1] }: Pedazo): {
  readonly i0: number;
  readonly i1: number;
  readonly j0: number;
  readonly j1: number;
} {
  return {
    i0: Math.max(0, Math.floor((x0 - ALREDEDOR - O) / G)),
    i1: Math.min(N - 1, Math.ceil((x1 + ALREDEDOR - O) / G)),
    j0: Math.max(0, Math.floor((y0 - ALREDEDOR + FONDO * CZ - O) / G)),
    j1: Math.min(N - 1, Math.ceil((y1 + ALREDEDOR + TECHO * CZ - O) / G)),
  };
}
