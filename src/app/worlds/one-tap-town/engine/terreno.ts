/*
 * The picture of the ground, and the one of the rock. When the camera stops at another distance they are painted
 * again at that size, a strip on each frame; until then the old ones are seen, stretched.
 */
import { fotografiar } from '../../../drawings/foto';
import type { Oleada } from './oleada';
import { pintarRoca } from './roca';
import { pintarSuelo, type Caja } from './suelo';
import type { Lienzo } from './tipos';

/** What each picture holds, in the units of the planet. */
export const MARCO: Caja = { x: -1114, y: -480, w: 2228, h: 930 };
const MARCO_DE_ROCA: Caja = { x: -1120, y: 60, w: 2240, h: 880 };
/** Larger than this they would take too much memory, and nobody sees the difference. */
const NITIDEZ = 2,
  NITIDEZ_DE_ROCA = 1.4;
const TIRAS = 24;
/**
 * In seconds. The wave arrives piece by piece: painting the ground for each one would take every frame. After a
 * part that was slow to paint it rests for some times what it took, so the hand never waits for the grass.
 */
const CADA = 0.07,
  DESCANSO = 4;
/** Two parts are painted as one if together they are not much larger than apart. */
const HOLGURA = 1.3;

interface Lamina {
  readonly lienzo: OffscreenCanvas;
  readonly ctx: Lienzo;
  readonly e: number;
}
export type Suelo = ReturnType<typeof crearTerreno>;

export function crearTerreno({ terreno }: Oleada) {
  let hecha: Lamina | null = null,
    /** The next one, and how many strips of it are painted. */
    nueva: (Lamina & { tiras: number }) | null = null,
    roca: { img: ImageBitmap; e: number } | null = null,
    /** Until when it rests. */
    descansa = -1;
  /** The parts that are not as they are painted, the one that waits the longest first. */
  const sucias: Caja[] = [];

  function crearLamina(e: number): Lamina {
    const lienzo = new OffscreenCanvas(Math.ceil(MARCO.w * e), Math.ceil(MARCO.h * e)),
      ctx = lienzo.getContext('2d') as unknown as Lienzo;
    ctx.setTransform(e, 0, 0, e, -MARCO.x * e, -MARCO.y * e);
    return { lienzo, ctx, e };
  }
  function soltar(l: Lamina | null): void {
    if (l) l.lienzo.width = l.lienzo.height = 0;
  }
  /** On whole pixels: with half a pixel, the edge of what is painted again would be seen. */
  function pintar({ ctx, e }: Lamina, { x, y, w, h }: Caja): void {
    const a = Math.floor((x - MARCO.x) * e),
      b = Math.floor((y - MARCO.y) * e),
      ancho = Math.ceil((x + w - MARCO.x) * e) - a,
      alto = Math.ceil((y + h - MARCO.y) * e) - b;
    pintarSuelo(ctx, terreno, {
      x: MARCO.x + a / e,
      y: MARCO.y + b / e,
      w: ancho / e,
      h: alto / e,
    });
  }
  function pintarLaRoca(E: number): void {
    const { x, y, w, h } = MARCO_DE_ROCA,
      e = Math.min(E, NITIDEZ_DE_ROCA);
    if (roca?.e === e) return;
    roca?.img.close();
    const img = fotografiar(w * e, h * e, (g) => {
      g.setTransform(e, 0, 0, e, -x * e, -y * e);
      pintarRoca(g, terreno.lazos[0][0]);
    });
    roca = { img, e };
  }
  function tira(l: Lamina & { tiras: number }): void {
    const h = MARCO.h / TIRAS;
    pintar(l, { ...MARCO, y: MARCO.y + h * l.tiras++, h });
  }

  return {
    hecha: () => hecha!,
    /** The camera stopped: from now on, this many pixels for each unit. */
    afinar(E: number): void {
      const e = Math.min(E, NITIDEZ);
      if ((nueva ?? hecha)?.e === e) return;
      soltar(nueva);
      nueva = null;
      pintarLaRoca(E);
      if (hecha?.e === e) return;
      nueva = { ...crearLamina(e), tiras: 0 };
      if (hecha) return;
      // The first time there is nothing to show meanwhile. And all at once is less work than in strips.
      pintar(nueva, MARCO);
      hecha = nueva;
      nueva = null;
    },
    /** That part is not as it is painted. */
    ensuciar(caja: Caja): void {
      for (;;) {
        const k = sucias.findIndex((s) => area(juntar(s, caja)) < (area(s) + area(caja)) * HOLGURA);
        if (k < 0) break;
        caja = juntar(sucias[k], caja);
        sucias.splice(k, 1);
      }
      sucias.push(caja);
    },
    /** Once in each frame. It gives the part that is new, if there is any. */
    avanzar(t: number, laManoEspera: boolean): Caja | null {
      if (!hecha) return null;
      let nuevo: Caja | null = null;
      if (sucias.length && t >= descansa) {
        const empieza = performance.now();
        nuevo = sucias.shift()!;
        pintar(hecha, nuevo);
        // The strips that were already painted, too.
        if (nueva) pintar(nueva, nuevo);
        descansa = t + Math.max(CADA, ((performance.now() - empieza) / 1000) * DESCANSO);
      } else if (nueva && laManoEspera) {
        tira(nueva);
        if (nueva.tiras === TIRAS) {
          soltar(hecha);
          hecha = nueva;
          nueva = null;
          nuevo = MARCO;
        }
      }
      return nuevo;
    },
    ocupado: () => !!nueva || sucias.length > 0,
    estamparRoca(ctx: Lienzo): void {
      const { x, y, w, h } = MARCO_DE_ROCA;
      if (roca) ctx.drawImage(roca.img, x, y, w, h);
    },
    estampar(ctx: Lienzo, sube = 0): void {
      if (!hecha) return;
      const { lienzo, e } = hecha;
      ctx.drawImage(lienzo, MARCO.x, MARCO.y - sube, lienzo.width / e, lienzo.height / e);
    },
    destruir(): void {
      soltar(hecha);
      soltar(nueva);
      roca?.img.close();
    },
  };
}
const area = ({ w, h }: Caja): number => w * h;
function juntar(a: Caja, b: Caja): Caja {
  const x = Math.min(a.x, b.x),
    y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}
