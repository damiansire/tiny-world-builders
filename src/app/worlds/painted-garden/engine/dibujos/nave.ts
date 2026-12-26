/* A small ship that floats over the grass, seen from above: its nose, its window, its fins and its two eyes. */
import { TINTA, poligono } from '../../../../drawings/pincel';
import type { Caja, Lienzo } from '../tipos';
import { figura, ovalo } from './solido';

export const CASCOS = ['#c9b6ea', '#f2a58e', '#8fd0c0', '#f2c27a', '#a9c4f0'];
export const CAJA_DE_NAVE: Caja = [-28, -34, 28, 16];

export function dibujarNave(ctx: Lienzo, cual: number): void {
  for (const s of [-1, 1]) {
    poligono(ctx, [
      [s * 13, -4],
      [s * 25, 7],
      [s * 21, 12],
      [s * 9, 7],
    ]);
    figura(ctx, '#7f6aa8', 2.2);
  }
  ctx.beginPath();
  ctx.moveTo(0, -31);
  ctx.bezierCurveTo(15, -27, 21, -8, 15, 5);
  ctx.quadraticCurveTo(0, 15, -15, 5);
  ctx.bezierCurveTo(-21, -8, -15, -27, 0, -31);
  figura(ctx, CASCOS[cual % CASCOS.length], 2.4);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(84,54,120,.25)';
  ovalo(ctx, 14, -4, 9, 24, 0.1);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ovalo(ctx, -7, -21, 5, 8, 0.5);
  ctx.fill();
  ctx.restore();
}
/** Its window and its eyes look to one side: `mira` goes from -1 to 1. */
export function dibujarCara(ctx: Lienzo, mira: number, parpadea: boolean): void {
  ovalo(ctx, mira * 4, -6, 10, 9);
  figura(ctx, '#e8f7fb', 2.2);
  ctx.fillStyle = TINTA;
  for (const x of [-3.6, 3.6]) {
    ovalo(ctx, x + mira * 6, -5, 1.9, parpadea ? 0.45 : 3);
    ctx.fill();
  }
}
/** The fire under it when it flies. */
export function dibujarFuego(ctx: Lienzo, t: number): void {
  ctx.fillStyle = '#ffb45e';
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.quadraticCurveTo(0, 34 + Math.sin(t * 40) * 7, 8, 6);
  ctx.fill();
}
