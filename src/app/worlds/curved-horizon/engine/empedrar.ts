/* Where the flagstones of a square go: in rings, around its fountain. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { MU, MV } from './mapa';

/** From one ring to the next. */
const ANILLO = 27;
/** The world closes: nothing is farther than this from any place. */
export const LO_MAS_LEJOS = Math.hypot(MU, MV) / 2;
/** Nearer than this there are no holes, and there are few of them. */
const DE_CERCA = 80;

/**
 * Tells `pone` each flagstone up to `radio`: a number from 0 to 1 for its tone, the ring where it begins, and its two
 * sides, as angles. `sirve` says if there is something to cover there, from the middle.
 */
export function empedrar(
  radio: number,
  sirve: (u: number, v: number) => boolean,
  pone: (tono: number, r: number, a0: number, a1: number) => void,
): void {
  const fin = Math.min(radio, LO_MAS_LEJOS);
  for (let r = 0, a = 0; r < fin; r += ANILLO, a++) {
    const lejos = r + ANILLO / 2,
      n = Math.max(1, Math.round((TAU * lejos) / 33));
    for (let k = 0; k < n; k++) {
      const a0 = ((k + (a % 2) / 2) / n) * TAU,
        medio = a0 + TAU / n / 2,
        u = Math.cos(medio) * lejos,
        v = Math.sin(medio) * lejos;
      // Further than half of the world, it is nearer to the same fountain, seen from its other side.
      if (Math.abs(u) > MU / 2 || Math.abs(v) > MV / 2) continue;
      if (r > DE_CERCA && !sirve(u, v)) continue;
      pone(azar(a * 31 + k * 7), r, a0, a0 + TAU / n);
    }
  }
}
