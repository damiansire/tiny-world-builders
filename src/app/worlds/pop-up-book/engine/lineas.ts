/* Lines drawn by a hand: walked step by step, without corners, and found by their place. */
import { limitar } from '../../../drawings/azar';
import type { Linea, Punto, Rect, Tramo } from './tipos';

/** The points of a line, one every so many units. Its end is always there. */
export function cada(puntos: Linea, paso: number): Punto[] {
  const r: Punto[] = [puntos[0]];
  let falta = paso;
  for (let k = 1; k < puntos.length; k++) {
    let [x, z] = puntos[k - 1];
    const [x1, z1] = puntos[k];
    let l = Math.hypot(x1 - x, z1 - z);
    while (l >= falta) {
      x += ((x1 - x) * falta) / l;
      z += ((z1 - z) * falta) / l;
      l -= falta;
      falta = paso;
      r.push([x, z]);
    }
    falta -= l;
  }
  const fin = puntos[puntos.length - 1],
    ultimo = r[r.length - 1];
  if (Math.hypot(fin[0] - ultimo[0], fin[1] - ultimo[1]) > paso * 0.35) r.push(fin);
  return r;
}

/** How many steps there are from one point that the hand left to the next one. */
const pasos = (a: Punto, b: Punto): number =>
  Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10));
const finos = new WeakMap<Linea, readonly Punto[]>();
/**
 * The same line without corners, one step every 10 units. The same line always gives the same steps, and each
 * piece of it has its own: to erase an end moves nothing far from there.
 */
export function fino(puntos: Linea): readonly Punto[] {
  let r = finos.get(puntos);
  if (r) return r;
  const ultimo = puntos.length - 1;
  r = puntos.flatMap((b, k): Punto[] => {
    if (k === ultimo) return [b];
    const a = puntos[Math.max(0, k - 1)],
      c = puntos[k + 1],
      d = puntos[Math.min(ultimo, k + 2)],
      n = pasos(b, c);
    return Array.from({ length: n }, (_, j) => [
      curva(a, b, c, d, 0, j / n),
      curva(a, b, c, d, 1, j / n),
    ]);
  });
  finos.set(puntos, r);
  return r;
}
/** Catmull-Rom: it goes from b to c, and knows where it comes from and where it goes next. */
function curva(a: Punto, b: Punto, c: Punto, d: Punto, n: 0 | 1, t: number): number {
  return (
    0.5 *
    (2 * b[n] +
      (c[n] - a[n]) * t +
      (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
      (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)
  );
}

/** What of a closed line is inside of a box: from its left and front to its right and back. */
export function enCaja(l: Linea, [x0, z0, x1, z1]: Rect): Punto[] {
  let r: Punto[] = [...l];
  for (const [eje, borde, lado] of [
    [0, x0, 1],
    [0, x1, -1],
    [1, z0, 1],
    [1, z1, -1],
  ] as const) {
    const quedan: Punto[] = [];
    let a = r[r.length - 1];
    for (const b of r) {
      const entra = (b[eje] - borde) * lado >= 0;
      if (entra !== (a[eje] - borde) * lado >= 0) {
        const t = (borde - a[eje]) / (b[eje] - a[eje]);
        quedan.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (entra) quedan.push(b);
      a = b;
    }
    r = quedan;
  }
  return r;
}

/** How far a place is from the piece of line between a and b. */
export function alTramo(x: number, z: number, [ax, az]: Punto, [bx, bz]: Punto): number {
  const dx = bx - ax,
    dz = bz - az,
    l = dx * dx + dz * dz,
    t = l ? limitar(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

// --- What is near a place, without asking the whole list ----------------------------------------------
interface Puesto {
  readonly x: number;
  readonly z: number;
}
const LADO = 96;
const casilla = (cx: number, cz: number): number => (cx + 500) * 1000 + cz + 500;
const repartos = new WeakMap<object, Map<number, unknown[]>>();
function repartir<T extends Puesto>(lista: readonly T[]): Map<number, [number, T][]> {
  let m = repartos.get(lista) as Map<number, [number, T][]> | undefined;
  if (m) return m;
  m = new Map();
  for (const [k, o] of lista.entries()) {
    const c = casilla(Math.floor(o.x / LADO), Math.floor(o.z / LADO)),
      suyos = m.get(c);
    if (suyos) suyos.push([k, o]);
    else m.set(c, [[k, o]]);
  }
  repartos.set(lista, m);
  return m;
}
/** Each one that is less than r away, in no order. */
export function visitar<T extends Puesto>(
  lista: readonly T[],
  x: number,
  z: number,
  r: number,
  fn: (o: T, d: number, k: number) => void,
): void {
  const m = repartir(lista);
  for (let cx = Math.floor((x - r) / LADO); cx <= Math.floor((x + r) / LADO); cx++)
    for (let cz = Math.floor((z - r) / LADO); cz <= Math.floor((z + r) / LADO); cz++)
      for (const [k, o] of m.get(casilla(cx, cz)) ?? []) {
        const d = Math.hypot(o.x - x, o.z - z);
        if (d < r) fn(o, d, k);
      }
}
/** The ones that are less than r away, in the order of the list. */
export function cerca<T extends Puesto>(lista: readonly T[], x: number, z: number, r: number): T[] {
  const cuales: number[] = [];
  visitar(lista, x, z, r, (_, __, k) => cuales.push(k));
  return cuales.sort((a, b) => a - b).map((k) => lista[k]);
}

/** One of the ones that are less than r away is like that. */
export function hayCerca<T extends Puesto>(
  lista: readonly T[],
  x: number,
  z: number,
  r: number,
  es: (o: T) => boolean,
): boolean {
  let hay = false;
  visitar(lista, x, z, r, (o) => (hay ||= es(o)));
  return hay;
}

/** One step of a path: its place, its line, and which step it is, of the line and of its piece. */
export interface Huella extends Puesto {
  readonly l: number;
  readonly i: number;
  readonly j: number;
}
const huellas = new WeakMap<readonly Tramo[], readonly Huella[]>();
export function huellasDe(tramos: readonly Tramo[]): readonly Huella[] {
  let r = huellas.get(tramos);
  if (!r) {
    r = tramos.flatMap(({ puntos }, l) => {
      const cuales = puntos.flatMap((p, k) => {
        const sigue = puntos[k + 1];
        return sigue ? Array.from({ length: pasos(p, sigue) }, (_, j) => j) : [0];
      });
      return fino(puntos).map(([x, z], i) => ({ x, z, l, i, j: cuales[i] }));
    });
    huellas.set(tramos, r);
  }
  return r;
}
/** The nearest step of any path, when there is one closer than `hasta`. */
export function alCamino(
  tramos: readonly Tramo[],
  x: number,
  z: number,
  hasta: number,
): { readonly d: number; readonly x: number; readonly z: number } {
  let mejor = { d: Infinity, x: 0, z: 0 };
  // Most of the times it is very near, and far away there are many more to ask.
  for (const r of hasta > LADO ? [LADO, hasta] : [hasta]) {
    visitar(huellasDe(tramos), x, z, r, (p, d) => {
      if (d < mejor.d) mejor = { d, x: p.x, z: p.z };
    });
    if (mejor.d < r) break;
  }
  return mejor;
}
