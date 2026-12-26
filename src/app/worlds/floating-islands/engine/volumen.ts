/* Volume without 3D: the front stays as it is, and the depth goes up and to one side. */
import { figura } from '../../../drawings/pincel';
import type { Lienzo, Linea, Punto } from './tipos';

/** What one unit of depth moves on the screen. */
export const HX = 0.42,
  HY = 0.36;
/** A place of a box, on the screen: to the side, to the back and up. */
export const en =
  (lado: number) =>
  (x: number, y: number, z: number): Punto => [x + lado * y * HX, -y * HY - z];

export function cara(ctx: Lienzo, puntos: Linea, color: string, ancho = 2.6): void {
  ctx.beginPath();
  for (const p of puntos) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  if (ancho) figura(ctx, color, ancho);
  else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
interface Bloque {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly lado?: number;
  readonly frente: string;
  readonly costado: string;
  readonly techo: string;
  readonly ancho?: number;
}
/** A box standing on its middle: front, the side that is seen and top. */
export function caja(
  ctx: Lienzo,
  { x = 0, y = 0, z = 0, w, d, h, lado = 1, frente, costado, techo, ancho = 2.6 }: Bloque,
): void {
  const p = en(lado),
    a = x - w / 2,
    b = x + w / 2,
    c = y - d / 2,
    e = y + d / 2,
    s = lado > 0 ? b : a;
  cara(ctx, [p(s, c, z), p(s, e, z), p(s, e, z + h), p(s, c, z + h)], costado, ancho);
  cara(ctx, [p(a, c, z + h), p(b, c, z + h), p(b, e, z + h), p(a, e, z + h)], techo, ancho);
  cara(ctx, [p(a, c, z), p(b, c, z), p(b, c, z + h), p(a, c, z + h)], frente, ancho);
}
/** Draws on a side wall as if it were a front: x is the depth, y goes up from its foot. */
export function enElCostado(
  ctx: Lienzo,
  x: number,
  y: number,
  z: number,
  lado: number,
  f: () => void,
): void {
  const [a, b] = en(lado)(x, y, z);
  ctx.save();
  ctx.transform(lado * HX, -HY, 0, 1, a, b);
  f();
  ctx.restore();
}
export const trazo = (ctx: Lienzo, color: string, ancho: number, f: () => void): void => {
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.lineCap = 'round';
  ctx.beginPath();
  f();
  ctx.stroke();
};
