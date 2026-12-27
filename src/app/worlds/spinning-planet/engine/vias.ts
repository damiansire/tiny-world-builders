/* The path as it is drawn: a band that bends from cell to cell, over each step of the ground. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { banda, medio } from './cintas';
import { R, celda, vecinas } from './malla';
import { escalonDe } from './relieve';
import type { Celdas } from './tipos';
import { plano, redondel, type Pedazos } from './trazo';
import { alrededor, ejesEn, norma, por, suma, type V3 } from './vector';

/** Half of its width. */
export const ANCHO = 19;
/** Where each cell of the path is drawn. */
export type Nodos = ReadonlyMap<number, V3>;
export interface Vias {
  /** What there is on each step of the ground. */
  readonly pedazos: readonly Pedazos[];
  readonly piedritas: readonly (readonly (readonly [n: V3, r: number])[])[];
}

/**
 * The zigzag of the mesh, softened. Each cell looks only at the ones it touches: erasing one does not move the rest of
 * the path.
 */
export const suavizar = (camino: Celdas): Nodos =>
  new Map(
    [...camino].map((c) => {
      const p = celda[c],
        [a, b, otra] = vecinas[c].filter((v) => camino.has(v));
      if (b === undefined || otra !== undefined) return [c, p];
      return [c, norma(suma(por(p, 2), suma(celda[a], celda[b])))];
    }),
  );

export function pavimentar(camino: Celdas, tierra: Int8Array, agua: Celdas, nodos: Nodos): Vias {
  const pedazos: Float32Array[][] = [[], [], [], []],
    piedritas: (readonly [V3, number])[][] = [[], [], [], []];
  for (const c of camino) {
    if (agua.has(c)) continue;
    const k = escalonDe(tierra, c);
    pedazos[k].push(...unaCelda(c, camino, nodos));
    const n = nodos.get(c)!,
      [e, g] = ejesEn(n);
    for (let i = 0; i < 3; i++) {
      const a = azar(c * 3 + i) * TAU,
        r = azar(c * 5 + i) * 13;
      piedritas[k].push([alrededor(n, e, g, a, r / R), 2 + azar(c + i) * 2.4]);
    }
  }
  // Three that touch each other have no hole between them.
  const seca = (c: number): boolean => camino.has(c) && !agua.has(c);
  for (const a of camino)
    vecinas[a].forEach((b, i, l) => {
      const c = l[(i + 1) % l.length];
      if (a > b || a > c || !seca(a) || !seca(b) || !seca(c)) return;
      if (tierra[a] === tierra[b] && tierra[b] === tierra[c])
        pedazos[escalonDe(tierra, a)].push(plano([nodos.get(a)!, nodos.get(b)!, nodos.get(c)!]));
    });
  return { pedazos, piedritas };
}
/** A cell takes its shape from the ones around: a curve between two, a filled corner between three. */
function* unaCelda(c: number, camino: Celdas, nodos: Nodos): Generator<Float32Array> {
  const n = nodos.get(c)!,
    lados = vecinas[c].filter((v) => camino.has(v)),
    mitad = (v: number): V3 => medio(n, nodos.get(v)!),
    juntas = (a: number, b: number): boolean => vecinas[a].includes(b),
    pasa = lados.length === 2 && !juntas(lados[0], lados[1]);
  if (pasa) {
    yield banda(mitad(lados[0]), n, mitad(lados[1]), ANCHO);
    return;
  }
  yield redondel(n, ANCHO);
  for (const v of lados) {
    const m = mitad(v);
    yield banda(m, medio(m, n), n, ANCHO, ANCHO, 2);
  }
  for (const [i, a] of lados.entries()) {
    const b = lados[(i + 1) % lados.length];
    if (lados.length > 2 && !juntas(a, b)) yield banda(mitad(a), n, mitad(b), ANCHO);
  }
}
