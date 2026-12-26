/* Who lives in the sea and over it. The line of the water goes through (0, 0). */
import { TAU, TINTA, bola, figura, type Lienzo } from './pincel';

export type NombreDeAnimal = 'ballena' | 'cola' | 'gaviota';
/** How much each one takes: left, top, right and bottom. */
export const CAJA_DE_ANIMAL: Readonly<
  Record<NombreDeAnimal, readonly [x0: number, y0: number, x1: number, y1: number]>
> = {
  ballena: [-144, -82, 138, 52],
  cola: [-60, -66, 60, 14],
  gaviota: [-20, -14, 20, 10],
};
/** `v` is how a gull has its wings: up, in the middle or down. */
export function dibujarAnimal(ctx: Lienzo, que: NombreDeAnimal, v = 0): void {
  ctx.save();
  DIBUJOS[que](ctx, v);
  ctx.restore();
}

const DIBUJOS: Readonly<Record<NombreDeAnimal, (ctx: Lienzo, v: number) => void>> = {
  /** Facing right. */
  ballena(ctx) {
    ctx.beginPath();
    ctx.moveTo(-138, 8);
    ctx.bezierCurveTo(-96, -22, -60, -62, 4, -70);
    ctx.bezierCurveTo(70, -78, 124, -52, 130, -8);
    ctx.bezierCurveTo(132, 26, 90, 46, 20, 46);
    ctx.bezierCurveTo(-50, 46, -100, 30, -138, 8);
    ctx.closePath();
    figura(ctx, '#6d86c9', 3);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#8fa8e2';
    ctx.beginPath();
    ctx.ellipse(14, -58, 86, 17, -0.03, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fbeede';
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.bezierCurveTo(90, 12, 40, 6, -20, 26);
    ctx.lineTo(-20, 70);
    ctx.lineTo(140, 70);
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 27, 51, 0.35)';
    ctx.lineWidth = 2;
    for (const y of [16, 24, 32, 40]) {
      ctx.beginPath();
      ctx.moveTo(118, y - 6);
      ctx.quadraticCurveTo(60, y + 2, 8, y + 8);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(130, -2);
    ctx.quadraticCurveTo(102, 12, 76, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(82, -22, 7.5, 9, 0, 0, TAU);
    figura(ctx, '#fffaf2', 2.2);
    bola(ctx, 84, -21, 4.6, TINTA);
    bola(ctx, 82, -24, 1.6, '#fff');
    ctx.fillStyle = 'rgba(242, 155, 176, 0.75)';
    ctx.beginPath();
    ctx.ellipse(66, -7, 9, 5, 0, 0, TAU);
    ctx.fill();
    for (const [x, y, r] of [
      [-20, -46, 5],
      [-38, -36, 3.4],
      [-6, -36, 3],
    ])
      bola(ctx, x, y, r, '#a9bdf0');
    ctx.beginPath();
    ctx.moveTo(24, 4);
    ctx.quadraticCurveTo(14, 34, -18, 38);
    ctx.quadraticCurveTo(-6, 18, -2, 2);
    figura(ctx, '#5a72b8', 2.4);
  },
  /** The tail of the whale, when she goes down. */
  cola(ctx) {
    ctx.beginPath();
    ctx.moveTo(-9, 10);
    ctx.quadraticCurveTo(-6, -22, -4, -38);
    ctx.bezierCurveTo(-20, -60, -44, -62, -56, -52);
    ctx.bezierCurveTo(-44, -34, -22, -30, -6, -34);
    ctx.lineTo(6, -34);
    ctx.bezierCurveTo(22, -30, 44, -34, 56, -52);
    ctx.bezierCurveTo(44, -62, 20, -60, 4, -38);
    ctx.quadraticCurveTo(8, -20, 12, 10);
    figura(ctx, '#6d86c9', 3);
    ctx.fillStyle = '#8fa8e2';
    ctx.beginPath();
    ctx.ellipse(-30, -51, 15, 4, 0.12, 0, TAU);
    ctx.fill();
  },
  gaviota(ctx, v) {
    const y = [-7, -2, 5][v % 3],
      codo = y < 0 ? -6 : -8;
    ctx.beginPath();
    ctx.moveTo(-17, y);
    ctx.quadraticCurveTo(-8, codo, 0, 0);
    ctx.quadraticCurveTo(8, codo, 17, y);
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  },
};
