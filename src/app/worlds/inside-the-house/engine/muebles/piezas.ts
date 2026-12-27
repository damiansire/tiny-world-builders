/* What the drawings of the furniture share. */
import { azar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import type { Pincel } from '../proyeccion';
import type { Cosa, Estilo, Giro, Lienzo, Tipo } from '../tipos';
import { elipse, linea, rect, varilla } from '../trazos';

/** What a piece looks like depends on more than itself. */
export interface Aspecto {
  readonly estilo: Estilo;
  readonly giro: Giro;
  readonly flor: boolean;
  /** The table is set when there is a kitchen. */
  readonly puesta: boolean;
  /** How high the ceiling is over it. */
  readonly cielo: number;
}
export type Pintor = (ctx: Lienzo, v: Pincel, m: Cosa, e: Aspecto) => void;
export type Pintores = Partial<Record<Tipo, Pintor>>;

interface Parte {
  /** The middle of it. */
  readonly c: number;
  readonly f: () => void;
}
/** What is farther to a side goes first: from the middle, the eye sees the inner side of each one. */
export const porAfuera = (partes: Parte[]): void =>
  partes.sort((a, b) => Math.abs(b.c) - Math.abs(a.c)).forEach((k) => k.f());

const LOMOS = [
  '#e0437f',
  '#4aa894',
  '#f2ab41',
  '#8f7ac0',
  '#d9603f',
  '#f3e3c8',
  '#5b8fc2',
  '#7a4a6a',
];
/** Books side by side, from `x0` to `x1`. `k` tells one shelf from another. */
export function libros(ctx: Lienzo, k: number, x0: number, x1: number, alto: number): void {
  let x = x0;
  for (let n = 0; x < x1 - 4; n++) {
    const s = azar(k * 13.7 + n * 3.1),
      w = 5 + s * 5,
      h = alto * (0.68 + 0.3 * azar(k + n * 7.7)),
      color = LOMOS[Math.floor(azar(k * 3 + n * 5.3) * LOMOS.length)];
    if (x + w > x1) break;
    if (s > 0.86) {
      x += w + 3;
      continue;
    }
    ctx.save();
    ctx.translate(x, 0);
    if (s < 0.1) ctx.rotate(0.16);
    rect(ctx, 0, -h, w, h, 1, color, 1.3);
    ctx.fillStyle = 'rgba(255,240,214,.6)';
    ctx.fillRect(1.4, -h * 0.78, w - 2.8, 1.8);
    ctx.fillRect(1.4, -h * 0.24, w - 2.8, 1.2);
    ctx.restore();
    x += w + 0.6;
  }
}
export function frasco(ctx: Lienzo, x: number, h: number, color: string): void {
  rect(ctx, x - 5.5, -h, 11, h, 3.4, '#e9f6f2', 1.4);
  rect(ctx, x - 4.2, -h * 0.68, 8.4, h * 0.68 - 1.2, 2.4, color, 0);
  rect(ctx, x - 4, -h - 3.4, 8, 4.4, 1.2, '#b98a5a', 1.2);
  linea(ctx, 'rgba(255,255,255,.75)', 1.3, [x - 2.8, -h * 0.8], [x - 2.8, -h * 0.34]);
}
/** A globe of another world, on its stand. */
export function globo(ctx: Lienzo, x: number): void {
  rect(ctx, x - 7, -3, 14, 3, 1.4, '#8c563a', 1.3);
  varilla(ctx, '#f2c27a', 1.8, 3.8, [x, -3], [x, -8]);
  elipse(ctx, x, -16, 9, 9, '#6fc0cf', 1.6);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, -16, 8.2, 0, TAU);
  ctx.clip();
  elipse(ctx, x - 4, -19, 5, 4, '#8fc48a');
  elipse(ctx, x + 4, -12, 5, 4.4, '#8fc48a');
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, -16, 11, -1.9, 1.3);
  ctx.strokeStyle = '#f2c27a';
  ctx.lineWidth = 1.8;
  ctx.stroke();
}
