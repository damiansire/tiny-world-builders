/* The lines where a grid of numbers goes through a height, closed and smooth. */
import { alRas, lejos, mas, unidad, type V3 } from './esfera';
import type { Lazo, Pieza } from './tipos';

/** With fewer places than this, a line is a dot. */
const PUNTOS = 6;
/**
 * For each way in which the corners of a cell are over the height, the sides that its line joins: top 0, right
 * 1, bottom 2 and left 3. The high side stays at the left.
 */
// prettier-ignore
const LADOS: readonly (readonly (readonly [de: number, a: number])[])[] = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[1, 0]], [[1, 0], [3, 2]], [[2, 0]], [[3, 0]],
  [[0, 3]], [[0, 2]], [[0, 3], [2, 1]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], [],
];

/**
 * The lines of each one of some heights. `lugar` gives where on the ball a place of the grid is. The numbers at the
 * border have to be low.
 */
export function contornos(
  F: Float32Array,
  n: number,
  alturas: readonly number[],
  lugar: (i: number, j: number) => V3,
): Lazo[][] {
  // The sides of the cells have a number: twice the one of the place where they begin, plus 1 if they go down.
  // Every line that is followed leaves this clean for the next height.
  const sigue = new Int32Array(2 * n * n).fill(-1),
    celdas = cruzadas(F, n, alturas);
  return alturas.map((u, cual) => {
    const empiezan: number[] = [];
    for (const k of celdas[cual]) {
      const m =
          (F[k] >= u ? 8 : 0) |
          (F[k + 1] >= u ? 4 : 0) |
          (F[k + n + 1] >= u ? 2 : 0) |
          (F[k + n] >= u ? 1 : 0),
        lado = [2 * k, 2 * (k + 1) + 1, 2 * (k + n), 2 * k + 1];
      for (const [de, a] of LADOS[m]) {
        sigue[lado[de]] = lado[a];
        empiezan.push(lado[de]);
      }
    }
    const donde = (e: number): Par => {
      const k = e >> 1,
        i = k % n,
        j = (k - i) / n,
        t = (u - F[k]) / (F[e & 1 ? k + n : k + 1] - F[k]);
      return e & 1 ? [i, j + t] : [i + t, j];
    };
    const lazos: Lazo[] = [];
    for (const primero of empiezan) {
      const q: Par[] = [];
      for (let e = primero; sigue[e] >= 0;) {
        q.push(donde(e));
        const s = sigue[e];
        sigue[e] = -1;
        e = s;
      }
      if (q.length >= PUNTOS) lazos.push(enLaBola(suavizar(q), lugar));
    }
    return lazos;
  });
}
/** For each height, the cells that have some corners over it and some under it. All of them are looked at once. */
function cruzadas(F: Float32Array, n: number, alturas: readonly number[]): number[][] {
  const q: number[][] = alturas.map(() => []);
  for (let j = 0; j < n - 1; j++)
    for (let k = j * n; k < j * n + n - 1; k++) {
      const a = F[k],
        b = F[k + 1],
        c = F[k + n],
        d = F[k + n + 1];
      if (a === b && a === c && a === d) continue;
      const menos = Math.min(a, b, c, d),
        mas = Math.max(a, b, c, d);
      for (let i = 0; i < alturas.length; i++)
        if (menos < alturas[i] && mas >= alturas[i]) q[i].push(k);
    }
  return q;
}

type Par = readonly [i: number, j: number];
function suavizar(q: readonly Par[]): Par[] {
  return q.map(([x, y], i) => {
    const a = q.at(i - 1)!,
      b = q[(i + 1) % q.length];
    return [x * 0.5 + (a[0] + b[0]) * 0.25, y * 0.5 + (a[1] + b[1]) * 0.25];
  });
}
function enLaBola(q: readonly Par[], lugar: (i: number, j: number) => V3): Lazo {
  const n = q.length,
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3);
  let x = 0,
    y = 0;
  q.forEach(([i, j], k) => {
    const a = q.at(k - 1)!,
      b = q[(k + 1) % n],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1,
      p = lugar(i, j),
      afuera = lugar(i + (dy / d) * 0.5, j - (dx / d) * 0.5);
    P.set(p, k * 3);
    N.set(unidad(mas(afuera, p, -1)), k * 3);
    x += i / n;
    y += j / n;
  });
  return conRadio(P, N, n, lugar(x, y));
}
function conRadio(P: Float32Array, N: Float32Array, n: number, c: V3): Lazo {
  let radio = 0;
  for (let k = 0; k < n; k++)
    radio = Math.max(radio, lejos(c, [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]));
  return { P, N, n, c, radio };
}
/** A line made by hand around `c`: `lugar` gives its places, in order. */
export function lazoDe(c: V3, n: number, lugar: (k: number) => V3): Lazo {
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const p = lugar(k);
    P.set(p, k * 3);
    N.set(alRas(mas(p, c, -1), p), k * 3);
  }
  return conRadio(P, N, n, c);
}

export const lugarDe = ({ P }: Lazo, k: number): V3 => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
export const salidaDe = ({ N }: Lazo, k: number): V3 => [N[k * 3], N[k * 3 + 1], N[k * 3 + 2]];

/** The same line with one of every `k` places: from far nobody sees the others. */
export function menosPuntos(l: Lazo, k: number): Lazo {
  const n = Math.floor(l.n / k);
  if (n < 9) return l;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = Math.floor((i * l.n) / n) * 3;
    P.set(l.P.subarray(j, j + 3), i * 3);
    N.set(l.N.subarray(j, j + 3), i * 3);
  }
  return { P, N, n, c: l.c, radio: l.radio };
}

/** The lines of one height by the ground that each one belongs to. They never cross: a hollow is an odd one in. */
export function porPiezas(lazos: readonly Lazo[]): Pieza[] {
  if (lazos.length < 2) return lazos.map((l) => [l]);
  const alrededor = new Map(
      lazos.map((l) => [l, lazos.filter((o) => o !== l && rodea(o, lugarDe(l, 0)))]),
    ),
    hondura = (l: Lazo) => alrededor.get(l)!.length,
    piezas = new Map(lazos.filter((l) => hondura(l) % 2 === 0).map((l) => [l, [l]]));
  for (const l of lazos)
    if (!piezas.has(l))
      piezas.get(alrededor.get(l)!.reduce((a, b) => (hondura(b) > hondura(a) ? b : a)))?.push(l);
  return [...piezas.values()];
}
/** Whether `p` is on a piece of ground, and not in one of its hollows. */
export const estaSobre = (pieza: Pieza, p: V3): boolean =>
  pieza.filter((l) => rodea(l, p)).length % 2 === 1;

/** Whether `p` is inside a line. It is asked on the flat ground at `p`. */
export function rodea({ P, n }: Lazo, p: V3): boolean {
  const [nx, ny, nz] = alRas(Math.abs(p[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], p),
    // The other hand of the ground at `p`.
    ex = ny * p[2] - nz * p[1],
    ey = nz * p[0] - nx * p[2],
    ez = nx * p[1] - ny * p[0];
  let dentro = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = i * 3,
      b = j * 3,
      yi = P[a] * nx + P[a + 1] * ny + P[a + 2] * nz,
      yj = P[b] * nx + P[b + 1] * ny + P[b + 2] * nz;
    if (yi > 0 === yj > 0) continue;
    const xi = P[a] * ex + P[a + 1] * ey + P[a + 2] * ez,
      xj = P[b] * ex + P[b + 1] * ey + P[b + 2] * ez;
    if (xi + ((xj - xi) * -yi) / (yj - yi) > 0) dentro = !dentro;
  }
  return dentro;
}
