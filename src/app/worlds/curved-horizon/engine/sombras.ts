/* The shadows of all that stands, joined in one stain before they darken anything: two together are not darker. */
import type { Camara } from './camara';
import { TAU } from '../../../drawings/pincel';
import { ALZA } from './mapa';
import type { AlaVista, Cosa } from './a-la-vista';
import type { Plano } from './plano';
import type { Pieza } from './relieve';
import { COLOR_SOMBRA, type Sello } from './sellos';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** Where the shadow of a thing is seen, and a number that says which one it is, and how big. */
interface Mancha {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly firma: number;
}
/** The stain has half of the pixels: nobody sees its edges. */
const F = 0.5;
export type Sombras = ReturnType<typeof crearSombras>;

export function crearSombras(camara: Camara, plano: Plano, tiempos: Tiempos) {
  const { cam, P, trazar } = camara,
    capa = document.createElement('canvas'),
    ctx = capa.getContext('2d')!;
  const numeros = new WeakMap<Sello, number>();
  let cuantos = 1,
    manchas: Mancha[] = [],
    pintadas = '';
  function numeroDe(s: Sello | null | undefined): number {
    if (!s) return 0;
    let n = numeros.get(s);
    if (!n) numeros.set(s, (n = ++cuantos));
    return n;
  }
  function manchaDe(o: Cosa, s: Sello | null | undefined, e: number): Mancha {
    const q = P.s * e,
      r = o.media * o.sombra * P.s + 8 * P.s,
      lejos = s && e > 0 ? q * Math.hypot(s.w, s.h) : 0;
    let firma = 17;
    for (const v of [numeroDe(s), e, P.x, P.y, r])
      firma = Math.imul(firma ^ Math.round(v * 64), 16777619);
    // It lies to the right and a little behind, but on the side of the planet it turns with the ground.
    return {
      x0: P.x - r - lejos,
      y0: P.y - r - lejos,
      x1: P.x + r + lejos,
      y1: P.y + r + lejos * 0.6,
      firma,
    };
  }
  return {
    /** A number that changes when the shadows that are seen in that box, in pixels of the page, do. */
    firmaEn(x0: number, y0: number, x1: number, y1: number): number {
      let r = 0;
      for (const m of manchas)
        if (m.x0 < x1 && m.x1 > x0 && m.y0 < y1 && m.y1 > y0) r = (r + m.firma) | 0;
      return r;
    },
    /** One stain for every piece of ground: a copy for each one would cost a frame. */
    juntar({ lista, pisar }: AlaVista): void {
      const w = Math.ceil(cam.W * plano.dpr() * F),
        h = Math.ceil(cam.H * plano.dpr() * F),
        f = plano.dpr() * F;
      const dan = lista
        .filter((o) => o.sombra && o.en.d <= -0.01)
        .map((o) => ({ o, s: o.sello?.(), e: o.e * tiempos.crece(o.clave) }));
      manchas = dan.map(({ o, s, e }) => {
        pisar(o);
        return manchaDe(o, s, e);
      });
      // The view did not move, and nothing has another shadow.
      const ahora = [w, h, cam.ver, ...manchas.map((m) => m.firma)].join();
      if (ahora === pintadas) return;
      pintadas = ahora;
      if (capa.width !== w || capa.height !== h) Object.assign(capa, { width: w, height: h });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // And what the foot of each one covers, all in one stroke.
      ctx.beginPath();
      for (const { o, s, e } of dan) {
        pisar(o);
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
