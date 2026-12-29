/*
 * What does not move while the eye is still. Each piece of land is painted once and kept, and then only its picture is
 * laid: while somebody builds the view waits, and what the hand does not touch is the same in every frame.
 */
import type { Camara } from './camara';
import type { Mancha } from './platos';
import type { Lazo, Lienzo } from './tipos';
import type { Trazos } from './trazos';

/** What a piece takes on the canvas, in whole pixels. */
interface Cuadro {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
interface Foto {
  /** With what it was painted: while all of it is the same, so is the picture. */
  de: readonly unknown[];
  /** Since which frame it is like that, or when it may be tried again, and the last one that needed it. */
  desde: number;
  usada: number;
  /** Null until it is taken. Of what is out of the screen there is a place, and no picture. */
  sitio: Cuadro | null;
  img: HTMLCanvasElement | null;
}
/** Where a piece is seen: its lines at the lowest and the highest height, and what goes out of them. */
interface Lugar {
  readonly lazos: readonly Lazo[];
  readonly alturas: readonly [number, number];
  /** The horizon takes away what is past it. */
  readonly corta: boolean;
  readonly manchas?: () => readonly Mancha[];
}
/** In frames: what has not been the same for so long may change again in the next one. */
const ESPERA = 3;
/** How many are taken in a frame: each one is another canvas to go to. The rest is painted meanwhile. */
const POR_CUADRO = 2;
/** In frames, how long one that nobody needs is kept. */
const OLVIDO = 30;
/** The eye that moves less than this, in thousandths of a pixel or of a unit, is still. */
const NADA = 1e-6;
/** All of them together, for each pixel of the canvas: with more, the memory is worth more than the time. */
const TOPE = 4;
/** Out of its line, in units: the edges of a piece, the foot of its slope and the grass that hangs. */
const SOBRA = 20;
export type Quietas = ReturnType<typeof crearQuietas>;

export function crearQuietas({ cam, P, ver, deEsteLado }: Camara, { contorno }: Trazos) {
  const fotos = new Map<string, Foto>();
  let ojo: readonly number[] = [],
    cuadro = 0,
    /** The frame since which the eye is there. */
    quieta = 0,
    quedan = 0,
    ocupan = 0;

  function soltar(f: Foto): void {
    if (f.img) {
      ocupan -= f.img.width * f.img.height;
      f.img.width = 0;
    }
    f.img = f.sitio = null;
  }
  function vaciar(): void {
    for (const f of fotos.values()) soltar(f);
    fotos.clear();
  }
  /** A box around the same lines that are going to be painted, cut by the horizon as they are. */
  function cajaDe({ lazos, alturas, corta, manchas }: Lugar): Cuadro {
    let [x0, y0, x1, y1] = [cam.W, cam.H, 0, 0];
    /** `r` pixels around a place of the canvas. */
    function entra(x: number, y: number, r: number): void {
      x0 = Math.min(x0, x - r);
      x1 = Math.max(x1, x + r);
      y0 = Math.min(y0, y - r);
      y1 = Math.max(y1, y + r);
    }
    // Whole too: the slopes go on for a bit after the horizon.
    for (const l of lazos)
      for (const h of alturas)
        for (const cortada of corta ? [true, false] : [false]) {
          const { n, X, Y, K } = contorno(l, h, cortada);
          for (let i = 0; i < n; i++) entra(X[i], Y[i], SOBRA * K[i] + 1);
        }
    for (const { p, alto, r } of manchas?.() ?? []) {
      ver(p, alto);
      if (deEsteLado()) entra(P.x, P.y, r * P.k + 1);
    }
    const x = Math.max(0, Math.floor(x0)),
      y = Math.max(0, Math.floor(y0));
    return {
      x,
      y,
      w: Math.max(0, Math.min(cam.W, Math.ceil(x1)) - x),
      h: Math.max(0, Math.min(cam.H, Math.ceil(y1)) - y),
    };
  }
  function sacar(f: Foto, sitio: Cuadro, pintar: (c: Lienzo) => void): void {
    f.sitio = sitio;
    if (!sitio.w || !sitio.h) return;
    const img = document.createElement('canvas');
    img.width = sitio.w;
    img.height = sitio.h;
    ocupan += sitio.w * sitio.h;
    const c = img.getContext('2d')!;
    c.translate(-sitio.x, -sitio.y);
    pintar(c);
    f.img = img;
  }

  return {
    /** Whether the eye has been there for some frames. If not, all is painted, and there is nothing to ask. */
    sirven: (): boolean => cuadro - quieta >= ESPERA,
    /** Once in each frame, before anything is painted. */
    mirar(): void {
      const { u, f, alto, cab, foco, cx, cy, W, H } = cam,
        ahora = [...u, ...f, cab, ...[alto, foco, cx, cy, W, H].map((v) => v / 1000)];
      cuadro++;
      quedan = POR_CUADRO;
      if (ojo.length && ahora.every((v, i) => Math.abs(v - ojo[i]) < NADA)) {
        for (const [k, q] of fotos)
          if (cuadro - q.usada > OLVIDO) {
            soltar(q);
            fotos.delete(k);
          }
        return;
      }
      ojo = ahora;
      quieta = cuadro;
      if (fotos.size) vaciar();
    },
    /**
     * Paints a piece, or lays its picture. `de` is all that it is painted with, besides the eye, or null while some of
     * it moves. Without a `lugar`, it takes the whole canvas.
     */
    pintar(
      c: Lienzo,
      clave: string,
      de: readonly unknown[] | null,
      lugar: Lugar | null,
      pintar: (c: Lienzo) => void,
    ): void {
      let f = fotos.get(clave);
      if (!de || !f || de.length !== f.de.length || de.some((v, i) => v !== f!.de[i])) {
        if (f) soltar(f);
        f = { de: de ?? [], desde: de ? cuadro : Infinity, usada: cuadro, sitio: null, img: null };
        fotos.set(clave, f);
      }
      f.usada = cuadro;
      if (!f.sitio && quedan && cuadro - f.desde >= ESPERA) {
        const sitio = lugar ? cajaDe(lugar) : { x: 0, y: 0, w: cam.W, h: cam.H };
        // There may be room later, when others go.
        if (ocupan + sitio.w * sitio.h > TOPE * cam.W * cam.H) f.desde = cuadro + OLVIDO;
        else {
          quedan--;
          sacar(f, sitio, pintar);
        }
      }
      if (!f.sitio) pintar(c);
      else if (f.img) c.drawImage(f.img, f.sitio.x, f.sitio.y);
    },
    vaciar,
  };
}
