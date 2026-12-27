/*
 * The grid over the ball: an icosahedron with each triangle cut in four, several times. There are no poles
 * and no seam, and all the cells are almost the same size. A cell is a corner of the fourth cut; the fifth
 * one is the fine mesh where the outlines are traced. The corners of a cut keep their number in the next.
 */
import { angulo, dot, ejesEn, norma, suma, type V3 } from './vector';

/** The radius of the planet, in the units of the drawings. */
export const R = 640;
/** How many cells there are: 10 * 4^cuts + 2. */
export const CELDAS = 2562;
/** The corners of the second cut are spread evenly: any place has one of them a few steps away. */
const REPARTIDAS = 162;

type Triangulo = readonly [number, number, number];
/** One number for a pair of corners, whatever their order. */
const claveDe = (a: number, b: number): number => Math.min(a, b) * 65536 + Math.max(a, b);

const ORO = (1 + Math.sqrt(5)) / 2;
const ESQUINAS: readonly V3[] = [
  [-1, ORO, 0],
  [1, ORO, 0],
  [-1, -ORO, 0],
  [1, -ORO, 0],
  [0, -1, ORO],
  [0, 1, ORO],
  [0, -1, -ORO],
  [0, 1, -ORO],
  [ORO, 0, -1],
  [ORO, 0, 1],
  [-ORO, 0, -1],
  [-ORO, 0, 1],
];
// prettier-ignore
const CARAS: readonly Triangulo[] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

function icoesfera(cortes: number) {
  const v = ESQUINAS.map(norma),
    /** The two corners that each corner was born between. */
    padres: (readonly [number, number])[] = v.map(() => [0, 0]),
    niveles = [CARAS];
  for (let k = 0; k < cortes; k++) {
    const medios = new Map<number, number>();
    const medio = (a: number, b: number): number => {
      const llave = claveDe(a, b);
      let i = medios.get(llave);
      if (i === undefined) {
        i = v.push(norma(suma(v[a], v[b]))) - 1;
        padres.push([a, b]);
        medios.set(llave, i);
      }
      return i;
    };
    niveles.push(
      niveles[k].flatMap(([a, b, c]): Triangulo[] => {
        const x = medio(a, b),
          y = medio(b, c),
          z = medio(c, a);
        return [
          [a, x, z],
          [x, b, y],
          [z, y, c],
          [x, y, z],
        ];
      }),
    );
  }
  return { v, niveles, padres };
}

const { v: puntos, niveles, padres } = icoesfera(5);
export const PUNTOS: readonly V3[] = puntos;
export const PADRES = padres;
export const FINOS = puntos.length;
export const celda: readonly V3[] = puntos.slice(0, CELDAS);

/** The corners around each corner, in order, against the clock as seen from outside. */
function vecinasDe(triangulos: readonly Triangulo[], cuantas: number): number[][] {
  const s = Array.from({ length: cuantas }, () => new Set<number>());
  for (const [a, b, c] of triangulos) {
    s[a].add(b).add(c);
    s[b].add(a).add(c);
    s[c].add(a).add(b);
  }
  return s.map((x, i) => {
    const [e, g] = ejesEn(puntos[i]),
      a = (p: number): number => Math.atan2(dot(puntos[p], g), dot(puntos[p], e));
    return [...x].sort((p, q) => a(p) - a(q));
  });
}
/** Six for each cell, except the twelve corners of the icosahedron, which have five. */
export const vecinas: readonly (readonly number[])[] = vecinasDe(niveles[4], CELDAS);
/** The same on the fine mesh, six places for each corner: where there are five, the last one is -1. */
export const VECINAS_FINAS = Int16Array.from(
  vecinasDe(niveles[5], FINOS).flatMap((x) => (x.length < 6 ? [...x, -1] : x)),
);

/** The fine triangles, three corners after another, and the number of their three edges. */
export const TRIANGULOS = Uint16Array.from(niveles[5].flat());
export const { ARISTAS, ARISTAS_DE } = numerarAristas(niveles[5]);
function numerarAristas(triangulos: readonly Triangulo[]) {
  const numero = new Map<number, number>(),
    ARISTAS: (readonly [number, number])[] = [],
    ARISTAS_DE = new Uint16Array(triangulos.length * 3);
  triangulos.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const p = t[k],
        q = t[(k + 1) % 3],
        llave = claveDe(p, q);
      let n = numero.get(llave);
      if (n === undefined) {
        n = ARISTAS.push([p, q]) - 1;
        numero.set(llave, n);
      }
      ARISTAS_DE[i * 3 + k] = n;
    }
  });
  return { ARISTAS, ARISTAS_DE };
}
const ENTRE_DOS = new Map<number, number>();
for (let i = CELDAS; i < FINOS; i++) {
  const [a, b] = padres[i];
  if (a < CELDAS && b < CELDAS) ENTRE_DOS.set(claveDe(a, b), i);
}
/** The corner of the fine mesh that is halfway between two cells that touch. */
export const finaEntre = (a: number, b: number): number => ENTRE_DOS.get(claveDe(a, b)) ?? a;

/** The cell nearest to a direction: from `desde`, always to the neighbour that is nearer. */
export function celdaDe(d: V3, desde = -1): number {
  let c = Math.max(0, desde),
    cerca = dot(celda[c], d);
  for (let i = 0; desde < 0 && i < REPARTIDAS; i++) {
    const p = dot(celda[i], d);
    if (p > cerca) {
      cerca = p;
      c = i;
    }
  }
  for (;;) {
    let sigue = -1;
    for (const v of vecinas[c]) {
      const p = dot(celda[v], d);
      if (p > cerca) {
        cerca = p;
        sigue = v;
      }
    }
    if (sigue < 0) return c;
    c = sigue;
  }
}
/** Every cell nearer than a distance over the ground, the nearest first. */
export function cercaDe(c: number, distancia: number): number[] {
  const lim = Math.cos(distancia / R),
    ya = new Set([c]),
    cola = [c];
  for (const x of cola)
    for (const v of vecinas[x])
      if (!ya.has(v) && dot(celda[v], celda[c]) > lim) {
        ya.add(v);
        cola.push(v);
      }
  return cola;
}
/** The cells at 0, 1, 2... steps of one. */
export function vueltasDe(c: number, n: number): number[][] {
  const v = [[c]],
    ya = new Set([c]);
  for (let k = 0; k < n; k++) {
    const s: number[] = [];
    for (const x of v[k])
      for (const y of vecinas[x])
        if (!ya.has(y)) {
          ya.add(y);
          s.push(y);
        }
    v.push(s);
  }
  return v;
}
/** Over the ground, in the units of the drawings. */
export const distancia = (a: V3, b: V3): number => angulo(a, b) * R;
/** Whether two places are nearer than that. */
export const juntos = (a: V3, b: V3, cuanto: number): boolean => dot(a, b) > Math.cos(cuanto / R);
