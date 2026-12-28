/*
 * The ground is a square grid of heights, seen from high above and a little from the front. A place that is
 * high is seen further up: that is all the depth there is. `skills/painted-garden/meadow.js` is this and
 * `contornos.ts`, written again to work alone.
 */
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { mez } from './numeros';
import type { Campo } from './tipos';

/** What is long on the ground keeps CP of its depth, and what stands up keeps CZ of its height. */
export const CP = 0.8,
  CZ = 0.64;
/** The radius of the planet, and the height under which there is water. */
export const R = 1150,
  NIVEL = -12;
/** N × N samples, one each G units, from (O, O). */
export const G = 12,
  N = 201,
  O = -1200;
/** The highest and the lowest that the ground gets. */
export const TECHO = 150,
  FONDO = -44;

/** How far two places are, walking on the ground. */
export function lejos(x1: number, y1: number, x2: number, y2: number): number {
  const a = x2 - x1,
    b = (y2 - y1) / CP;
  return Math.sqrt(a * a + b * b);
}

/** The value of a grid at a place between its samples. */
export function en(campo: Campo, x: number, y: number): number {
  const u = limitar((x - O) / G, 0, N - 1.001),
    v = limitar((y - O) / G, 0, N - 1.001),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    k = j * N + i;
  return (
    (campo[k] * (1 - a) + campo[k + 1] * a) * (1 - b) +
    (campo[k + N] * (1 - a) + campo[k + N + 1] * a) * b
  );
}

/** How far up the screen a place is seen: on the water, the one of its surface. */
export const seVeEn = (terreno: Campo, x: number, y: number): number =>
  y - Math.max(NIVEL, en(terreno, x, y)) * CZ;

const PASO = 4;
/** The place that is seen at a point: the closest one to us, when a hill hides another. */
export function sueloBajo(terreno: Campo, x: number, sy: number): number {
  const falta = (y: number): number => seVeEn(terreno, x, y) - sy;
  for (let y = sy + TECHO * CZ + PASO; y > sy + NIVEL * CZ - PASO; y -= PASO) {
    const f = falta(y);
    if (f > 0) continue;
    const g = falta(y + PASO);
    return y + (f === g ? 0 : (PASO * -f) / (g - f));
  }
  return sy + NIVEL * CZ;
}

/** Calls `fn` with each sample that is closer than `r`, and how far it is. */
export function porCerca(
  x: number,
  y: number,
  r: number,
  fn: (k: number, d: number) => void,
): void {
  const i0 = Math.max(0, Math.ceil((x - r - O) / G)),
    i1 = Math.min(N - 1, Math.floor((x + r - O) / G)),
    j0 = Math.max(0, Math.ceil((y - r * CP - O) / G)),
    j1 = Math.min(N - 1, Math.floor((y + r * CP - O) / G));
  // As in `lejos`, but the root is only taken of what is inside: it is asked thousands of times.
  for (let j = j0; j <= j1; j++) {
    const b = (O + j * G - y) / CP;
    for (let i = i0; i <= i1; i++) {
      const a = O + i * G - x,
        d2 = a * a + b * b;
      if (d2 < r * r) fn(j * N + i, Math.sqrt(d2));
    }
  }
}

/** Everything closer than `r` takes the height of the middle, and `borde` units further it is as it was. */
export function aplanar(z: Campo, x: number, y: number, r: number, borde: number): void {
  const h = en(z, x, y);
  porCerca(x, y, r + borde, (k, d) => {
    z[k] = mez(z[k], h, escalon(r + borde, r, d));
  });
}

/** One number for each sample, from its place. */
export function campoDe(valor: (x: number, y: number, k: number) => number): Campo {
  const campo = new Float32Array(N * N);
  for (let k = 0; k < campo.length; k++)
    campo[k] = valor(O + (k % N) * G, O + Math.floor(k / N) * G, k);
  return campo;
}
