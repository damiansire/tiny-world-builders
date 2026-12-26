/* The camera: where it is, where it was asked to go, and the sizes of the zoom where every picture is sharp. */
import { limitar } from '../../../drawings/azar';
import type { Punto } from './iso';
import type { Recuadro } from './suelo';

/** The zooms that the wheel stops at, for a wide stage and for a phone. */
const PASOS = [0.62, 0.8, 1, 1.28, 1.64, 2.1],
  PASOS_DE_CEL = [0.58, 0.78, 1, 1.35, 1.8];
/** How far from the middle the view can go, in units of the drawing. */
const LIMITE_X = 1210,
  LIMITE_ARRIBA = -520,
  LIMITE_ABAJO = 620;
/** For how long it has to be still before the pictures of a new size are made. */
const SE_ASIENTA = 0.12;
export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara(quieto: () => boolean) {
  /** x and y are the point of the drawing in the middle of the stage, and z the pixels for each unit. */
  const cam = { x: 0, y: 0, z: 1, W: 0, H: 0, dpr: 1 },
    meta = { x: 0, y: 0, z: 1 };
  let niveles: readonly number[] = [1],
    base = 1,
    /** A point of the drawing that has to stay under a pixel while the zoom changes. */
    foco: { readonly en: Punto; readonly px: number; readonly py: number } | null = null,
    /** The size of the pictures, in pixels of the screen. */
    escala = 1,
    parada = 0;

  const aDibujo = (px: number, py: number): Punto => [
    (px - cam.W / 2) / cam.z + cam.x,
    (py - cam.H / 2) / cam.z + cam.y,
  ];
  const aPantalla = ([x, y]: Punto): Punto => [
    cam.W / 2 + (x - cam.x) * cam.z,
    cam.H / 2 + (y - cam.y) * cam.z,
  ];
  function contener(): void {
    // Going away, the edges come in little by little: at once, the view would jump.
    const z = Math.max(cam.z, meta.z),
      mx = Math.max(0, LIMITE_X - cam.W / 2 / z),
      arriba = LIMITE_ARRIBA + cam.H / 2 / z,
      abajo = LIMITE_ABAJO - cam.H / 2 / z;
    meta.x = limitar(meta.x, -mx, mx);
    // When the whole planet fits, it stays in the middle.
    meta.y = arriba > abajo ? (arriba + abajo) / 2 : limitar(meta.y, arriba, abajo);
  }
  const enRango = (z: number): number => limitar(z, niveles[0], niveles.at(-1)!);
  function sinEspera(): void {
    contener();
    cam.x = meta.x;
    cam.y = meta.y;
  }
  /** The pixel of the focus goes with the view, or the zoom that is not over would take it back. */
  function correrFoco(dx: number, dy: number): void {
    if (foco) foco = { en: foco.en, px: foco.px + dx, py: foco.py + dy };
  }
  /** Puts the point of the focus under its pixel, at the zoom of now. */
  function seguirFoco(): void {
    if (!foco) return;
    meta.x = foco.en[0] - (foco.px - cam.W / 2) / cam.z;
    meta.y = foco.en[1] - (foco.py - cam.H / 2) / cam.z;
  }

  return {
    cam,
    aDibujo,
    aPantalla,
    escala: () => escala,
    /** The farthest from the middle that the view goes, in pixels: at the biggest zoom. */
    alcance(): Punto {
      const z = niveles.at(-1)!;
      return [LIMITE_X * z - cam.W / 2, Math.max(-LIMITE_ARRIBA, LIMITE_ABAJO) * z - cam.H / 2];
    },
    /** What is seen, in units of the drawing. */
    vista(): Recuadro {
      const [x0, y0] = aDibujo(0, 0),
        [x1, y1] = aDibujo(cam.W, cam.H);
      return { x0, y0, x1, y1 };
    },
    /** The stage has another size. Who had come closer is still as close. */
    medir(W: number, H: number, dpr: number): void {
      const primera = !cam.W,
        cerca = meta.z / base,
        ancha = W > 900;
      base = ancha ? limitar(Math.min(W / 1980, H / 950), 0.8, 1.5) : limitar(W / 560, 0.6, 0.8);
      niveles = (ancha ? PASOS : PASOS_DE_CEL).map((f) => f * base);
      Object.assign(cam, { W, H, dpr });
      if (primera) [meta.x, meta.y] = ancha ? [0, 18] : [-20, 40];
      cam.z = meta.z = primera ? base : enRango(cerca * base);
      foco = null;
      sinEspera();
      // While somebody pulls the edge of the window, the pictures of before are stretched.
      if (primera) escala = cam.z * dpr;
      parada = 0;
    },
    /** The hand has the view: it goes with it, right now. */
    arrastrar(dx: number, dy: number): void {
      meta.x = cam.x - dx / cam.z;
      meta.y = cam.y - dy / cam.z;
      correrFoco(dx, dy);
      sinEspera();
    },
    /** It goes there little by little. */
    empujar(dx: number, dy: number): void {
      meta.x += dx / cam.z;
      meta.y += dy / cam.z;
      correrFoco(-dx, -dy);
      contener();
    },
    /** One step closer or farther, around a pixel. */
    paso(cuantos: number, px: number, py: number): void {
      let k = 0;
      niveles.forEach((n, q) => {
        if (Math.abs(n - meta.z) < Math.abs(niveles[k] - meta.z)) k = q;
      });
      meta.z = niveles[limitar(k + cuantos, 0, niveles.length - 1)];
      foco = { en: aDibujo(px, py), px, py };
      // What an arrow still had to move is not lost.
      correrFoco((cam.x - meta.x) * cam.z, (cam.y - meta.y) * cam.z);
    },
    /** Two fingers: `f` times closer, around a pixel. */
    pellizcar(f: number, px: number, py: number): void {
      foco = { en: aDibujo(px, py), px, py };
      cam.z = meta.z = enRango(cam.z * f);
      seguirFoco();
      foco = null;
      sinEspera();
      // The pictures of a new size wait for the fingers.
      parada = 0;
    },
    /** Moves towards where it was asked to go. True while it has not arrived. */
    avanzar(dt: number): boolean {
      const q = quieto() ? 1 : 1 - Math.exp(-dt * 14),
        // What is left to move, in pixels: the zoom does not change it.
        rx = (cam.x - meta.x) * cam.z,
        ry = (cam.y - meta.y) * cam.z,
        resto = Math.hypot(rx, ry) < 0.05 ? 0 : 1 - q;
      let mueve = rx !== 0 || ry !== 0;
      if (cam.z !== meta.z) {
        cam.z += (meta.z - cam.z) * q;
        if (Math.abs(meta.z - cam.z) <= cam.z * 0.0006) cam.z = meta.z;
        seguirFoco();
        contener();
        mueve = true;
      } else foco = null;
      cam.x = meta.x + (rx * resto) / cam.z;
      cam.y = meta.y + (ry * resto) / cam.z;
      parada = mueve ? 0 : parada + dt;
      return mueve;
    },
    /** It has been still for a moment at another size: true once, when the pictures have to be made again. */
    asentar(): boolean {
      if (parada < SE_ASIENTA || escala === cam.z * cam.dpr) return false;
      escala = cam.z * cam.dpr;
      return true;
    },
  };
}
