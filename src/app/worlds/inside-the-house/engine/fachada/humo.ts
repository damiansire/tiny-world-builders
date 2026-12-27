/* What comes out of a chimney. */
import { azar, limitar } from '../../../../drawings/azar';
import type { Lienzo, Punto } from '../tipos';
import { elipse } from '../trazos';

/** `cual` is another number for each house, so that they do not smoke at the same time. */
export function dibujarHumo(ctx: Lienzo, [x, y]: Punto, t: number, cual: number): void {
  for (let n = 0; n < 6; n++) {
    const u = (t * 0.16 + n / 6 + azar(cual)) % 1,
      color = u < 0.4 ? '#fff1e2' : '#e3d3ea';
    ctx.globalAlpha = 0.62 * Math.sin(u * Math.PI);
    elipse(ctx, x + Math.sin(u * 5 + n) * 9 + u * 46, y - u * 150, 9 + u * 24, 8 + u * 21, color);
  }
  ctx.globalAlpha = 1;
}
/** When the front closes, all of it at once. `hace` is how long ago, in seconds. */
export function dibujarSoplo(ctx: Lienzo, [x, y]: Punto, hace: number): void {
  for (let n = 0; n < 5; n++) {
    const u = limitar(hace / 1.2 - n * 0.06, 0, 1);
    ctx.globalAlpha = 0.8 * (1 - u);
    elipse(ctx, x + (n - 2) * 13 * u, y - 14 - u * 110 - n * 5, 8 + u * 26, 8 + u * 24, '#fff6ea');
  }
  ctx.globalAlpha = 1;
}
