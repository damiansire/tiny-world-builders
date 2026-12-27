/* What is under a pixel of the scene: the ground, with its walls. */
import { limitar } from '../../../drawings/azar';
import type { Camara } from './camara';
import { ALZA, C, NU, NV, mezcla } from './mapa';
import type { Mundo } from './mundo';
import { W, type Rejilla } from './rejilla';
import type { Relieve } from './relieve';

/** A place of the ground. Its numbers do not jump where the world closes. */
export interface Lugar {
  readonly u: number;
  readonly v: number;
  readonly i: number;
  readonly j: number;
  /** Its cell, and its level. */
  readonly c: number;
  readonly nivel: number;
}
type Pixel = readonly [x: number, y: number];

export function crearApuntar(mundo: Mundo, { cam }: Camara, { r, medir }: Rejilla) {
  const esquina = (k: number, h: number): Pixel => [r.x[k] + r.sx[k] * h, r.y[k] + r.sy[k] * h];
  /** The nearest piece of ground at (x, y), or null when it is the sky. */
  return (x: number, y: number, g: Relieve): Lugar | null => {
    medir(g);
    const lado = (a: Pixel, b: Pixel) =>
      (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0;
    const dentro = (a: Pixel, b: Pixel, c: Pixel, d: Pixel): boolean => {
      const s = lado(a, b);
      return s === lado(b, c) && s === lado(c, d) && s === lado(d, a);
    };
    /** On the wall under the edge from `k` to `l`, down to the level at its side, unless it looks away. */
    const enLaPared = (k: number, l: number, afuera: number, h: number, pie: number): boolean => {
      if (pie >= h) return false;
      const a = esquina(k, h),
        b = esquina(l, h),
        d = esquina(k, pie),
        haciaAlla = ([x, y]: Pixel) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0;
      return haciaAlla(d) === haciaAlla(esquina(afuera, h)) && dentro(a, b, esquina(l, pie), d);
    };
    // Things lean outwards: each one covers what is further from the middle than it.
    const medio = Math.floor(cam.u / C) - g.i0;
    for (let j = 0; j < NV; j++)
      for (let n = 0; n < 2 * NU; n++) {
        const i = n & 1 ? medio - (n + 1) / 2 : medio + n / 2;
        if (i < 0 || i >= NU) continue;
        const k = j * W + i;
        if (r.d[k] > 0 || Math.abs(r.x[k] - x) > 260 * cam.S) continue;
        const q = j * NU + i,
          h = g.alto[q] * ALZA,
          a = esquina(k, h),
          b = esquina(k + 1, h),
          d = esquina(k + W + 1, h),
          e = esquina(k + W, h),
          arriba = dentro(a, b, d, e);
        // Its walls belong to it too: the one in front, and the one that looks at the middle.
        const pared = (l: number, m: number, afuera: number, otra: number): boolean =>
            !arriba && enLaPared(l, m, afuera, h, g.alto[otra] * ALZA),
          deLado =
            (i > 0 && pared(k, k + W, k - 1, q - 1)) ||
            (i < NU - 1 && pared(k + 1, k + W + 1, k + 2, q + 1));
        if (!arriba && !deLado && !(j > 0 && pared(k, k + 1, k - W, q - NU))) continue;
        const y0 = (a[1] + b[1]) / 2,
          y1 = (d[1] + e[1]) / 2,
          fv = arriba || deLado ? limitar((y0 - y) / (y0 - y1 || 1), 0.02, 0.98) : 0.1,
          xa = mezcla(a[0], e[0], fv),
          xb = mezcla(b[0], d[0], fv),
          fu = limitar((x - xa) / (xb - xa || 1), 0.02, 0.98),
          c = g.de[q];
        return {
          i: g.i0 + i,
          j: g.j0 + j,
          c,
          u: (g.i0 + i + fu) * C,
          v: (g.j0 + j + fv) * C,
          nivel: mundo.tierra()[c],
        };
      }
    return null;
  };
}
