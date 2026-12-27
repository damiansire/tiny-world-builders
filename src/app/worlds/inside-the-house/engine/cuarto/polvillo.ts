/* Dust in the air, that shines only where the light of a window passes. */
import { azar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import { dondeCae } from '../derivar';
import { enPiso } from '../proyeccion';
import type { Charco, Lienzo } from '../tipos';

const POR_VENTANA = 9;

export function dibujarPolvillo(ctx: Lienzo, charcos: readonly Charco[], t: number): void {
  ctx.fillStyle = '#ffe9b8';
  for (const c of charcos) {
    if (c.clase !== 'ventana') continue;
    const v = enPiso(ctx, c.piso);
    for (let k = 0; k < POR_VENTANA; k++) {
      // From the window to the floor, along the light.
      const u = (t * 0.035 * (0.6 + azar(k)) + azar(k * 3 + c.x)) % 1,
        [X, Z] = dondeCae(c.x, c.y * u),
        ancho = (azar(k * 7) - 0.5) * 40 + Math.sin(t * 0.8 + k) * 5,
        [x, y] = v.P(X + ancho, c.y * (1 - u), Z);
      ctx.globalAlpha = 0.75 * Math.sin(u * Math.PI) * (0.5 + 0.5 * Math.sin(t * 1.7 + k * 2));
      ctx.beginPath();
      ctx.arc(x, y, 1.1 + azar(k * 5) * 0.9, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
