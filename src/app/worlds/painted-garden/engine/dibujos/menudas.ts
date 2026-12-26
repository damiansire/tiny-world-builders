/* Small things: a lamp, the fountain of a square, the wooden floor of a house on the water, and little flags. */
import { TAU, TINTA, poligono } from '../../../../drawings/pincel';
import { azar } from '../numeros';
import { CP, CZ } from '../suelo';
import type { Caja, Lienzo, Punto } from '../tipos';
import { caja, cara, cilindro, enSombra, figura, girar, ovalo, vara } from './solido';

export const CAJA_DE_FAROL: Caja = [-20, -72, 20, 14];
export function dibujarFarol(ctx: Lienzo): void {
  ovalo(ctx, 0, 0, 7);
  figura(ctx, '#8b7a92', 2.2);
  vara(
    ctx,
    [
      [0, -1],
      [0, -36],
    ],
    3.6,
    '#6a5a8f',
  );
  poligono(ctx, [
    [-7, -36],
    [-9, -50],
    [9, -50],
    [7, -36],
  ]);
  figura(ctx, '#ffe08a', 2.2);
  ctx.fillStyle = '#fff7d8';
  ctx.fillRect(-5, -48, 5, 10);
  ctx.beginPath();
  ctx.moveTo(-12, -49);
  ctx.lineTo(0, -61);
  ctx.lineTo(12, -49);
  ctx.quadraticCurveTo(0, -43, -12, -49);
  figura(ctx, '#8a78c9', 2.2);
}

export const CAJA_DE_FUENTE: Caja = [-46, -62, 46, 40];
/** The jewel on top of the fountain, in four faces. */
const JOYA: readonly (readonly [string, readonly Punto[]])[] = [
  ['#f637a8', [[-9, -9], [0, -24], [0, -3]]], // prettier-ignore
  ['#d4026a', [[9, -9], [0, -24], [0, -3]]], // prettier-ignore
  ['#e90464', [[-9, -9], [0, -3], [0, 2]]], // prettier-ignore
  ['#a80a5a', [[9, -9], [0, -3], [0, 2]]], // prettier-ignore
];
export function dibujarFuente(ctx: Lienzo): void {
  const piedra = '#d8cbe0';
  const cuenco = (r: number, z0: number, z1: number, tapa: string): void => {
    cilindro(ctx, r, z0, z1);
    figura(ctx, enSombra(piedra, 0.52));
    ovalo(ctx, 0, -z1 * CZ, r);
    figura(ctx, enSombra(tapa, 0.9));
  };
  cuenco(38, 0, 16, '#efe6f2');
  ovalo(ctx, 0, -16 * CZ, 31);
  figura(ctx, '#58bcc6', 2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(36,84,120,.35)';
  ctx.beginPath();
  ctx.rect(-40, -60, 80, 90);
  ctx.ellipse(2, -16 * CZ + 5, 31, 25, 0, 0, TAU, true);
  ctx.fill('evenodd');
  ctx.restore();
  cuenco(8, 14, 34, piedra);
  cuenco(17, 34, 38, '#8fdcd8');
  ctx.save();
  ctx.translate(0, -38 * CZ);
  for (const [color, puntos] of JOYA) cara(ctx, puntos, color, 0);
  poligono(ctx, [
    [-9, -9],
    [0, -24],
    [9, -9],
    [0, 2],
  ]);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.restore();
}
/** The drops of the fountain, that go up and fall around. */
export function dibujarChorros(ctx: Lienzo, t: number): void {
  ctx.fillStyle = '#e9f8ea';
  ctx.beginPath();
  for (let k = 0; k < 14; k++) {
    const u = (t * 1.25 + azar(k, 7)) % 1,
      a = (k / 14) * TAU,
      r = 5 + u * 21,
      x = Math.cos(a) * r,
      y = -30 + Math.sin(a) * r * CP - Math.sin(u * Math.PI) * 13 + u * 21;
    ctx.moveTo(x + 1.7, y);
    ctx.ellipse(x, y, 1.7, 2.5, 0, 0, TAU);
  }
  ctx.fill();
}

/** A wooden floor over the water, for a house of that width. */
export function dibujarTarima(ctx: Lienzo, ancho: number, alto: number): void {
  const P = girar(),
    a = ancho / 2 + 26,
    b = ancho * 0.37 + 30;
  for (const x of [-a + 8, 0, a - 8]) vara(ctx, [P(x, b), P(x, b, -alto - 12)], 7, '#7a5038');
  caja(ctx, P, [-a, a], [-b, b], [-7, 0], '#a5683f', 2.6, '#cf9560');
  ctx.strokeStyle = 'rgba(43,27,51,.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = -a + 13; x < a; x += 13) {
    ctx.moveTo(...P(x, -b));
    ctx.lineTo(...P(x, b));
  }
  ctx.stroke();
}
