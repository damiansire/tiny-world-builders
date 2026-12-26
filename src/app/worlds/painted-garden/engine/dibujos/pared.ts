/* What the walls of every house have: its door, its windows, and the pieces that they are cut in. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import type { Estilo, Lienzo } from '../tipos';
import { figura } from './solido';

export interface Pieza {
  /** Its middle: it turns around it on its way. */
  readonly x: number;
  readonly y: number;
  dibujar(ctx: Lienzo): void;
  /** The smoke comes out of it. */
  readonly humo?: boolean;
  /** It does not fly in: it appears in its place. */
  readonly quieta?: boolean;
}
export const MADERA = '#a8704a';

/** Both are drawn on a wall: (0, 0) is the middle of the floor, and up is less. */
export function puerta(ctx: Lienzo, estilo: Estilo): void {
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-12, -29);
  ctx.arc(0, -29, 12, Math.PI, 0);
  ctx.lineTo(12, 0);
  ctx.closePath();
  figura(ctx, estilo === 'taller' ? '#e0803c' : '#55b7a3');
  ctx.strokeStyle = 'rgba(43,27,51,.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const x of [-4, 4]) {
    ctx.moveTo(x, -2);
    ctx.lineTo(x, -36);
  }
  ctx.stroke();
  bola(ctx, 0, -28, 4.6, '#ffe08a');
  bola(ctx, 7.5, -14, 1.9, '#ffe08a');
}
const FLORES = [
  [-9, '#ff9fcf'],
  [-3, '#ffd46a'],
  [3, '#ff9fcf'],
  [9, '#ffffff'],
] as const;
export function ventana(ctx: Lienzo, estilo: Estilo): void {
  ctx.beginPath();
  if (estilo === 'hongo') ctx.arc(0, -29, 10.5, 0, TAU);
  else ctx.roundRect(-10, -43, 20, 25, estilo === 'gema' ? 10 : 2);
  figura(ctx, '#ffd96a');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#fff0b8';
  poligono(ctx, [
    [-12, -44],
    [4, -44],
    [-12, -24],
  ]);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-10, -29);
  ctx.lineTo(10, -29);
  ctx.moveTo(0, -41);
  ctx.lineTo(0, -18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  if (estilo === 'hongo') return;
  ctx.beginPath();
  ctx.rect(-13, -17, 26, 7);
  figura(ctx, MADERA, 2);
  for (const [x, color] of FLORES) {
    bola(ctx, x, -19, 3.6, '#4f9f78');
    bola(ctx, x, -20.5, 2.6, color);
  }
}
