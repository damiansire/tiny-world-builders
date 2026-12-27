/* From cells to round shapes: the edges of a group of cells, as soft loops. */
import { C, DI, DJ, N, NU, NV, O, ondular } from './mapa';
import type { Mascara } from './tipos';

export interface Lazo {
  readonly n: number;
  readonly u: Float32Array;
  readonly v: Float32Array;
  /** Its box. */
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
}
export interface Suavidad {
  /** How much it goes in from the edge of its cells. */
  readonly margen?: number;
  /** How many times its corners are rounded off. */
  readonly vueltas?: number;
}
export type Contornos = ReturnType<typeof crearContornos>;

/** How many outlines are remembered: a full world has some hundreds in sight. */
const MEMORIA = 2000;

export function crearContornos() {
  const trazados = new Map<string, readonly Lazo[]>();
  /**
   * The outline of the same cells is the same, wherever the window is: only the piece that changed is traced
   * again, or the one that the edge of the window cuts.
   */
  return (dentro: Mascara, i0: number, j0: number, { margen = 0, vueltas = 3 }: Suavidad = {}) => {
    let a = 7,
      b = 11;
    for (let k = 0; k < N; k++)
      if (dentro[k]) {
        const c = (j0 + ((k / NU) | 0)) * 65537 + i0 + (k % NU);
        a = Math.imul(a ^ c, 16777619);
        b = Math.imul(b + c, 2654435761) ^ (b >>> 13);
      }
    const clave = [a, b, margen, vueltas].join(),
      ya = trazados.get(clave);
    if (ya) trazados.delete(clave);
    const lazos = ya ?? contornear(dentro, i0, j0, margen, vueltas);
    trazados.set(clave, lazos);
    if (trazados.size > MEMORIA) trazados.delete(trazados.keys().next().value!);
    return lazos;
  };
}

/** The first cell of the grid is (i0, j0) of the world, and nothing goes on past the edges of the grid. */
export function contornear(
  dentro: Mascara,
  i0: number,
  j0: number,
  margen: number,
  vueltas: number,
): readonly Lazo[] {
  // Which way an edge leaves from each corner: two of them when two cells only touch there.
  const VW = NU + 1,
    sale = new Int8Array(VW * (NV + 1)).fill(-1),
    otra = new Int8Array(VW * (NV + 1)).fill(-1);
  const pon = (i: number, j: number, d: number): void => {
    const k = j * VW + i;
    if (sale[k] < 0) sale[k] = d;
    else otra[k] = d;
  };
  const hay = (i: number, j: number) =>
    i >= 0 && j >= 0 && i < NU && j < NV && dentro[j * NU + i] > 0;
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      if (!hay(i, j)) continue;
      if (!hay(i, j - 1)) pon(i, j, 0);
      if (!hay(i + 1, j)) pon(i + 1, j, 1);
      if (!hay(i, j + 1)) pon(i + 1, j + 1, 2);
      if (!hay(i - 1, j)) pon(i, j + 1, 3);
    }
  const lazos: Lazo[] = [];
  for (let k0 = 0; k0 < sale.length; k0++)
    while (sale[k0] >= 0) {
      const pasos: { d: number; i: number; j: number }[] = [];
      let k = k0,
        d = sale[k0];
      for (;;) {
        if (d === sale[k]) {
          sale[k] = otra[k];
          otra[k] = -1;
        } else otra[k] = -1;
        pasos.push({ d, i: k % VW, j: (k / VW) | 0 });
        k += DI[d] + DJ[d] * VW;
        if (k === k0) break;
        // Where two cells only touch by a corner, each one keeps its own loop.
        const vuelta = (d + 1) & 3;
        d = sale[k] === vuelta || otra[k] === vuelta ? vuelta : sale[k];
        if (d < 0) break;
      }
      lazos.push(redondear(pasos, i0, j0, margen, vueltas));
    }
  return lazos;
}

/** Half a cell between points, rounded off, and then pushed like all the ground. */
function redondear(
  pasos: readonly { readonly d: number; readonly i: number; readonly j: number }[],
  i0: number,
  j0: number,
  margen: number,
  vueltas: number,
): Lazo {
  const m = pasos.length,
    n = m * 2;
  let u = new Float32Array(n),
    v = new Float32Array(n),
    u2 = new Float32Array(n),
    v2 = new Float32Array(n);
  for (let q = 0; q < m; q++) {
    const a = pasos[(q + m - 1) % m].d,
      { d: b, i, j } = pasos[q];
    const nu = -DJ[a] + (a === b ? 0 : -DJ[b]),
      nv = DI[a] + (a === b ? 0 : DI[b]);
    u[2 * q] = i * C + nu * margen;
    v[2 * q] = j * C + nv * margen;
    u[2 * q + 1] = (i + DI[b] / 2) * C - DJ[b] * margen;
    v[2 * q + 1] = (j + DJ[b] / 2) * C + DI[b] * margen;
  }
  for (let w = 0; w < vueltas; w++) {
    for (let q = 0; q < n; q++) {
      const a = q ? q - 1 : n - 1,
        b = q + 1 < n ? q + 1 : 0;
      u2[q] = u[a] / 4 + u[q] / 2 + u[b] / 4;
      v2[q] = v[a] / 4 + v[q] / 2 + v[b] / 4;
    }
    [u, u2] = [u2, u];
    [v, v2] = [v2, v];
  }
  const caja = { u0: 1e9, u1: -1e9, v0: 1e9, v1: -1e9 };
  for (let q = 0; q < n; q++) {
    ondular(u[q] + i0 * C, v[q] + j0 * C);
    u[q] = O.u;
    v[q] = O.v;
    caja.u0 = Math.min(caja.u0, O.u);
    caja.u1 = Math.max(caja.u1, O.u);
    caja.v0 = Math.min(caja.v0, O.v);
    caja.v1 = Math.max(caja.v1, O.v);
  }
  return { n, u, v, ...caja };
}
