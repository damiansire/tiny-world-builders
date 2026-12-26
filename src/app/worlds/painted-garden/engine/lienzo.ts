/* Canvases that are never on the page: what is painted once and stamped many times. */
import type { Caja, Lienzo } from './tipos';

export interface Hoja {
  readonly tela: HTMLCanvasElement;
  readonly ctx: Lienzo;
}
export function crearHoja(w: number, h: number): Hoja {
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.ceil(w));
  tela.height = Math.max(1, Math.ceil(h));
  return { tela, ctx: tela.getContext('2d')! };
}
/** Its pixels go now, without waiting for anybody to notice that it is not used. */
export function soltarHoja({ tela }: Hoja): void {
  tela.width = tela.height = 0;
}

/** A drawing kept as a picture, and where it goes from the feet of what it is. */
export interface Estampa extends Hoja {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** `escala` is how many pixels each unit has. */
export function estampar(
  [x0, y0, x1, y1]: Caja,
  escala: number,
  dibujar: (ctx: Lienzo) => void,
): Estampa {
  const w = x1 - x0,
    h = y1 - y0,
    hoja = crearHoja(w * escala, h * escala);
  hoja.ctx.setTransform(escala, 0, 0, escala, -x0 * escala, -y0 * escala);
  dibujar(hoja.ctx);
  return { ...hoja, x: x0, y: y0, w, h };
}
export const poner = (ctx: Lienzo, { tela, x, y, w, h }: Estampa): void =>
  ctx.drawImage(tela, x, y, w, h);
