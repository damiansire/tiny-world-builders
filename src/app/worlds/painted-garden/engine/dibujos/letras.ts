/* What is written on the buildings, and the board where it goes. */
import { TINTA } from '../../../../drawings/pincel';
import type { Lienzo, Punto } from '../tipos';
import { caja, enSombra, figura, type Proyector } from './solido';

export function letra(
  ctx: Lienzo,
  que: string,
  x: number,
  y: number,
  alto: number,
  color = TINTA,
): void {
  ctx.font = `800 ${alto}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(que, x, y);
}

/** A board on a post, leaned back so that it reads from above. */
export function letrero(
  ctx: Lienzo,
  P: Proyector,
  [x, y]: Punto,
  { alto, ancho, tabla }: { readonly alto: number; readonly ancho: number; readonly tabla: number },
  color: string,
  dibujar: (ctx: Lienzo) => void,
): void {
  caja(ctx, P, [x - 4, x + 4], [y - 4, y + 4], [0, alto - 14], '#85553a', 2.2);
  ctx.save();
  ctx.translate(...P(x, y, alto));
  ctx.beginPath();
  ctx.roundRect(-ancho / 2, -tabla / 2 + 3, ancho, tabla, 7);
  figura(ctx, enSombra(color, 0.5));
  ctx.beginPath();
  ctx.roundRect(-ancho / 2, -tabla / 2, ancho, tabla - 2, 7);
  figura(ctx, color);
  dibujar(ctx);
  ctx.restore();
}
