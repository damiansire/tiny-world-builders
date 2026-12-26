/* The camera: which part of the planet is seen, and how big. */
import { limitar } from '../../../drawings/azar';
import type { Punto } from './tipos';

/** A screen narrower than this is a phone: the whole planet would be too small to be touched. */
const ANGOSTA = 700;
/** How close it can get, and how far, compared with the planet seen whole. */
const CERCA = 3,
  LEJOS = 0.62;
/** How far the middle of the screen can go: the planet never gets lost. */
const HASTA_X = 1000,
  HASTA_ARRIBA = -420,
  HASTA_ABAJO = 640;

export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara() {
  const cam = {
    /** The place of the planet in the middle of the screen, and the pixels of each unit. */
    x: 0,
    y: 0,
    z: 1,
    W: 0,
    H: 0,
    dpr: 1,
    /** It changes each time that anything of this does. */
    ver: 0,
  };
  let entera = 1;
  const acomodar = (): void => {
    cam.z = limitar(cam.z, entera * LEJOS, CERCA);
    cam.x = limitar(cam.x, -HASTA_X, HASTA_X);
    cam.y = limitar(cam.y, HASTA_ARRIBA, HASTA_ABAJO);
    cam.ver++;
  };
  const aMundo = (sx: number, sy: number): Punto => [
    (sx - cam.W / 2) / cam.z + cam.x,
    (sy - cam.H / 2) / cam.z + cam.y,
  ];

  return {
    cam,
    aMundo,
    aPantalla: ([x, y]: Punto): Punto => [
      (x - cam.x) * cam.z + cam.W / 2,
      (y - cam.y) * cam.z + cam.H / 2,
    ],
    /** The screen changed. If the planet was seen whole, it still is. */
    medir(W: number, H: number, dpr: number): void {
      const primera = !cam.W,
        antes = entera;
      entera = Math.min(W / 2300, H / 1010);
      Object.assign(cam, { W, H, dpr });
      if (primera) {
        const angosta = W < ANGOSTA;
        cam.z = angosta ? Math.max(entera, Math.min(0.68, H / 1040)) : entera;
        cam.x = angosta ? 74 : 6;
        cam.y = angosta ? 10 : -2;
      } else if (cam.z === antes) cam.z = entera;
      acomodar();
    },
    /** In pixels: what was under the hand goes with it. */
    mover(dx: number, dy: number): void {
      cam.x -= dx / cam.z;
      cam.y -= dy / cam.z;
      acomodar();
    },
    /** `f` times closer. What is under (sx, sy) stays there. */
    acercar(f: number, sx: number, sy: number): void {
      const [X, Y] = aMundo(sx, sy);
      cam.z = limitar(cam.z * f, entera * LEJOS, CERCA);
      cam.x = X - (sx - cam.W / 2) / cam.z;
      cam.y = Y - (sy - cam.H / 2) / cam.z;
      acomodar();
    },
  };
}
