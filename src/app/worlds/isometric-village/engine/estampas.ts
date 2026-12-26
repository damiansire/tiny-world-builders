/* How a picture, or somebody that is drawn live, is put on the canvas where the view is now. */
import type { Flota } from './aire';
import type { Camara } from './camara';
import type { Ser, Tapa } from './cosa';
import { ESCALON, P, U } from './iso';
import { CAJA } from './losa';
import { xDe, yDe } from './mapa';
import type { Sello, Sellos } from './sellos';
import type { Recuadro, Suelo } from './suelo';
import type { Lienzo } from './tipos';
import type { Trozos } from './trozos';

export function crearEstampas(c: Lienzo, { cam }: Camara, sellos: Sellos) {
  /** Pixels for each unit, and where the (0, 0) of the drawing is. */
  let z = 1,
    ox = 0,
    oy = 0;
  const enUnidades = (): void => c.setTransform(z, 0, 0, z, ox, oy);
  /** On a whole pixel, so that a picture of this size is not blurred. */
  function estampar(s: Sello, x: number, y: number, talla = 1, ancho = 1, inclina = 0): void {
    const q = (z / s.e) * talla;
    c.setTransform(ancho, 0, inclina, 2 - ancho, ox + Math.round(x * z), oy + Math.round(y * z));
    c.drawImage(s.img, -s.px * q, -s.py * q, s.img.width * q, s.img.height * q);
  }
  return {
    enUnidades,
    estampar,
    /** A new frame. */
    empezar(): void {
      z = cam.z * cam.dpr;
      ox = Math.round((cam.W / 2) * cam.dpr - cam.x * z);
      oy = Math.round((cam.H / 2) * cam.dpr - cam.y * z);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    },
    flotar(flotas: readonly Flota[]): void {
      for (const { dibujo, en, talla, alfa } of flotas) {
        c.globalAlpha = alfa;
        estampar(sellos.sello(dibujo), ...en, talla);
      }
      c.globalAlpha = 1;
    },
    vivo({ en, dibujar }: Pick<Ser, 'en' | 'dibujar'>): void {
      enUnidades();
      c.save();
      c.translate(...en);
      dibujar(c);
      c.restore();
    },
    /** Only the part that is seen: the picture is much bigger than the stage. */
    suelo(suelo: Suelo, { x0, y0, x1, y1 }: Recuadro): void {
      const e = suelo.escala(),
        { width, height } = suelo.dibujo,
        sx = Math.max(0, Math.floor((x0 - CAJA.x0) * e)),
        sy = Math.max(0, Math.floor((y0 - CAJA.y0) * e)),
        w = Math.min(width, Math.ceil((x1 - CAJA.x0) * e)) - sx,
        h = Math.min(height, Math.ceil((y1 - CAJA.y0) * e)) - sy,
        q = z / e;
      if (w <= 0 || h <= 0) return;
      c.setTransform(1, 0, 0, 1, ox + Math.round(CAJA.x0 * z), oy + Math.round(CAJA.y0 * z));
      c.drawImage(suelo.dibujo, sx, sy, w, h, sx * q, sy * q, w * q, h * q);
    },
    /** A square of raised ground, over what it hides. False when it is out of the view. */
    tapa(trozos: Trozos, tapa: Tapa, e: number, vista: Recuadro): boolean {
      const [cx, cy] = P((xDe(tapa.celda) + 0.5) * U, (yDe(tapa.celda) + 0.5) * U),
        arriba = cy - tapa.nivel * ESCALON - U;
      if (cx + U < vista.x0 || cx - U > vista.x1 || cy + U < vista.y0 || arriba > vista.y1)
        return false;
      const { img, x, y } = trozos.trozo(tapa);
      c.setTransform(1, 0, 0, 1, ox + Math.round(x * z), oy + Math.round(y * z));
      c.drawImage(img, 0, 0, (img.width * z) / e, (img.height * z) / e);
      return true;
    },
  };
}
