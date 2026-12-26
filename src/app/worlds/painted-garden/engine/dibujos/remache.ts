/* Remache, the old ship, asleep on the grass: the hull is a barrel lying down and we see its back. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import type { Lienzo, Punto } from '../tipos';
import { caja, figura, girar, ovalo, vara } from './solido';

const COLA: readonly (readonly [string, readonly Punto[]])[] = [
  [
    '#6d5c86',
    [
      [86, -30],
      [126, -62],
      [132, -40],
      [108, -12],
    ],
  ],
  [
    '#564769',
    [
      [88, 12],
      [124, 30],
      [132, 12],
      [108, -8],
    ],
  ],
  [
    '#4b3f5c',
    [
      [92, -34],
      [118, -30],
      [118, 2],
      [92, 10],
    ],
  ],
];
const COSTURAS = [-34, 14, 60];

export function dibujarRemache(ctx: Lienzo): void {
  ctx.save();
  ctx.rotate(-0.1);
  for (const [color, puntos] of COLA) {
    poligono(ctx, puntos);
    figura(ctx, color);
  }
  casco(ctx);
  figura(ctx, '#dd9f49', 2.8);
  ctx.save();
  casco(ctx);
  ctx.clip();
  pintura(ctx);
  ctx.restore();
  parches(ctx);
  valija(ctx);
  vara(
    ctx,
    [
      [-16, -48],
      [-18, -70],
      [-28, -76],
    ],
    3.4,
    '#e0b45e',
  );
  ctx.beginPath();
  ctx.arc(-31, -76, 6, 0, TAU);
  figura(ctx, '#ff8f5e', 2.2);
  vidrio(ctx);
  ctx.restore();
}

function casco(ctx: Lienzo): void {
  ctx.beginPath();
  ctx.moveTo(-62, -52);
  ctx.bezierCurveTo(-112, -52, -122, 24, -66, 27);
  ctx.lineTo(66, 24);
  ctx.bezierCurveTo(96, 22, 102, 6, 100, -12);
  ctx.bezierCurveTo(100, -34, 92, -48, 66, -50);
  ctx.closePath();
}
/** The shade below, the light on its back, the band and the seams with their rivets. */
function pintura(ctx: Lienzo): void {
  const sombra = (color: string, y: number): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-130, y);
    ctx.quadraticCurveTo(0, y - 6, 130, y - 10);
    ctx.lineTo(130, 40);
    ctx.lineTo(-130, 40);
    ctx.fill();
  };
  sombra('#a9652f', 14);
  sombra('#7f4726', 23);
  ctx.fillStyle = '#f0c36e';
  ovalo(ctx, -10, -40, 96, 15, 0.02);
  ctx.fill();
  ctx.fillStyle = '#fbe0a0';
  ovalo(ctx, -16, -45, 74, 6.5, 0.02);
  ctx.fill();
  ctx.fillStyle = '#6fbfb0';
  ctx.beginPath();
  ctx.moveTo(-130, -4);
  ctx.quadraticCurveTo(0, -10, 130, -14);
  ctx.lineTo(130, -4);
  ctx.quadraticCurveTo(0, 2, -130, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,27,51,.55)';
  ctx.lineWidth = 2;
  for (const x of COSTURAS) {
    ctx.beginPath();
    ctx.moveTo(x, -54);
    ctx.quadraticCurveTo(x + 11, -12, x + 3, 30);
    ctx.stroke();
  }
  for (const x of COSTURAS)
    for (const [dx, y] of [
      [8.5, -42],
      [11.5, -26],
      [11.5, 0],
      [9.5, 16],
    ])
      // prettier-ignore
      bola(ctx, x + dx, y, 1.9, '#fdf0c4');
}
function parches(ctx: Lienzo): void {
  ctx.save();
  ctx.translate(36, 10);
  ctx.rotate(0.14);
  ctx.beginPath();
  ctx.roundRect(-13, -9, 26, 18, 3);
  figura(ctx, '#b9c0cf', 2);
  for (const x of [-9, 9]) for (const y of [-5, 5]) bola(ctx, x, y, 1.5, TINTA);
  ctx.restore();
  ctx.save();
  ctx.translate(-62, 12);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.roundRect(-15, -5, 30, 10, 3);
  figura(ctx, '#fbeed0', 2);
  ctx.restore();
}
function valija(ctx: Lienzo): void {
  const P = girar(6);
  ctx.save();
  ctx.translate(38, -30);
  caja(ctx, P, [-24, 24], [-14, 14], [0, 26], '#b06b3a', 2.4, '#cd8650');
  ctx.strokeStyle = '#f2d9a0';
  ctx.lineWidth = 3.4;
  for (const x of [-12, 12]) {
    ctx.beginPath();
    ctx.moveTo(...P(x, -14, 26));
    ctx.lineTo(...P(x, 14, 26));
    ctx.lineTo(...P(x, 14, 0));
    ctx.stroke();
  }
  ctx.restore();
}
/** The glass, with its sleepy eyes. */
function vidrio(ctx: Lienzo): void {
  ovalo(ctx, -70, -34, 33, 26, -0.08);
  figura(ctx, '#7fb0b2', 2.8);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#a9d3cc';
  ovalo(ctx, -76, -42, 27, 17, -0.2);
  ctx.fill();
  ctx.restore();
  for (const [x, y, r] of [
    [-82, -29, 9.5],
    [-59, -31, 8.5],
  ]) {
    // prettier-ignore
    ovalo(ctx, x, y, r, r * 0.96);
    figura(ctx, '#fff6e6', 2);
    bola(ctx, x - 1.5, y + 2, r * 0.5, '#b5642c');
    bola(ctx, x - 1.5, y + 2, r * 0.27, TINTA);
    ctx.save();
    ovalo(ctx, x, y, r, r * 0.96);
    ctx.clip();
    ctx.fillStyle = '#e0923f';
    ctx.fillRect(x - r, y - r, r * 2, r * 0.92);
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r * 0.08);
    ctx.lineTo(x + r, y - r * 0.08);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-73, -36, 24, 3.6, 4.5);
  ctx.stroke();
}

export function sombraDeRemache(ctx: Lienzo): void {
  ovalo(ctx, 16, 20, 112, 34, -0.08);
  ctx.fill();
  ovalo(ctx, 112, -4, 34, 22, -0.3);
  ctx.fill();
}
