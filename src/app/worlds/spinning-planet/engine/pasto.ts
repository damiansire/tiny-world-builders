/* The grass: thousands of blades that do not change, cell by cell. Where each one is drawn is in `hierba.ts`. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { giroDe } from './cosas';
import { polar, ruido } from './lugares';
import { CELDAS, celdaDe } from './malla';
import { norma, type V3 } from './vector';

export interface Brizna {
  readonly n: V3;
  /** Where the wind pushes it. */
  readonly e: V3;
  readonly alto: number;
  readonly fase: number;
  /** One of the three greens. */
  readonly tinte: number;
  /** 0, or which flower it is. */
  readonly flor: number;
  /** The nearer we are, the more there are: 0 is always there, then 1, and 2 only next to the ground. */
  readonly tanda: 0 | 1 | 2;
}

/** `cuantos` places spread evenly over the ball, a bit out of line. */
function* repartidas(cuantos: number, desvio: number, salto: number): Generator<[V3, number]> {
  for (let k = 0; k < cuantos; k++) {
    const y = 1 - (2 * (k + 0.5)) / cuantos,
      a = k * 2.399963 + (azar(k + salto) - 0.5) * 1.4,
      r = Math.sqrt(1 - y * y),
      fuera = (j: number): number => (azar(k + salto + j) - 0.5) * desvio;
    yield [norma([r * Math.cos(a) + fuera(0.3), y + fuera(0.6), r * Math.sin(a)]), k];
  }
}
function* briznas(): Generator<Brizna> {
  for (const [n, k] of repartidas(7200, 0.05, 0)) {
    const espeso = ruido(n, 13);
    if (polar(n) > 0.8 || espeso < -0.4 + azar(k + 0.9) * 0.42) continue;
    yield {
      n,
      e: giroDe(n, k),
      alto: 11 + azar(k + 0.2) * 13,
      fase: azar(k + 0.4) * TAU,
      tinte: espeso > 0.2 ? 0 : azar(k + 0.7) > 0.5 ? 1 : 2,
      flor: azar(k * 1.9) < 0.26 ? 1 + Math.floor(azar(k * 2.7) * 4) : 0,
      tanda: k % 2 ? 1 : 0,
    };
  }
  for (const [n, k] of repartidas(9000, 0.04, 7)) {
    if (polar(n) > 0.79) continue;
    yield {
      n,
      e: giroDe(n, k + 0.5),
      alto: 6 + azar(k + 1.2) * 5,
      fase: azar(k + 1.4) * TAU,
      tinte: 1 + (k % 2),
      flor: 0,
      tanda: 2,
    };
  }
}
/** The ones of each cell, the first ones to be seen first. */
export const PASTO: readonly (readonly Brizna[])[] = (() => {
  const s = Array.from({ length: CELDAS }, (): Brizna[] => []);
  for (const b of briznas()) s[celdaDe(b.n)].push(b);
  for (const l of s) l.sort((a, b) => a.tanda - b.tanda);
  return s;
})();
