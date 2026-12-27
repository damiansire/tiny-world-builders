/* The name of each room, on the edge of its floor. */
import { TINTA } from '../../../../drawings/pincel';
import { limitar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { mitadDe } from '../casa';
import type { Hogar } from '../mundo';
import { base } from '../proyeccion';
import type { Lienzo } from '../tipos';
import { elipse, rect } from '../trazos';

const LETRA = '700 13px "Archivo", "Segoe UI", system-ui, sans-serif',
  ALTO = 21;
/** `borde` is where the screen begins: a sign does not go out of it. `e` keeps them of a size that can be read. */
export function pintarCarteles(ctx: Lienzo, hogar: Hogar, borde: number, e: number): void {
  const m = mitadDe(hogar.casa()) - 14;
  ctx.font = LETRA;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  hogar.nombres().forEach((cuarto, p) => {
    const nombre = TEXTS.rooms[cuarto],
      w = ctx.measureText(nombre).width + 24;
    ctx.save();
    ctx.translate(limitar(borde, -m, m - w * e), base(p) - (p ? 3 : 1) + (ALTO / 2) * (1 - e));
    ctx.scale(e, e);
    rect(ctx, 0, 0, w, ALTO, 6, '#fff1d3', 2.2);
    for (const x of [6.5, w - 6.5]) elipse(ctx, x, ALTO / 2, 1.7, 1.7, '#8f573b');
    ctx.fillStyle = TINTA;
    ctx.fillText(nombre, w / 2, 11.2);
    ctx.restore();
  });
}
