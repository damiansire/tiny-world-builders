/* Directions from the middle of the planet, and the turns that move them. */
export type V3 = readonly [x: number, y: number, z: number];
/** A turn, as a quaternion: turns can be added one after another and never get stuck at a pole. */
export type Giro = readonly [x: number, y: number, z: number, w: number];

export const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const por = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const largo = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norma = (a: V3): V3 => por(a, 1 / (largo(a) || 1));
export const angulo = (a: V3, b: V3): number => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));

/** From one direction to another over the shortest way, with `t` from 0 to 1. */
export function entre(a: V3, b: V3, t: number): V3 {
  const w = angulo(a, b);
  if (w < 1e-5) return a;
  const s = Math.sin(w);
  return suma(por(a, Math.sin((1 - t) * w) / s), por(b, Math.sin(t * w) / s));
}
/** What is left of `v` on the ground under `n`: where a thing that stands there looks to. */
export const tangente = (n: V3, v: V3): V3 => norma(suma(v, por(n, -dot(n, v))));
/** On the ground under `n`, looking from `n` to `m`. */
export const haciaDesde = (n: V3, m: V3): V3 => tangente(n, resta(m, n));
/** Two directions on the ground under `n`, one at a right angle of the other. */
export function ejesEn(n: V3): readonly [V3, V3] {
  const e = tangente(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  return [e, cruz(n, e)];
}
/** From `n`, `q` of radius away towards `a`, an angle over the axes `e` and `g`. */
export const alrededor = (n: V3, e: V3, g: V3, a: number, q: number): V3 =>
  norma(suma(n, suma(por(e, Math.cos(a) * q), por(g, Math.sin(a) * q))));

export function girarQ(a: Giro, b: Giro): Giro {
  const [x, y, z, w] = a,
    [X, Y, Z, W] = b;
  const r = [
    w * X + x * W + y * Z - z * Y,
    w * Y - x * Z + y * W + z * X,
    w * Z + x * Y - y * X + z * W,
    w * W - x * X - y * Y - z * Z,
  ];
  // The errors of thousands of small turns would swell the planet.
  const l = Math.hypot(...r);
  return [r[0] / l, r[1] / l, r[2] / l, r[3] / l];
}
/** How much there is from one turn to another, in radians. */
export const girado = (a: Giro, b: Giro): number =>
  2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
export function ejeAngulo(e: V3, a: number): Giro {
  const s = Math.sin(a / 2);
  return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)];
}
/** The turn that `w` says: its direction is the axis, and its length how much. */
export function deVector(w: V3): Giro {
  const l = largo(w);
  return l < 1e-9 ? [0, 0, 0, 1] : ejeAngulo(por(w, 1 / l), l);
}
export function mezclarQ(a: Giro, b: Giro, t: number): Giro {
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    lado = c < 0 ? -1 : 1,
    w = Math.acos(Math.min(1, Math.abs(c)));
  const p = w < 1e-4 ? 1 - t : Math.sin((1 - t) * w) / Math.sin(w),
    q = lado * (w < 1e-4 ? t : Math.sin(t * w) / Math.sin(w));
  const de = (k: number): number => a[k] * p + b[k] * q;
  return [de(0), de(1), de(2), de(3)];
}
