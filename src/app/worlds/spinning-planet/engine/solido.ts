/* Convex bodies with flat faces: a box, a cut gem, a stone. */
import { cruz, dot, norma, por, resta, suma, type V3 } from './vector';

export interface Cara {
  /** Its corners, any way round. */
  readonly v: readonly number[];
  readonly n: V3;
}
export interface Solido {
  readonly vs: readonly V3[];
  readonly caras: readonly Cara[];
  /** Two corners, and the two faces that meet there. */
  readonly aristas: readonly (readonly [a: number, b: number, p: number, q: number])[];
}

/** The normals are taken away from the middle: that is why it has to be convex. */
export function solido(vs: readonly V3[], cs: readonly (readonly number[])[]): Solido {
  const medio = por(
    vs.reduce((a, b) => suma(a, b)),
    1 / vs.length,
  );
  const caras = cs.map((v): Cara => {
    const n = norma(cruz(resta(vs[v[1]], vs[v[0]]), resta(vs[v[2]], vs[v[0]])));
    return { v, n: dot(n, resta(vs[v[0]], medio)) < 0 ? por(n, -1) : n };
  });
  const aristas = new Map<number, number[]>();
  caras.forEach(({ v }, i) =>
    v.forEach((a, k) => {
      const b = v[(k + 1) % v.length],
        llave = Math.min(a, b) * 999 + Math.max(a, b),
        ya = aristas.get(llave);
      if (ya) ya.push(i);
      else aristas.set(llave, [a, b, i]);
    }),
  );
  return { vs, caras, aristas: [...aristas.values()] as never };
}
/** A box, or one that gets narrower: `w` and `d` at the bottom, `W` and `D` at the top. */
export function bloque([x, y, z]: V3, [w, h, d]: V3, W = w, D = d): Solido {
  const piso = (y: number, w: number, d: number): V3[] => [
    [x - w / 2, y, z - d / 2],
    [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2],
    [x - w / 2, y, z + d / 2],
  ];
  return solido(
    [...piso(y, w, d), ...piso(y + h, W, D)],
    [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [1, 2, 6, 5],
      [3, 0, 4, 7],
    ],
  );
}
