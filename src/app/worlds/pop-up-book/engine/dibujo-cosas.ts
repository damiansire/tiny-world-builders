/* What is not a plant nor a house: the peak, the lamp, the fountain, the boat, the waves and the smoke. */
import { TAU, TINTA, bola, figura, poligono } from '../../../drawings/pincel';
import { lenguetas } from './dibujo-plantas';
import type { Lienzo } from './tipos';

type P = readonly [number, number];

/** A face of card, with its ink. */
export function cara(ctx: Lienzo, color: string, ancho: number, ...puntos: readonly P[]): void {
  poligono(ctx, puntos);
  figura(ctx, color, ancho);
}
/** The same without ink. */
export function relleno(ctx: Lienzo, color: string, ...puntos: readonly P[]): void {
  poligono(ctx, puntos);
  ctx.fillStyle = color;
  ctx.fill();
}
export function estrella(
  ctx: Lienzo,
  x: number,
  y: number,
  r: number,
  color: string,
  tinta = 0,
): void {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const g = (k / 10) * TAU - Math.PI / 2,
      d = k % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(g) * d, y + Math.sin(g) * d);
  }
  ctx.closePath();
  if (tinta) return figura(ctx, color, tinta);
  ctx.fillStyle = color;
  ctx.fill();
}

/** A folded peak w wide: one side in the light, the other one not, and the snow on top. */
export function cima(ctx: Lienzo, w: number): void {
  punta(ctx, w * 0.38, w * 0.3, w * 0.56, 0.59);
  punta(ctx, -w * 0.3, w * 0.27, w * 0.46, 0.56);
  punta(ctx, 0, w * 0.44, w * 0.98, 0.56);
}
function punta(ctx: Lienzo, x: number, m: number, h: number, nieve: number): void {
  // Everything is said in parts of its half width and of its height.
  const q = (u: number, v: number): P => [x + m * u, -h * v],
    pie: P = [x + m * 0.1, 6],
    izquierda = [q(-0.72, 0.26), q(-0.5, 0.4), q(-0.24, 0.78), q(0, 1)],
    derecha = [q(0, 1), q(0.2, 0.8), q(0.44, 0.5), q(0.7, 0.3)];
  cara(ctx, '#cfc3e6', 2.8, [x - m, 3], ...izquierda, pie);
  cara(ctx, '#9c8bc0', 2.8, ...derecha, [x + m, 3], pie);
  relleno(
    ctx,
    '#e0d7f0',
    q(-0.72, 0.26),
    q(-0.5, 0.4),
    q(-0.24, 0.72),
    q(-0.3, 0.3),
    q(-0.5, 0),
    q(-0.86, 0),
  );
  relleno(ctx, '#8574ab', q(0.44, 0.5), q(0.7, 0.3), [x + m * 0.96, 2], [x + m * 0.55, 2]);
  const n = (u: number, v: number): P => q(u, nieve * v);
  cara(
    ctx,
    '#ffffff',
    2.4,
    q(0, 1),
    q(-0.24, 0.78),
    n(-0.4, 0.93),
    n(-0.26, 1.06),
    n(-0.16, 0.84),
    n(0.045, 1.02),
  );
  cara(
    ctx,
    '#ddd5ee',
    2.4,
    q(0, 1),
    q(0.2, 0.8),
    n(0.4, 0.96),
    n(0.27, 1.1),
    n(0.16, 0.88),
    n(0.045, 1.02),
  );
}

export function farol(ctx: Lienzo): void {
  lenguetas(ctx, 0);
  ctx.beginPath();
  ctx.rect(-2.6, -56, 5.2, 58);
  figura(ctx, '#6a5480');
  ctx.beginPath();
  ctx.roundRect(-9, -76, 18, 22, 5);
  figura(ctx, '#ffd96a');
  ctx.fillStyle = '#fff3c2';
  ctx.fillRect(-5, -72, 4, 13);
  cara(ctx, '#6a5480', 2.4, [-12, -75], [0, -84], [12, -75]);
}
/** The light around a lamp, in a box of 128. */
export function halo(ctx: Lienzo): void {
  for (const [r, a] of [
    [63, 0.12],
    [44, 0.14],
    [27, 0.2],
  ] as const)
    bola(ctx, 64, 64, r, `rgba(255, 224, 138, ${a})`);
}

export function fuente(ctx: Lienzo): void {
  const elipse = (y: number, rx: number, ry: number, color: string, ancho?: number): void => {
    ctx.beginPath();
    ctx.ellipse(0, y, rx, ry, 0, 0, TAU);
    figura(ctx, color, ancho);
  };
  const chorro = (traza: () => void): void => {
    ctx.lineCap = 'round';
    for (const [w, color] of [
      [8, TINTA],
      [5, '#c9eff2'],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      traza();
      ctx.stroke();
    }
  };
  ctx.beginPath();
  ctx.ellipse(0, 4, 60, 18, 0, 0, Math.PI);
  ctx.lineTo(-60, -10);
  ctx.lineTo(60, -10);
  ctx.closePath();
  figura(ctx, '#b7a4d8');
  elipse(-10, 60, 18, '#e8dff5');
  elipse(-10, 51, 13, '#5bb9c4', 1.6);
  for (const x of [-1, 1])
    chorro(() => {
      ctx.moveTo(x * 24, -56);
      ctx.quadraticCurveTo(x * 42, -58, x * 40, -12);
    });
  ctx.beginPath();
  ctx.rect(-7, -56, 14, 48);
  figura(ctx, '#cbbbe8');
  ctx.beginPath();
  ctx.ellipse(0, -56, 31, 10, 0, 0, Math.PI);
  ctx.closePath();
  figura(ctx, '#b7a4d8');
  elipse(-57, 31, 8, '#8fd6dc');
  chorro(() => {
    ctx.moveTo(0, -60);
    ctx.lineTo(0, -88);
  });
  estrella(ctx, 0, -106, 19, '#f2ab41', 2.4);
  estrella(ctx, -1.5, -108, 9, '#ffd98a');
}

/** A boat folded out of one sheet. */
export function barco(ctx: Lienzo): void {
  relleno(ctx, 'rgba(20, 60, 90, .25)', [-30, 6], [36, 6], [28, 10], [-22, 10]);
  cara(ctx, '#fff8ea', 2.6, [-17, -16], [0, -50], [0, -10]);
  cara(ctx, '#d9cbbd', 2.6, [17, -16], [0, -50], [0, -10]);
  cara(ctx, '#fffaf0', 2.6, [-42, -20], [0, -12], [0, 7], [-25, 7]);
  cara(ctx, '#e6d9ca', 2.6, [42, -20], [0, -12], [0, 7], [25, 7]);
  relleno(ctx, '#e8455c', [-32, -7], [0, -2], [0, 2], [-28.5, -1]);
  relleno(ctx, '#c23049', [32, -7], [0, -2], [0, 2], [28.5, -1]);
}
/** A wave w wide to each side. */
export function ola(ctx: Lienzo, w: number): void {
  const n = Math.max(2, Math.round(w / 11));
  ctx.beginPath();
  ctx.moveTo(-w, 4);
  for (let k = 0; k < n; k++) {
    const x = -w + (k * 2 * w) / n;
    ctx.quadraticCurveTo(x + w / n, -11, x + (2 * w) / n, 0);
  }
  ctx.lineTo(w, 4);
  ctx.closePath();
  ctx.fillStyle = '#9fdfe2';
  ctx.fill();
}
/** A curl of smoke. */
export function voluta(ctx: Lienzo, r: number): void {
  bola(ctx, 0, 0, r, '#efe7f7');
  ctx.strokeStyle = '#a99cc4';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0.6; a < 10.5; a += 0.35)
    ctx.lineTo(Math.cos(a) * r * a * 0.082, Math.sin(a) * r * a * 0.082);
  ctx.stroke();
}
