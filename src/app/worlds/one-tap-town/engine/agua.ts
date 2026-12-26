/* The water that moves: ripples, waterfalls and the one that falls out of the planet. */
import { azar } from '../../../drawings/azar';
import { TAU, bola, figura } from '../../../drawings/pincel';
import { altura, ver } from './mapa';
import type { Caja } from './suelo';
import { punto, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { entre } from './trazos';

const CLARA = '#7fd6d8',
  HONDA = '#4db3c2',
  ESPUMA = '#e9fbf8',
  H = altura(0);
/** How far down it goes before it is lost. */
const LARGO_DE_CAIDA = 250;

export function dibujarOndas(ctx: Lienzo, c: Celda, t: number): void {
  ctx.strokeStyle = '#d9f5f0';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const j of [0, 1]) {
    const u = (t * 0.16 + azar(c.id * 3 + j)) % 1,
      p = punto(c, 0.25 + azar(c.id + j * 7) * 0.5, 0.25 + azar(c.id * 5 + j) * 0.5),
      [x, y] = ver(...p, H),
      w = 9 + azar(c.id + j) * 8,
      corre = x + u * 14;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.moveTo(corre - w, y);
    ctx.quadraticCurveTo(corre, y + 5, corre + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Foam where the water falls, from `a` to `b`. */
function espuma(ctx: Lienzo, a: Punto, b: Punto, t: number, r: number): void {
  for (let j = 0; j < 7; j++) {
    const [x, y] = entre(a, b, j / 6),
      late = 0.75 + 0.25 * Math.sin(t * 5 + j * 2.1);
    bola(ctx, x, y + 2, r * late * (0.8 + 0.5 * azar(j * 5)), j % 2 ? '#ffffff' : '#dff7f3');
  }
}

/** The water that comes down from a mountain to this piece, by its side `k`. */
export function dibujarCascada(ctx: Lienzo, c: Celda, k: number, nivel: number, t: number): void {
  const h1 = altura(nivel),
    en = (f: number, h: number) => ver(...entre(c.q[k], c.q[(k + 1) % 4], f), h),
    [a, b] = [0.2, 0.8],
    [A, B, C, D] = [en(a, h1), en(b, h1), en(b + 0.03, H), en(a - 0.03, H)],
    [mx, my] = entre(A, B, 0.5),
    // It is born a little behind the edge, in a spring.
    gy = my - 24;
  ctx.beginPath();
  ctx.moveTo(...D);
  ctx.lineTo(A[0], A[1] + 3);
  ctx.bezierCurveTo(A[0], A[1] - 14, mx - 24, gy, mx, gy);
  ctx.bezierCurveTo(mx + 24, gy, B[0], B[1] - 14, B[0], B[1] + 3);
  ctx.lineTo(...C);
  ctx.closePath();
  figura(ctx, CLARA, 2.4);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = HONDA;
  ctx.beginPath();
  ctx.ellipse(mx, gy + 13, 17, 7, 0, 0, TAU);
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(A[0], A[1] + 3);
  ctx.quadraticCurveTo(mx, my - 4, B[0], B[1] + 3);
  ctx.stroke();
  for (let j = 0; j < 9; j++) {
    const f = a + ((b - a) * (j + 0.5)) / 9,
      baja = (t * (0.9 + azar(j) * 0.5) + azar(j * 3)) % 1,
      h = h1 + 20 - (h1 - H + 50) * baja;
    ctx.strokeStyle = j % 3 ? ESPUMA : HONDA;
    ctx.lineWidth = j % 3 ? 4 : 5;
    ctx.beginPath();
    ctx.moveTo(...en(f, h));
    ctx.lineTo(...en(f, h - 22));
    ctx.stroke();
  }
  ctx.restore();
  espuma(ctx, D, C, t, 7);
}

/** Where it is seen: its lowest wave is a bit more than its length under the edge. */
export function cajaDeCaida(c: Celda, k: number): Caja {
  const [a, b] = [ver(...c.q[k], H), ver(...c.q[(k + 1) % 4], H)],
    [x, y] = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
  return { x, y, w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) + LARGO_DE_CAIDA + 40 };
}
/** The water that reaches the edge of the planet falls to the stars. */
export function dibujarCaida(ctx: Lienzo, c: Celda, k: number, t: number): void {
  const largo = LARGO_DE_CAIDA,
    [izq, der] = [ver(...c.q[(k + 1) % 4], H), ver(...c.q[k], H)];
  const borde = (f: number): Punto => {
    const [x, y] = entre(izq, der, f);
    return [x, y + Math.sin(f * Math.PI) * 7];
  };
  ctx.beginPath();
  for (let j = 0; j <= 8; j++) ctx.lineTo(...borde(0.12 + 0.095 * j));
  let antes: Punto | null = null;
  for (let j = 0; j <= 10; j++) {
    const [x, y0] = borde(0.84 - 0.068 * j),
      y = y0 + largo * (0.72 + 0.28 * azar(j * 3.3)) + Math.sin(t * 6 + j * 2) * 7;
    if (antes) ctx.quadraticCurveTo((antes[0] + x) / 2, Math.max(antes[1], y) + 22, x, y);
    else ctx.lineTo(x, y);
    antes = [x, y];
  }
  ctx.closePath();
  figura(ctx, CLARA, 2.6);
  ctx.save();
  ctx.clip();
  ctx.lineCap = 'round';
  for (let j = 0; j < 17; j++) {
    const [x, y0] = borde(0.13 + (0.74 * (j + 0.5)) / 17),
      baja = (t * (0.55 + azar(j) * 0.35) + azar(j * 7)) % 1,
      y = y0 - 60 + (largo + 90) * baja;
    ctx.strokeStyle = [ESPUMA, HONDA, '#b5ecea'][j % 3];
    ctx.lineWidth = 5 + (j % 3) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 48);
    ctx.stroke();
  }
  ctx.restore();
  for (let j = 0; j < 9; j++) {
    const u = (t * 0.5 + azar(j * 11)) % 1,
      [x, y] = borde(0.18 + azar(j * 5) * 0.64);
    ctx.globalAlpha = 1 - u;
    bola(ctx, x + Math.sin(j * 9) * 16 * u, y + largo * 0.95 + u * 120, 6 - 3 * u, '#c9f1ee');
  }
  ctx.globalAlpha = 1;
  espuma(ctx, borde(0.12), borde(0.88), t, 5);
}

export function dibujarAgua(ctx: Lienzo, c: Celda, d: Dibujo, t: number, quieto: boolean): void {
  for (const [k, nivel] of d.cascada) dibujarCascada(ctx, c, k, nivel, t);
  if (!quieto && !d.puente && !d.palafito) dibujarOndas(ctx, c, t);
}
