/* What grows close to the ground. `t` moves it with the wind. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { VERDES } from './arboles';
import { copa } from './redondo';
import { enTinta, type Volumen } from './volumen';

const TALLO = '#3f8f6d';

export const arbusto = (v: Volumen): void =>
  copa(
    v,
    [
      [-13, 11, 3, 13],
      [3, 16, -2, 15],
      [15, 9, 5, 11],
      [2, 9, 14, 11],
    ],
    ...VERDES.arbusto,
  );

export function junco(v: Volumen, k: number, t: number): void {
  const { ctx, s } = v.f;
  const linea = (x: number, y0: number, y1: number, z: number, m: number, d = 1.4): void => {
    ctx.moveTo(v.X(x, y0, z), v.Y(x, y0, z));
    ctx.lineTo(v.X(x * d + m, y1, z * d), v.Y(x * d + m, y1, z * d));
  };
  // All the stems, and then what some of them have on top.
  for (const puntas of [false, true]) {
    ctx.beginPath();
    for (let i = 0; i < 5; i += puntas ? 2 : 1) {
      const a = i * 2.4 + k,
        x = Math.sin(a) * 9,
        z = Math.cos(a) * 9,
        h = 30 + azar(k + i) * 20,
        m = Math.sin(t * 1.4 + k + i) * 2;
      if (puntas) linea(x * 1.32 + m, h * 0.76, h * 1.02, z * 1.32, 0, 1.07);
      else linea(x, -2, h, z, m);
    }
    v.tinta((puntas ? 7 : 2.8) * s, v.deNoche(puntas ? '#7a4a2e' : TALLO));
  }
}

const HOJAS = [
  [0, 0, 13],
  [17, 9, 9],
  [-11, 14, 8],
] as const;
/** Its place is already the water, and it floats there. */
export function nenufar(v: Volumen, k: number, t: number): void {
  const { ctx, s } = v.f,
    y = Math.sin(t * 1.3 + k) * 0.8;
  for (const [x, z, r] of HOJAS) {
    const a = azar(k + x) * 6;
    v.enPared([x, y, z], [1, 0, 0], [0, 0, 1]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, a, a + 5.6);
    ctx.closePath();
    enTinta(ctx, v.deNoche('#4fa27a'), 1.8);
  }
  v.recto();
  flor(v, [[v.X(0, y + 5, 0), v.Y(0, y + 5, 0)]], 5.4 * s, '#ff9fcf');
}

export const FLORES = ['#ffffff', '#ffd46a', '#ff9fcf', '#c9b6ff'];
export const CENTROS = ['#ffb52e', '#e07a2f', '#ffb52e', '#ffb52e'];
/** Flowers of one color that look at us. */
function flor(
  v: Volumen,
  donde: readonly (readonly [x: number, y: number])[],
  r: number,
  color: string,
): void {
  const { ctx } = v.f;
  ctx.beginPath();
  for (const [x, y] of donde)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        px = x + Math.cos(a) * r * 0.72,
        py = y + Math.sin(a) * r * 0.72;
      ctx.moveTo(px + r * 0.6, py);
      ctx.arc(px, py, r * 0.6, 0, TAU);
    }
  v.rellenar(v.deNoche(color));
  ctx.beginPath();
  for (const [x, y] of donde) {
    ctx.moveTo(x + r * 0.5, y);
    ctx.arc(x, y, r * 0.5, 0, TAU);
  }
  v.rellenar(v.deNoche(CENTROS[Math.max(0, FLORES.indexOf(color))]));
}
/** A handful of tall flowers. */
export function flores(v: Volumen, k: number, t: number): void {
  const { ctx, s } = v.f;
  const cabezas = Array.from({ length: 6 }, (_, i) => {
    const a = i * 2.4 + k,
      d = 5 + i * 2.6,
      h = 13 + azar(k + i) * 14,
      x = Math.sin(a) * d,
      z = Math.cos(a) * d,
      m = Math.sin(t * 1.5 + k + i) * 1.4;
    return [v.X(x, 0, z), v.Y(x, 0, z), v.X(x + m, h, z), v.Y(x + m, h, z)] as const;
  });
  ctx.beginPath();
  for (const [x0, y0, x, y] of cabezas) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x, y);
  }
  v.tinta(2.6 * s, v.deNoche(TALLO));
  for (const otra of [0, 1])
    flor(
      v,
      cabezas.flatMap(([, , x, y], i) => ((i % 3 ? 0 : 1) === otra ? [[x, y] as const] : [])),
      6.4 * s,
      FLORES[Math.floor(k + otra) % 4],
    );
}
