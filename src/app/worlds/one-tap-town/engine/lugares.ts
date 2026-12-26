/* The buildings that were always there. They are flat pictures: a back in the shade gives them some depth. */
import { fotografiar, tenir } from '../../../drawings/foto';
import { cargarObra } from '../../../drawings/obras';
import { TINTA } from '../../../drawings/pincel';
import { LUGARES, type Lugar } from './inicio';
import { altura, ver } from './mapa';
import type { Caja } from './suelo';
import type { Lienzo } from './tipos';

const NITIDEZ = 2;
export type Lugares = ReturnType<typeof crearLugares>;

export function crearLugares() {
  const obras = new Map(LUGARES.map((l) => [l, cargarObra(l.id)]));
  return {
    /** How many of them are loaded. */
    listos: () => [...obras.values()].filter((o) => o.lista()).length,
    caja(l: Lugar, nivel: number): Caja {
      const o = obras.get(l)!,
        [x, y] = ver(l.x, l.y, altura(nivel));
      return {
        x: x - o.px * l.e - 4,
        y: y - (o.py + l.fondo) * l.e - 4,
        w: (o.w + l.fondo) * l.e + 8,
        h: (o.h + l.fondo) * l.e + 8,
      };
    },
    dibujar(ctx: Lienzo, l: Lugar, nivel: number): void {
      const o = obras.get(l)!;
      if (!o.lista()) return;
      const suya = fotografiar(o.w * NITIDEZ, o.h * NITIDEZ, (g) => {
          g.scale(NITIDEZ, NITIDEZ);
          g.translate(o.px, o.py);
          o.dibujar(g);
        }),
        tinta = tenir(suya, 1, TINTA),
        dorso = tenir(suya, 1, l.dorso);
      ctx.save();
      ctx.translate(...ver(l.x, l.y, altura(nivel)));
      ctx.scale(l.e, l.e);
      for (let k = l.fondo; k >= 1; k--) {
        const img = k > l.fondo - 3 ? tinta : dorso;
        ctx.drawImage(img, -o.px + k * 0.35, -o.py - k * 0.9, o.w, o.h);
      }
      o.dibujar(ctx);
      ctx.restore();
      for (const img of [suya, tinta, dorso]) img.close();
    },
  };
}
