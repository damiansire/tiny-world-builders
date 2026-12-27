/* Where there is card in a picture: people touch what they see, and not the box around it. */
import { lienzo, soltar } from './papel';
import type { Rect } from './tipos';

/** One mark every two units is enough for a finger. */
const PASO = 2;
interface Silueta {
  readonly ancho: number;
  readonly alto: number;
  readonly datos: Uint8ClampedArray;
}
const siluetas = new WeakMap<object, Silueta>();

/**
 * There is card at (x, y), in the units of the box of that picture. The shape is the same at any size, so `de`,
 * whose shape it is, is looked at only once.
 */
export function hayCarton(
  de: object,
  img: () => HTMLCanvasElement,
  [x0, y0, w, h]: Rect,
  x: number,
  y: number,
): boolean {
  const i = Math.floor((x - x0) / PASO),
    j = Math.floor((y - y0) / PASO);
  if (i < 0 || j < 0 || x >= x0 + w || y >= y0 + h) return false;
  let s = siluetas.get(de);
  if (!s) {
    const c = lienzo(w / PASO, h / PASO),
      { width: ancho, height: alto } = c,
      g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img(), 0, 0, ancho, alto);
    s = { ancho, alto, datos: g.getImageData(0, 0, ancho, alto).data };
    soltar(c);
    siluetas.set(de, s);
  }
  return i < s.ancho && j < s.alto && s.datos[(j * s.ancho + i) * 4 + 3] > 110;
}
