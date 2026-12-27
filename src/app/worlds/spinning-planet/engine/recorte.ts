/* What is behind a hill but has its turn: it is painted apart, and the hill takes away there only what it hides. */
import type { Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Suelo } from './suelo';

/** Where something goes on the screen, and which hills are in front of it. */
export interface Sitio {
  /** In pixels, from one corner to the other. */
  readonly caja: readonly [x0: number, y0: number, x1: number, y1: number];
  /** Only the ones that are higher than this and nearer than `hondo`, from the middle of the planet. */
  readonly h: number;
  readonly hondo: number;
}
export type Recorte = ReturnType<typeof crearRecorte>;

export function crearRecorte({ cam }: Camara, suelo: Suelo) {
  // The same small one for all. On the scene the hill could not cut them without taking the grass with it.
  const papel = document.createElement('canvas'),
    aparte = papel.getContext('2d')!;
  return {
    pintar(ctx: Lienzo, { caja, h, hondo }: Sitio, pinta: (ctx: Lienzo) => void): void {
      const { cx, cy } = cam,
        x0 = Math.max(0, Math.floor(caja[0])),
        y0 = Math.max(0, Math.floor(caja[1])),
        ancho = Math.min(cam.W, Math.ceil(caja[2])) - x0,
        alto = Math.min(cam.H, Math.ceil(caja[3])) - y0;
      if (ancho <= 0 || alto <= 0) return;
      // A new size also empties it.
      papel.width = ancho;
      papel.height = alto;
      cam.cx -= x0;
      cam.cy -= y0;
      pinta(aparte);
      aparte.setTransform(1, 0, 0, 1, 0, 0);
      aparte.globalCompositeOperation = 'destination-out';
      aparte.fillStyle = aparte.strokeStyle = '#000';
      suelo.silueta(aparte, h, hondo);
      Object.assign(cam, { cx, cy });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(papel, x0, y0);
    },
    destruir(): void {
      papel.width = papel.height = 0;
    },
  };
}
