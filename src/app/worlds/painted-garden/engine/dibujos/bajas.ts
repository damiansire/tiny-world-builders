/* What does not get higher than the grass: reeds, water lilies, flower beds and stones. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import { azar } from '../numeros';
import { CP } from '../suelo';
import type { Lienzo, Punto } from '../tipos';
import { cara, figura, ovalo } from './solido';

export function dibujarJunco(ctx: Lienzo, cual: number): void {
  ctx.lineCap = 'round';
  for (let k = 0; k < 9; k++) {
    const x = (k - 4) * 3.4,
      alto = 24 + azar(k, cual, 81) * 22,
      cae = x * 0.7 + (azar(k, cual, 82) - 0.5) * 8;
    ctx.strokeStyle = k % 3 ? '#3f8f6d' : '#6bb07c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(x * 0.6, 4 + (k % 2) * 3);
    ctx.quadraticCurveTo(x * 0.7, -alto * 0.5, x + cae, -alto);
    ctx.stroke();
    if (k % 2 === 0) continue;
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(x + cae * 0.86, -alto * 0.76);
    ctx.lineTo(x + cae, -alto);
    ctx.stroke();
    ctx.strokeStyle = '#8a5233';
    ctx.lineWidth = 4.6;
    ctx.stroke();
  }
}

const HOJAS = [
  [-13, 3, 12, 0.4],
  [10, -4, 14, 2.2],
  [6, 10, 9, 4.4],
] as const;
export function dibujarNenufar(ctx: Lienzo, cual: number): void {
  for (const [x, y, r, giro] of HOJAS) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.ellipse(x, y, r, r * CP, 0, giro, giro + TAU - 0.5);
    ctx.closePath();
    figura(ctx, '#4fa27a', 2);
    ctx.save();
    ctx.clip();
    ovalo(ctx, x - 3, y - 3, r * 0.7);
    ctx.fillStyle = '#7cc48c';
    ctx.fill();
    ctx.restore();
  }
  if (cual % 3 === 0) return;
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU;
    ovalo(ctx, 10 + Math.cos(a) * 5, -7 + Math.sin(a) * 3.6, 4.6, 2.8, a);
    ctx.fillStyle = k % 2 ? '#ffc4e0' : '#ff9fcf';
    ctx.fill();
  }
  bola(ctx, 10, -8, 2.8, '#ffd46a');
}

const PETALOS = ['#ff7d92', '#ffd46a', '#fffdf4', '#c9b6ff', '#ff9fcf'];
export function dibujarCantero(ctx: Lienzo, cual: number): void {
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.4;
  for (let k = 0; k < 26; k++) {
    const x = (azar(k, cual, 86) - 0.5) * 50,
      y = (azar(k, cual, 87) - 0.5) * 22;
    ctx.strokeStyle = ['#2f7560', '#419270', '#5cac7c'][k % 3];
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.quadraticCurveTo(x, y - 5, x + (azar(k, cual, 88) - 0.5) * 12, y - 11);
    ctx.stroke();
  }
  const flores = Array.from({ length: 15 }, (_, k) => {
    const a = azar(k, cual, 84) * TAU,
      d = Math.sqrt(azar(k, cual, 85));
    return { x: Math.cos(a) * d * 25, y: Math.sin(a) * d * 13 - 11, k };
  }).sort((p, q) => p.y - q.y);
  for (const { x, y, k } of flores) {
    const otro = (azar(k, cual, 89) > 0.66 ? 2 : 0) + (azar(k, cual, 90) > 0.86 ? 1 : 0),
      color = PETALOS[(cual + otro) % PETALOS.length],
      r = 3.4 + azar(k, cual, 83) * 1.7;
    bola(ctx, x, y, r + 1.9, TINTA);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU + k;
      bola(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, r * 0.6, color);
    }
    bola(ctx, x, y, r * 0.36, color === '#ffd46a' ? '#e07a2f' : '#ffb52e');
  }
}

const PIEDRA: readonly Punto[] = [
  [-19, 3],
  [-15, -10],
  [-3, -17],
  [11, -13],
  [19, -1],
  [13, 8],
  [-9, 9],
];
export function dibujarPiedra(ctx: Lienzo, cual: number): void {
  const e = 0.85 + azar(cual, 91) * 0.4,
    [, izquierda, arriba, derecha, lado, pie] = PIEDRA;
  ctx.scale(e, e);
  poligono(ctx, PIEDRA);
  figura(ctx, '#8f88a3');
  cara(ctx, [izquierda, arriba, derecha, [5, -4], [-8, -2]], '#cfc9da', 0);
  cara(ctx, [[5, -4], derecha, lado, pie], '#a59eb6', 0);
}
