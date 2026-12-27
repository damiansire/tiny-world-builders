/* The ground in pieces: the plain and every terrace over it, each with its outline and what lies on it. */
import { TAU } from '../../../drawings/pincel';
import type { Contornos, Lazo, Suavidad } from './contornos';
import { C, MU, MV, N, NU, NV, TOPE, celda, columna, fila, mod } from './mapa';
import type { Alturas, Mascara } from './tipos';

/** What the outlines need to know about the world. */
export interface Terreno {
  readonly tierra: Alturas;
  readonly agua: Mascara;
  readonly camino: Mascara;
  readonly enPlaza: Mascara;
}
export interface Pieza {
  readonly nivel: number;
  /** Its nearest and farthest rows of the window. */
  jmin: number;
  jmax: number;
  /** The nearest one in each column, or NV. */
  readonly cerca: Int16Array;
  /** Its place in the order they are painted, from the back to the front. The plain has none. */
  lugar: number;
  readonly hijos: Pieza[];
  /** Its cells of the window; and the ones that no other terrace covers, the farthest first. */
  readonly celdas: number[];
  suyas: readonly number[];
  borde: readonly Lazo[];
  agua: readonly Lazo[];
  camino: readonly Lazo[];
  plaza: readonly Lazo[];
  /** Two more tones of grass. */
  claro: readonly Lazo[];
  hondo: readonly Lazo[];
}
export interface Relieve {
  /** The first cell of the window. */
  readonly i0: number;
  readonly j0: number;
  /** For each cell of the window: which one of the world it is, and its level. */
  readonly de: Int32Array;
  readonly alto: Int8Array;
  readonly llano: Pieza;
  readonly terrazas: readonly Pieza[];
  /** For each level, the place of the terrace that covers each cell of the window, or -1. */
  readonly lugarDe: readonly Int16Array[];
}

/** Soft stains that close on themselves like the world. */
export const RUIDO = Float32Array.from({ length: N }, (_, c) => {
  const a = ((columna(c) + 0.5) * C * TAU) / MU,
    b = ((fila(c) + 0.5) * C * TAU) / MV;
  return (
    (Math.sin(5 * a + 2 * b + 0.8) +
      Math.sin(3 * b - 6 * a + 2.2) +
      0.8 * Math.sin(9 * a + 5 * b + 4) +
      0.7 * Math.sin(8 * b - 3 * a + 1)) /
    2.6
  );
});
export const HONDO = -0.34,
  CLARO = 0.36;

const pieza = (nivel: number): Pieza => ({
  nivel,
  jmin: nivel ? 1e9 : -1,
  jmax: -1,
  cerca: new Int16Array(NU).fill(NV),
  lugar: -1,
  hijos: [],
  celdas: [],
  suyas: [],
  borde: [],
  agua: [],
  camino: [],
  plaza: [],
  claro: [],
  hondo: [],
});
/** All that `a` has in the columns of `b` is farther than `b`. */
function detrasDe(a: Pieza, b: Pieza): boolean {
  let juntas = false;
  for (let i = 0; i < NU && a.jmax > b.jmin; i++) {
    if (a.cerca[i] === NV || b.cerca[i] === NV) continue;
    if (a.cerca[i] < b.cerca[i]) return false;
    juntas = true;
  }
  return juntas;
}
/** The neighbours of a cell inside the window. */
function* vecinas(k: number): Generator<number> {
  const i = k % NU,
    j = (k / NU) | 0;
  if (i > 0) yield k - 1;
  if (i < NU - 1) yield k + 1;
  if (j > 0) yield k - NU;
  if (j < NV - 1) yield k + NU;
}

/** The ground seen from a window of the closed world, whose first cell is (i0, j0). */
export function separar(
  { tierra, agua, camino, enPlaza }: Terreno,
  { i: i0, j: j0 }: { readonly i: number; readonly j: number },
  contornos: Contornos,
): Relieve {
  const de = new Int32Array(N),
    alto = new Int8Array(N);
  for (let j = 0, k = 0; j < NV; j++)
    for (let i = 0; i < NU; i++, k++) {
      de[k] = celda(i0 + i, j0 + j);
      alto[k] = tierra[de[k]];
    }

  // Each terrace is the cells that touch and are at least that high. It stands on the one below.
  const llano = pieza(0),
    piezas: Pieza[] = [],
    marcas: Int16Array[] = [new Int16Array(N).fill(-1)];
  for (let nivel = 1; nivel <= TOPE; nivel++) {
    const marca = new Int16Array(N).fill(-1);
    marcas.push(marca);
    for (let k = 0; k < N; k++) {
      if (alto[k] < nivel || marca[k] >= 0) continue;
      const z = pieza(nivel),
        cola = [k];
      marca[k] = piezas.length;
      for (let q = cola.pop(); q !== undefined; q = cola.pop()) {
        z.celdas.push(q);
        z.jmin = Math.min(z.jmin, (q / NU) | 0);
        z.jmax = Math.max(z.jmax, (q / NU) | 0);
        z.cerca[q % NU] = Math.min(z.cerca[q % NU], (q / NU) | 0);
        for (const o of vecinas(q))
          if (alto[o] >= nivel && marca[o] < 0) {
            marca[o] = marca[k];
            cola.push(o);
          }
      }
      (nivel === 1 ? llano : piezas[marcas[nivel - 1][k]]).hijos.push(z);
      piezas.push(z);
    }
  }
  for (let k = 0; k < N; k++) if (!alto[k]) llano.celdas.push(k);
  const terrazas: Pieza[] = [];
  const ordenar = (z: Pieza): void => {
    const faltan = [...z.hijos].sort((a, b) => b.jmin - a.jmin);
    while (faltan.length) {
      // One with an arm that comes near can still be behind the next one.
      const k = faltan.findIndex((h) => !faltan.some((o) => o !== h && detrasDe(o, h))),
        [h] = faltan.splice(Math.max(0, k), 1);
      h.lugar = terrazas.length;
      terrazas.push(h);
      ordenar(h);
    }
  };
  ordenar(llano);
  const lugarDe = marcas.map((m) => Int16Array.from(m, (id) => (id < 0 ? -1 : piezas[id].lugar)));

  for (const z of [llano, ...terrazas]) {
    const suyas = z.celdas.filter((k) => alto[k] === z.nivel).sort((a, b) => b - a);
    z.suyas = suyas;
    const capa = (si: (c: number) => unknown): Mascara | null => {
      let m: Mascara | null = null;
      for (const k of suyas) if (si(de[k])) (m ??= new Uint8Array(N))[k] = 1;
      return m;
    };
    const contorno = (m: Mascara | null, margen: number, vueltas: number) =>
      m ? contornos(m, i0, j0, { margen, vueltas }) : [];
    const senda = capa((c) => camino[c] && !agua[c]);
    if (senda) {
      const pisada = senda.slice();
      for (const k of suyas) {
        const c = de[k];
        // The path goes a little under the bridge.
        if (camino[c] && agua[c] && [...vecinas(k)].some((o) => senda[o])) pisada[k] = 1;
        // And it reaches the lip of its terrace, where the steps start.
        if (senda[k])
          for (const o of vecinas(k))
            if (alto[o] < z.nivel && camino[de[o]] && !agua[de[o]]) pisada[o] = 1;
      }
      z.camino = contorno(pisada, 4, 3);
    }
    if (z.nivel) {
      const todo = new Uint8Array(N);
      for (const k of z.celdas) todo[k] = 1;
      z.borde = contorno(todo, 1.5 * (z.nivel - 1), 4);
    }
    z.agua = contorno(
      capa((c) => agua[c]),
      2,
      4,
    );
    z.plaza = contorno(
      capa((c) => enPlaza[c]),
      5,
      7,
    );
    z.claro = contorno(
      capa((c) => RUIDO[c] > CLARO),
      5,
      6,
    );
    z.hondo = contorno(
      capa((c) => RUIDO[c] < HONDO),
      5,
      6,
    );
  }
  return { i0, j0, de, alto, llano, terrazas, lugarDe };
}

/** The outline of some cells of the world, seen from the window of `g`. */
export function contornoDe(
  celdas: readonly number[],
  { i0, j0 }: Relieve,
  contornos: Contornos,
  suavidad: Suavidad,
): readonly Lazo[] {
  const m = new Uint8Array(N);
  for (const c of celdas) m[mod(fila(c) - j0, NV) * NU + mod(columna(c) - i0, NU)] = 1;
  return contornos(m, i0, j0, suavidad);
}
