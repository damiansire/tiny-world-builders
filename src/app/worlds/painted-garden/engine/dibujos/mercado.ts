/* The market: a counter in the shade of a striped awning, with its screen on top. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import { mez } from '../numeros';
import type { Lienzo } from '../tipos';
import { letra } from './letras';
import { caja, enPared, enSombra, envolver, figura, girar } from './solido';

const P = girar(-8),
  /** Half of its width. */
  A = 104,
  POSTE = '#85553a';

export function dibujarMercado(ctx: Lienzo): void {
  const postes = [-A + 8, A - 8];
  for (const x of postes) caja(ctx, P, [x - 5, x + 5], [-58, -48], [0, 150], POSTE, 2.2);
  ctx.fillStyle = '#5d4660';
  poligono(ctx, [P(-A, -54), P(A, -54), P(A, 26), P(-A, 26)]);
  ctx.fill();
  ctx.fillStyle = '#6f5267';
  poligono(ctx, [P(-A + 8, -54), P(A - 8, -54), P(A - 8, -54, 120), P(-A + 8, -54, 120)]);
  ctx.fill();
  mostrador(ctx);
  for (const x of postes) caja(ctx, P, [x - 5, x + 5], [20, 30], [0, 122], POSTE, 2.2);
  toldo(ctx);
  for (const x of [-34, 34]) caja(ctx, P, [x - 4, x + 4], [-66, -60], [172, 196], POSTE, 2);
  pantalla(ctx);
  flechas(ctx);
}

/** The counter and what is on it: a box with a lid, a parcel and four balls. */
function mostrador(ctx: Lienzo): void {
  caja(ctx, P, [-A, A], [28, 70], [0, 54], '#c98d4f', 2.6, '#e3b679');
  for (const z of [18, 36]) {
    ctx.strokeStyle = 'rgba(43,27,51,.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(...P(-A + 3, 70, z));
    ctx.lineTo(...P(A - 3, 70, z));
    ctx.stroke();
  }
  caja(ctx, P, [-64, -34], [36, 58], [54, 86], '#f2604f', 2.4);
  enPared(ctx, P, [-49, 58, 54], [1, 0], (c) => {
    c.strokeStyle = TINTA;
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-8, -8);
    c.lineTo(8, -24);
    c.moveTo(8, -8);
    c.lineTo(-8, -24);
    c.stroke();
  });
  caja(ctx, P, [-43, -37], [42, 50], [86, 96], '#ffd46a', 2);
  caja(ctx, P, [12, 50], [34, 62], [54, 84], '#e3a765', 2.4, '#f2c58a');
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(...P(31, 34, 84));
  ctx.lineTo(...P(31, 62, 84));
  ctx.lineTo(...P(31, 62, 54));
  ctx.stroke();
  for (const [x, color] of [
    [-14, '#ff8f7a'],
    [-2, '#ffd46a'],
    [70, '#8fd0c0'],
    [82, '#c9b6ea'],
  ] as const) {
    ctx.beginPath();
    ctx.arc(...P(x, 52, 62), 7, 0, TAU);
    figura(ctx, color, 2);
  }
}

const TIRAS = 9;
/** It leans towards us, and each strip ends in a curve. */
function toldo(ctx: Lienzo): void {
  const a = A + 14,
    ancho = (2 * a) / TIRAS;
  for (let k = 0; k < TIRAS; k++) {
    const x0 = -a + k * ancho,
      x1 = x0 + ancho,
      arriba0 = P(x0 * 0.9, -66, 176),
      arriba1 = P(x1 * 0.9, -66, 176),
      abajo0 = P(x0, 34, 128),
      abajo1 = P(x1, 34, 128);
    ctx.beginPath();
    ctx.moveTo(...arriba0);
    ctx.lineTo(...arriba1);
    ctx.lineTo(...abajo1);
    ctx.quadraticCurveTo((abajo0[0] + abajo1[0]) / 2, (abajo0[1] + abajo1[1]) / 2 + 21, ...abajo0);
    ctx.closePath();
    figura(ctx, enSombra(k % 2 ? '#fdf8ec' : '#4fb39b', k < 4 ? 0.88 : 0.8), 2.6);
    ctx.save();
    ctx.clip();
    // The shade where it falls, and the light along the ridge.
    const s0 = P(x0, 30, 130),
      s1 = P(x1, 30, 130);
    ctx.fillStyle = 'rgba(84,54,95,.2)';
    ctx.fillRect(Math.min(s0[0], s1[0]) - 2, Math.min(s0[1], s1[1]), ancho + 6, 26);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    poligono(ctx, [
      arriba0,
      arriba1,
      P(mez(x1 * 0.9, x1, 0.22), -44, 165),
      P(mez(x0 * 0.9, x0, 0.22), -44, 165),
    ]);
    ctx.fill();
    ctx.restore();
  }
}

function pantalla(ctx: Lienzo): void {
  const [x, y] = P(0, -64, 222);
  ctx.beginPath();
  ctx.roundRect(x - 62, y - 20, 124, 46, 12);
  figura(ctx, '#1d1428', 2.8);
  ctx.beginPath();
  ctx.roundRect(x - 62, y - 23, 124, 44, 12);
  figura(ctx, '#2f2440', 2.8);
  bola(ctx, x - 36, y - 1, 13, '#f2ab41');
  bola(ctx, x - 36, y - 1, 8.5, '#ffe08a');
  letra(ctx, '4', x, y, 32, '#fff6e6');
  bola(ctx, x + 36, y - 1, 11, '#6fd8b0');
  bola(ctx, x + 33, y - 5, 3.6, '#c9f5e2');
}

/** A post with two arrows, one to each side. */
function flechas(ctx: Lienzo): void {
  const x = A + 34;
  caja(ctx, P, [x - 4, x + 4], [44, 52], [0, 108], POSTE, 2.2);
  for (const [z, color, que, s] of [
    [92, '#ffd98a', 'A', -1],
    [62, '#cbbcf2', 'B', 1],
  ] as const) {
    ctx.save();
    ctx.translate(...P(x, 52, z));
    poligono(ctx, [
      [-s * 24, -11],
      [s * 16, -11],
      [s * 30, 0],
      [s * 16, 11],
      [-s * 24, 11],
    ]);
    figura(ctx, color);
    letra(ctx, que, -s * 2, 1, 16);
    ctx.restore();
  }
}

export function sombraDeMercado(ctx: Lienzo): void {
  const LADOS = [-1, 1];
  poligono(
    ctx,
    envolver(LADOS.flatMap((x) => [P.sombra(x * 110, -66, 176), P.sombra(x * 116, 34, 128)])),
  );
  ctx.fill();
  poligono(
    ctx,
    envolver(
      LADOS.flatMap((x) => [
        P.sombra(x * 106, 72),
        P.sombra(x * 104, 70, 54),
        P.sombra(x * 100, -56),
        P.sombra(x * 104, 20, 60),
      ]),
    ),
  );
  ctx.fill();
}
