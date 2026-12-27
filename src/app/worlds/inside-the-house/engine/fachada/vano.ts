/* The hole of a window of the front, in each style. */
import type { Estilo, Lienzo } from '../tipos';

export const VANO: Readonly<
  Record<Estilo, readonly [ancho: number, alto: number, redondeo: number]>
> = {
  gema: [52, 66, 26],
  hongo: [54, 54, 27],
  taller: [58, 60, 4],
};
/** Opens its shape around (x, y), `crece` bigger on each side. */
export function hueco(ctx: Lienzo, estilo: Estilo, x: number, y: number, crece = 0): void {
  const [w, h, r] = VANO[estilo],
    arriba = r + crece;
  ctx.beginPath();
  ctx.roundRect(
    x - w / 2 - crece,
    y - h / 2 - crece,
    w + 2 * crece,
    h + 2 * crece,
    estilo === 'gema' ? [arriba, arriba, 3, 3] : arriba,
  );
}
/** Takes away what was painted there. */
export function calar(ctx: Lienzo, estilo: Estilo, x: number, y: number): void {
  ctx.globalCompositeOperation = 'destination-out';
  hueco(ctx, estilo, x, y);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
