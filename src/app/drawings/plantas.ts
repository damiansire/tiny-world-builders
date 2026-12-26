/* Plants of the water, small enough to be used by any world. */
import { TAU, type Lienzo } from './pincel';

const VERDE = '#3f8f6d';
const CANAS = [
  [-7, 34],
  [1, 46],
  [9, 30],
] as const;

export function dibujarJunco(ctx: Lienzo): void {
  ctx.lineCap = 'round';
  for (const [x, h] of CANAS) {
    ctx.strokeStyle = VERDE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.quadraticCurveTo(x, -h / 2, x * 1.5, -h);
    ctx.stroke();
    ctx.strokeStyle = '#7a4a2e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x * 1.42, -h * 0.72);
    ctx.lineTo(x * 1.5, -h * 0.96);
    ctx.stroke();
  }
}

export function dibujarNenufar(ctx: Lienzo, conFlor: boolean): void {
  ctx.fillStyle = '#4fa27a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 4, 0, 0.3, TAU - 0.1);
  ctx.lineTo(0, 0);
  ctx.fill();
  if (!conFlor) return;
  ctx.fillStyle = '#ff9fcf';
  for (const x of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.ellipse(x, -5, 2.6, 5, x * 0.09, 0, TAU);
    ctx.fill();
  }
}
