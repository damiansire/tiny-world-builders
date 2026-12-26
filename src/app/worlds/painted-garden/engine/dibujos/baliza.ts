/* The beacon: a round tower with a red lamp. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import { mez } from '../numeros';
import { CP, CZ } from '../suelo';
import type { Lienzo } from '../tipos';
import { SX, SY, caja, cilindro, enSombra, figura, girar, ovalo } from './solido';

const radio = (z: number): number => mez(39, 25, (z - 18) / 122);
const y = (z: number): number => -z * CZ;

function tambor(ctx: Lienzo, r: number, z0: number, z1: number, color: string): void {
  cilindro(ctx, r, z0, z1);
  figura(ctx, enSombra(color, 0.5));
  ovalo(ctx, 0, y(z1), r);
  figura(ctx, enSombra(color, 0.88));
}

export function dibujarBaliza(ctx: Lienzo): void {
  tambor(ctx, 66, 0, 9, '#c3ad82');
  tambor(ctx, 50, 9, 18, '#dccaa2');
  const tramo = (desde: number, hasta: number): void =>
    cilindro(ctx, radio(desde), desde, hasta, radio(hasta));
  tramo(18, 140);
  figura(ctx, '#cbbcf2', 2.8);
  tramo(52, 92);
  figura(ctx, '#fff8e6', 2.8);
  ctx.save();
  tramo(18, 140);
  ctx.clip();
  ctx.fillStyle = 'rgba(84,54,120,.28)';
  poligono(ctx, [
    [10, 60],
    [8, y(150)],
    [60, y(150)],
    [60, 60],
  ]);
  ctx.fill();
  ctx.fillStyle = 'rgba(84,54,120,.18)';
  ctx.fillRect(24, y(150), 40, 200);
  ctx.fillStyle = 'rgba(255,255,255,.42)';
  poligono(ctx, [
    [-30, 60],
    [-19, y(150)],
    [-12, y(150)],
    [-19, 60],
  ]);
  ctx.fill();
  ctx.restore();
  puerta(ctx);
  ctx.beginPath();
  ctx.arc(0, y(112) + radio(112) * CP - 3, 6, 0, TAU);
  figura(ctx, '#ffd96a', 2.2);
  tambor(ctx, 37, 138, 148, '#a06a48');
  lampara(ctx, 148, 182);
  reloj(ctx);
}

function puerta(ctx: Lienzo): void {
  ctx.save();
  ctx.translate(-2, y(18) + 38 * CP);
  ctx.scale(1, CZ + 0.1);
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-11, -20);
  ctx.arc(0, -20, 11, Math.PI, 0);
  ctx.lineTo(11, 0);
  ctx.closePath();
  figura(ctx, '#6a5a8f');
  bola(ctx, 5, -10, 1.8, '#ffe08a');
  ctx.restore();
}
function lampara(ctx: Lienzo, z0: number, z1: number): void {
  const r = 23;
  ctx.beginPath();
  ctx.ellipse(0, y(z0), r, r * CP, 0, 0, Math.PI);
  ctx.lineTo(-r, y(z1));
  ctx.ellipse(0, y(z1), r, 25, 0, Math.PI, 0);
  ctx.closePath();
  figura(ctx, '#ff5a4a', 2.8);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(140,20,60,.34)';
  ovalo(ctx, 20, y(z0) - 4, 17, 48, 0.12);
  ctx.fill();
  ctx.fillStyle = '#ff8a72';
  ovalo(ctx, -8, y(z1) - 6, 11, 14, -0.3);
  ctx.fill();
  bola(ctx, -9, y(z1) - 11, 4.6, '#ffe3da');
  ctx.restore();
}
/** A small dial on a post beside it. */
function reloj(ctx: Lienzo): void {
  caja(ctx, girar(), [58, 66], [20, 28], [0, 44], '#85553a', 2.2);
  const x = 62,
    q = 24 * CP - 54 * CZ;
  ctx.beginPath();
  ctx.roundRect(x - 15, q - 15, 30, 32, 6);
  figura(ctx, '#ffd98a');
  bola(ctx, x, q + 4, 6, TINTA);
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, q + 4);
  ctx.lineTo(x + 6, q - 8);
  ctx.stroke();
}

export function sombraDeBaliza(ctx: Lienzo): void {
  const x = 182 * SX,
    abajo = 182 * SY;
  ovalo(ctx, 5, 4, 67);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.lineTo(x - 18, abajo + 14);
  ctx.arc(x, abajo, 22, 2.4, 5.4);
  ctx.lineTo(24, -26);
  ctx.fill();
}
