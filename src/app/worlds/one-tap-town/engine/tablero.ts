/* The board: the pieces of the net, who is beside whom, and in which order they are drawn. It never changes. */
import { LADOS } from './mapa';
import { crearReja } from './reja';
import type { Punto } from './tipos';

export interface Celda {
  readonly id: number;
  /** Its four corners: their numbers, and where they are. */
  readonly v: readonly number[];
  readonly q: readonly Punto[];
  /** Its middle. */
  readonly x: number;
  readonly y: number;
  /** The piece at each side, or -1 at the edge of the planet. */
  readonly lados: readonly number[];
  readonly enElBorde: readonly boolean[];
  /** The sides that look at us, the widest first, and the ones that look away. */
  readonly frentes: readonly number[];
  readonly fondos: readonly number[];
  /** Of the first ones, those where a door is seen. The others are nearly from their side, as a line. */
  readonly deCara: readonly number[];
  /** Its place in the order of drawing. */
  readonly turno: number;
}

const reja = crearReja();
/** The corners of the net, and the angle of the ones that are at the edge. */
export const V = reja.V,
  giroDeOrilla = reja.giro;
/** All the pieces. The number of a piece is its place in this list. */
export const celdas: readonly Celda[] = ordenar(armar());
/** The pieces from the back to the front, and the ones around each corner. */
export const orden = [...celdas].sort((a, b) => a.turno - b.turno).map((c) => c.id);
export const alrededor: readonly (readonly number[])[] = V.map((_, v) =>
  celdas.filter((c) => c.v.includes(v)).map((c) => c.id),
);
/** The pieces that touch any of those ones, and those ones too. */
export const queTocan = (ids: Iterable<number>): Set<number> =>
  new Set([...ids].flatMap((i) => celdas[i].v.flatMap((v) => alrededor[v])));

function armar(): Omit<Celda, 'turno'>[] {
  const dueno = new Map<string, number>();
  reja.quads.forEach((v, id) => v.forEach((a, k) => dueno.set(`${a}>${v[(k + 1) % 4]}`, id)));
  return reja.quads.map((v, id) => {
    const q = v.map((i) => V[i]),
      ancho = (k: number) => q[k][0] - q[(k + 1) % 4][0],
      largo = (k: number) => Math.hypot(ancho(k), q[k][1] - q[(k + 1) % 4][1]),
      frentes = LADOS.filter((k) => ancho(k) > 12).sort((a, b) => ancho(b) - ancho(a));
    return {
      id,
      v,
      q,
      x: q.reduce((s, p) => s + p[0], 0) / 4,
      y: q.reduce((s, p) => s + p[1], 0) / 4,
      // The one beside walks the same side the other way.
      lados: v.map((a, k) => dueno.get(`${v[(k + 1) % 4]}>${a}`) ?? -1),
      enElBorde: v.map((i) => reja.giro.has(i)),
      frentes,
      fondos: LADOS.filter((k) => ancho(k) < -12).sort((a, b) => ancho(a) - ancho(b)),
      deCara: frentes.filter((k) => ancho(k) / largo(k) >= 0.2),
    };
  });
}

/** From back to front. A piece waits for the ones that are behind it through one of its sides. */
function ordenar(cs: readonly Omit<Celda, 'turno'>[]): Celda[] {
  const espera = cs.map(() => 0),
    turnos = cs.map(() => 0),
    tapa = cs.map((c) => c.lados.filter((j, k) => j >= 0 && c.q[(k + 1) % 4][0] < c.q[k][0] - 0.5));
  for (const js of tapa) for (const j of js) espera[j]++;
  const listas = cs.filter((c) => !espera[c.id]);
  for (let turno = 0; listas.length; turno++) {
    const c = listas.sort((a, b) => a.y - b.y).shift()!;
    turnos[c.id] = turno;
    for (const j of tapa[c.id]) if (!--espera[j]) listas.push(cs[j]);
  }
  return cs.map((c) => ({ ...c, turno: turnos[c.id] }));
}

/** The side of the neighbour that touches side `k` of a piece. */
export const contraria = (c: Celda, k: number): number => celdas[c.lados[k]].lados.indexOf(c.id);

export function dentro(q: readonly Punto[], x: number, y: number): boolean {
  let si = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [ax, ay] = q[i],
      [bx, by] = q[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) si = !si;
  }
  return si;
}
export const celdaEn = (x: number, y: number): Celda | null =>
  celdas.find((c) => dentro(c.q, x, y)) ?? null;

/** A point inside a piece: `u` and `v` go from 0 to 1. */
export function punto({ q: [a, b, d, e] }: Celda, u: number, v: number): Punto {
  const m = (k: 0 | 1) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (e[k] * (1 - u) + d[k] * u) * v;
  return [m(0), m(1)];
}
/** The middle of one of its sides. */
export function mitad({ q }: Celda, k: number): Punto {
  const [ax, ay] = q[k],
    [bx, by] = q[(k + 1) % 4];
  return [(ax + bx) / 2, (ay + by) / 2];
}
