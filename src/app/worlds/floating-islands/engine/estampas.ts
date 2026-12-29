/* Pictures of the things that repeat: a tree is drawn once and stamped many times. */
import type { Lienzo, Rect } from './tipos';

export interface Estampa {
  readonly c: HTMLCanvasElement;
  /** Where it is in its canvas, when there are others in it. */
  readonly en?: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface Estampas {
  /** From now on they are drawn at another scale. The ones of before serve until their turn comes. */
  escala(e: number): void;
  /** How many can be drawn again in this frame. One that does not exist yet is always drawn. */
  cuadro(cuantas: number): void;
  /** `x` is where it stands: a light that is not the same everywhere needs it. */
  de(clave: string, caja: Rect, dibujar: (g: Lienzo) => void, x: number): Estampa;
  vaciar(): void;
}

export function poner(ctx: Lienzo, { c, en, x, y, w, h }: Estampa): void {
  if (en) ctx.drawImage(c, en.x, en.y, en.w, en.h, x, y, w, h);
  else ctx.drawImage(c, x, y, w, h);
}

export function crearEstampas(): Estampas {
  let nuevas = new Map<string, Estampa>(),
    viejas = new Map<string, Estampa>(),
    res = 1,
    quedan = 0;
  return {
    escala(e) {
      res = e;
      viejas = new Map([...viejas, ...nuevas]);
      nuevas = new Map();
    },
    cuadro(cuantas) {
      quedan = cuantas;
    },
    de(clave, [x0, y0, x1, y1], dibujar) {
      const ya = nuevas.get(clave);
      if (ya) return ya;
      const vieja = viejas.get(clave);
      if (vieja && quedan <= 0) return vieja;
      quedan--;
      const c = document.createElement('canvas'),
        m = 3;
      c.width = Math.ceil((x1 - x0) * res) + 2 * m;
      c.height = Math.ceil((y1 - y0) * res) + 2 * m;
      const g = c.getContext('2d')!;
      g.setTransform(res, 0, 0, res, m - x0 * res, m - y0 * res);
      dibujar(g);
      const s = { c, x: x0 - m / res, y: y0 - m / res, w: c.width / res, h: c.height / res };
      nuevas.set(clave, s);
      viejas.delete(clave);
      return s;
    },
    vaciar() {
      nuevas.clear();
      viejas.clear();
    },
  };
}
