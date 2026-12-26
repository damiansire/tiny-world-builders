/** Pictures of what does not change: a thing is drawn once and stamped many times. */
import type { Lienzo } from './pincel';

/** What `dibujar` paints in a box of w x h pixels. Whoever asks for it has to close it. */
export function fotografiar(w: number, h: number, dibujar: (ctx: Lienzo) => void): ImageBitmap {
  const o = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  // It has everything that a drawing uses of the other kind of canvas.
  dibujar(o.getContext('2d') as unknown as Lienzo);
  return o.transferToImageBitmap();
}

/** The same picture in one color, `f` times smaller. With `encima`, painted over what it was. */
export function tenir(img: ImageBitmap, f: number, color: string, encima = false): ImageBitmap {
  const w = img.width / f,
    h = img.height / f;
  return fotografiar(w, h, (c) => {
    c.drawImage(img, 0, 0, w, h);
    c.globalCompositeOperation = encima ? 'source-atop' : 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
  });
}
