/*
 * The planet as a ball. A place is a vector of length 1 from its center, and so is a direction along the
 * ground. There are no maps and no poles: sailing north for a long time brings you back from the south.
 */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';

export type V3 = readonly [x: number, y: number, z: number];

/** Radius of the planet, in the units of the drawings: a house is some 130 wide. */
export const R = 3000;

export const punto = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** a + b * k */
export const mas = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const por = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export function unidad(a: V3): V3 {
  const n = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
}
/** What is left of `a` along the ground at `p`, as a direction. */
export const alRas = (a: V3, p: V3): V3 => unidad(mas(a, p, -punto(p, a)));
/** The direction at `p` that points to `q`. */
export const hacia = (p: V3, q: V3): V3 => alRas(q, p);

/** From `p`, `d` units along the ground toward `dir`. */
export function ir(p: V3, dir: V3, d: number): V3 {
  const c = Math.cos(d / R),
    s = Math.sin(d / R);
  return [p[0] * c + dir[0] * s, p[1] * c + dir[1] * s, p[2] * c + dir[2] * s];
}
/** A direction carried along the ground from `p` to `q` without turning it. */
export function llevar(dir: V3, p: V3, q: V3): V3 {
  const k = punto(dir, q) / (1 + punto(p, q));
  return unidad([
    dir[0] - k * (p[0] + q[0]),
    dir[1] - k * (p[1] + q[1]),
    dir[2] - k * (p[2] + q[2]),
  ]);
}
/** The turn of the whole ball that takes `a` to `b`. */
export function giroDe(a: V3, b: V3): (v: V3) => V3 {
  const eje = cruz(a, b),
    k = 1 / (1 + punto(a, b));
  return (v) => {
    const l = cruz(eje, v);
    return unidad(mas(mas(v, l), cruz(eje, l), k));
  };
}
/** How far it is along the ground, in units. */
export function lejos(a: V3, b: V3): number {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    z = a[2] - b[2];
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x * x + y * y + z * z) / 2));
}
/** Two places that are less than `d` units apart have a product that is over this. */
export const alcance = (d: number): number => Math.cos(d / R);

/** A direction at `p`, turned `a` to the left. */
export function girar(dir: V3, p: V3, a: number): V3 {
  const l = cruz(p, dir),
    c = Math.cos(a),
    s = Math.sin(a);
  return unidad([dir[0] * c + l[0] * s, dir[1] * c + l[1] * s, dir[2] * c + l[2] * s]);
}
/** How much `a` has to turn to the left, at `p`, to be `b`. */
export const aLaIzquierda = (p: V3, a: V3, b: V3): number =>
  Math.atan2(punto(cruz(p, a), b), punto(a, b));
/** A part of the way from `a` to `b`. */
export const medio = (a: V3, b: V3, t: number): V3 => unidad(mas(por(a, 1 - t), b, t));

/** A flat map around `c`: x to the east and y to the north, in units. Far from `c` it stretches. */
export interface Mapa {
  readonly c: V3;
  readonly este: V3;
  readonly norte: V3;
  p(x: number, y: number): V3;
  xy(q: V3): readonly [x: number, y: number];
}
export function mapa(c: V3, haciaElNorte: V3): Mapa {
  const n = alRas(haciaElNorte, c),
    e = cruz(n, c);
  return {
    c,
    este: e,
    norte: n,
    p(x, y) {
      const d = Math.hypot(x, y);
      return d < 1e-6 ? c : ir(c, mas(por(e, x / d), n, y / d), d);
    },
    xy(q) {
      const x = punto(q, e),
        y = punto(q, n),
        s = Math.hypot(x, y);
      if (s < 1e-9) return [0, 0];
      const k = (R * Math.atan2(s, punto(q, c))) / s;
      return [x * k, y * k];
    },
  };
}
/** The places of a circle around `p`, `r` units from it. */
export function ronda(p: V3, r: number, cuantos: number): V3[] {
  const m = mapa(p, Math.abs(p[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
  return Array.from({ length: cuantos }, (_, k) => {
    const a = (k / cuantos) * TAU;
    return m.p(Math.cos(a) * r, Math.sin(a) * r);
  });
}

export const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
export const vuelta = (a: number): number => {
  const v = (a + Math.PI) % TAU;
  return (v < 0 ? v + TAU : v) - Math.PI;
};
/** In degrees, the short way around. */
export const vueltaEnGrados = (g: number): number => (vuelta((g * Math.PI) / 180) * 180) / Math.PI;

/** From -1 to 1, without a seam anywhere on the ball. `f` is how fine it is. */
export function ruido(p: V3, f: number): number {
  const x = p[0] * f,
    y = p[1] * f,
    z = p[2] * f;
  return (
    (Math.sin(x * 1.13 + 2.1 * Math.sin(y * 0.77 + 1.3)) +
      Math.sin(y * 1.31 + 2.3 * Math.sin(z * 0.91 + 4.2)) +
      Math.sin(z * 1.22 + 1.9 * Math.sin(x * 0.83 + 2.2))) /
    3
  );
}

/** `n` places spread evenly over the ball, in order from one pole to the other. */
export function espiral(k: number, n: number, giro = 0, paso = 2.4): V3 {
  const y = 1 - (2 * (k + 0.5)) / n,
    q = Math.sqrt(1 - y * y),
    a = k * paso + giro;
  return [Math.cos(a) * q, y, Math.sin(a) * q];
}
/** The places of the net are not right on the spiral: they tremble this much, in radians. */
const TIEMBLA = 0.014;
/** What of that spiral may be less than `d` units from `p`: a slice of it. */
export function rebanada(p: V3, d: number, n: number): readonly [desde: number, hasta: number] {
  const polo = Math.acos(limitar(p[1], -1, 1)),
    a = d / R + TIEMBLA,
    fila = (t: number) => ((1 - Math.cos(limitar(t, 0, Math.PI))) / 2) * n;
  return [Math.floor(fila(polo - a)), Math.ceil(fila(polo + a))];
}
