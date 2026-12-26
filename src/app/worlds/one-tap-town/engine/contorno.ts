/* The outline of some pieces, as closed curves with soft corners. */
import { orilla } from './reja';
import { V, celdas, giroDeOrilla } from './tablero';
import type { Punto } from './tipos';

export interface PuntoDeOrilla {
  readonly x: number;
  readonly y: number;
  /** What is outside there is not another piece: the planet ends. */
  readonly alVacio: boolean;
}
export type Lazo = readonly PuntoDeOrilla[];
/** A corner of the outline, and whether the planet ends along the side that begins there. */
interface Esquina {
  readonly v: number;
  readonly alVacio: boolean;
}
const TAU = Math.PI * 2,
  RADIO = 38;

/** Walks around the pieces that are `si`, with the inside always on the same hand. */
function vueltas(si: (id: number) => boolean): Esquina[][] {
  const visto = new Set<number>(),
    out: Esquina[][] = [],
    seguida = (j: number) => j >= 0 && si(j);
  for (const c0 of celdas) {
    if (!si(c0.id)) continue;
    for (let k0 = 0; k0 < 4; k0++) {
      if (seguida(c0.lados[k0]) || visto.has(c0.id * 4 + k0)) continue;
      const vuelta: Esquina[] = [];
      let c = c0,
        k = k0;
      while (!visto.has(c.id * 4 + k)) {
        visto.add(c.id * 4 + k);
        vuelta.push({ v: c.v[k], alVacio: c.lados[k] < 0 });
        k = (k + 1) % 4;
        // Through the pieces that share this corner, until one of them has a side that is outside.
        while (seguida(c.lados[k])) {
          const j = celdas[c.lados[k]];
          k = (j.lados.indexOf(c.id) + 1) % 4;
          c = j;
        }
      }
      out.push(vuelta);
    }
  }
  return out;
}

/** From `a` to `b`, pulled by `c`. */
const curva = (a: Punto, c: Punto, b: Punto, t: number): Punto => {
  const u = 1 - t,
    m = (k: 0 | 1) => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k];
  return [m(0), m(1)];
};
/** From corner `p` towards `a`, as far as the curve of the corner begins. */
function hacia(p: Punto, a: Punto): Punto {
  const largo = Math.hypot(a[0] - p[0], a[1] - p[1]),
    r = Math.min(RADIO, largo * 0.48) / largo;
  return [p[0] + (a[0] - p[0]) * r, p[1] + (a[1] - p[1]) * r];
}
/** The angles of two corners of the edge, without a jump between them. */
function giros(v: number, w: number): Punto {
  const g = giroDeOrilla.get(v)!,
    h = giroDeOrilla.get(w)!;
  return [g, h - Math.round((h - g) / TAU) * TAU];
}

function suavizar(vuelta: readonly Esquina[]): Lazo {
  const n = vuelta.length;
  return vuelta.flatMap((o, i) => {
    const antes = vuelta[(i + n - 1) % n],
      sigue = vuelta[(i + 1) % n],
      p = V[o.v],
      out: PuntoDeOrilla[] = [],
      pon = ([x, y]: Punto, alVacio: boolean) => out.push({ x, y, alVacio });
    if (o.alVacio) {
      // Along the edge of the planet the curve is the planet's, not the straight side of the piece.
      const [g, h] = giros(o.v, sigue.v),
        de = antes.alVacio ? 0 : 0.3,
        a = sigue.alVacio ? 1 : 0.7;
      if (!antes.alVacio)
        for (let s = 0; s < 5; s++)
          pon(curva(hacia(p, V[antes.v]), p, orilla(g + (h - g) * de), s / 5), s >= 2);
      for (let s = 0; s < 6; s++) pon(orilla(g + (h - g) * (de + ((a - de) * s) / 6)), true);
    } else if (antes.alVacio) {
      const [g, h] = giros(antes.v, o.v);
      for (let s = 0; s <= 5; s++)
        pon(curva(orilla(g + (h - g) * 0.7), p, hacia(p, V[sigue.v]), s / 5), s < 3);
    } else
      for (let s = 0; s <= 6; s++)
        pon(curva(hacia(p, V[antes.v]), p, hacia(p, V[sigue.v]), s / 6), false);
    return out;
  });
}

export const contorno = (si: (id: number) => boolean): Lazo[] => vueltas(si).map(suavizar);
