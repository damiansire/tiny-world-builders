/* How a drawing is put on a canvas where the last projected point is: upright, and leaning with the ground. */
import type { Camara } from './camara';
import type { Estampa, Sello } from './sellos';
import type { Lienzo } from './tipos';

export type Plano = ReturnType<typeof crearPlano>;

export function crearPlano({ P }: Camara) {
  /** Pixels of the canvas for each one of the page. */
  let dpr = 1,
    /** Where the corner of the canvas is, when it is only a piece of the scene. */
    ox = 0,
    oy = 0;
  /** What is drawn next stands at the last projected point. */
  function pararse(ctx: Lienzo, e = 1, ladeo = 0, ancho = 1): void {
    const s = P.s * e * dpr;
    ctx.setTransform(
      s * P.c * ancho,
      s * P.n * ancho,
      -s * P.n - s * ladeo,
      s * P.c,
      P.x * dpr - ox,
      P.y * dpr - oy,
    );
  }
  return {
    dpr: () => dpr,
    escala(d: number): void {
      dpr = d;
    },
    pararse,
    /** Back to the pixels of the page. */
    suelto: (ctx: Lienzo): void => ctx.setTransform(dpr, 0, 0, dpr, -ox, -oy),
    estampar(ctx: Lienzo, s: Estampa, e = 1, ladeo = 0, ancho = 1): void {
      pararse(ctx, e, ladeo, ancho);
      ctx.drawImage(s.img, -s.px, -s.py, s.w, s.h);
    },
    /** The light comes from the upper left, in front: the shadow lies to the right and a little behind. */
    estamparSombra(ctx: Lienzo, s: Sello, e: number, f: number): void {
      const q = P.s * e * dpr * f;
      ctx.setTransform(
        q * P.c,
        q * P.n,
        -q * 0.66,
        q * (0.1 + 0.34 * P.k),
        P.x * dpr * f,
        P.y * dpr * f,
      );
      ctx.drawImage(s.sombra, -s.px, -s.py, s.w, s.h);
    },
    /** Everything that `f` draws goes to a canvas whose corner is (x, y) of the scene, in its pixels. */
    desde(x: number, y: number, f: () => void): void {
      ox = x;
      oy = y;
      f();
      ox = oy = 0;
    },
    esquina: () => [ox, oy] as const,
  };
}
