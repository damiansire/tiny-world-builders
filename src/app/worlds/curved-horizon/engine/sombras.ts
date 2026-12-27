/* The shadows of all that stands, joined in one stain before they darken anything: two together are not darker. */
import type { Camara } from './camara';
import { TAU } from '../../../drawings/pincel';
import { ALZA } from './mapa';
import type { AlaVista } from './a-la-vista';
import type { Plano } from './plano';
import type { Pieza } from './relieve';
import { COLOR_SOMBRA } from './sellos';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** The stain has half of the pixels: nobody sees its edges. */
const F = 0.5;
export type Sombras = ReturnType<typeof crearSombras>;

export function crearSombras(camara: Camara, plano: Plano, tiempos: Tiempos) {
  const { cam, P, trazar } = camara,
    capa = document.createElement('canvas'),
    ctx = capa.getContext('2d')!;
  return {
    /** One stain for every piece of ground: a copy for each one would cost a frame. */
    juntar({ lista, pisar }: AlaVista): void {
      const w = Math.ceil(cam.W * plano.dpr() * F),
        h = Math.ceil(cam.H * plano.dpr() * F),
        f = plano.dpr() * F;
      if (capa.width !== w || capa.height !== h) Object.assign(capa, { width: w, height: h });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // And what the foot of each one covers, all in one stroke.
      ctx.beginPath();
      for (const o of lista) {
        if (!o.sombra || o.en.d > -0.01) continue;
        pisar(o);
        const s = o.sello?.(),
          e = o.e * tiempos.crece(o.clave);
        if (s && e > 0) plano.estamparSombra(ctx, s, e, F);
        const r = o.media * o.sombra * P.s,
          alto = Math.max(3 * P.s, Math.min(r * 0.5, 14 * P.s) * (0.4 + 0.6 * P.k)),
          x = P.x + 4 * P.s,
          y = P.y - P.s;
        ctx.setTransform(f, 0, 0, f, 0, 0);
        ctx.moveTo(x + r * P.c, y + r * P.n);
        ctx.ellipse(x, y, r, alto, Math.atan2(P.n, P.c), 0, TAU);
      }
      ctx.fillStyle = COLOR_SOMBRA;
      ctx.fill();
    },
    /** Over a piece that is already clipped: the shadow of the terraces that stand on it, and the stain. */
    pintar(c: Lienzo, z: Pieza): void {
      const S = cam.S,
        h = z.nivel * ALZA;
      plano.suelto(c);
      c.lineJoin = 'round';
      c.fillStyle = c.strokeStyle = COLOR_SOMBRA;
      if (z.hijos.length) {
        const orilla = (alto: number, ancho: number, alfa: number): void => {
          c.globalAlpha = alfa;
          c.beginPath();
          for (const k of z.hijos) trazar(c, k.borde, alto, 0, true);
          c.lineWidth = ancho * S;
          c.stroke();
        };
        c.globalAlpha = 0.24;
        c.save();
        c.translate(30 * S, -9 * S);
        c.beginPath();
        for (const k of z.hijos) trazar(c, k.borde, h);
        c.fill();
        c.restore();
        orilla(h, 22, 0.2);
        // Behind a terrace the ground is lower: a dark band says so.
        orilla(h + ALZA, 44, 0.26);
      }
      const [x, y] = plano.esquina(),
        w = Math.min(c.canvas.width, capa.width / F - x),
        a = Math.min(c.canvas.height, capa.height / F - y);
      c.globalAlpha = 0.3;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(capa, x * F, y * F, w * F, a * F, 0, 0, w, a);
      c.globalAlpha = 1;
      plano.suelto(c);
    },
    destruir(): void {
      capa.width = capa.height = 0;
    },
  };
}
