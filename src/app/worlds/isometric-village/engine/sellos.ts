/*
 * What stands still is drawn once for each size of the zoom and stamped many times. Drawing all of it takes
 * longer than a frame, so while a size is being made the pictures of another one are stretched.
 */
import { fotografiar } from '../../../drawings/foto';
import type { Dibujo } from './cosa';

export interface Sello {
  readonly img: ImageBitmap;
  /** Where its foot is, in whole pixels of the picture. */
  readonly px: number;
  readonly py: number;
  /** How many pixels there are for each unit. */
  readonly e: number;
}
interface Guardado extends Sello {
  /** The frame in which it was stamped for the last time. */
  visto: number;
}
/** For how long pictures can be drawn in one frame. The graphics card of a phone needs some three times as much. */
const PRESUPUESTO_MS = 3;
/** How many pixels are kept, with four bytes in each one, besides the ones that are being seen. */
const CABEN = 32e6;
export type Sellos = ReturnType<typeof crearSellos>;

export function crearSellos() {
  /** The last size of the map is the last one used. */
  const porTamano = new Map<number, Map<string, Guardado>>();
  let e = 1,
    queda = PRESUPUESTO_MS,
    faltan = false,
    cuadro = 0,
    pixeles = 0;
  function soltar(sellos: Map<string, Guardado>, id: string): void {
    const s = sellos.get(id);
    if (!s) return;
    pixeles -= s.img.width * s.img.height;
    s.img.close();
    sellos.delete(id);
  }
  /** What was not seen for longest goes first. Close up, one house has as many pixels as a small stage. */
  function hacerLugar(): void {
    if (pixeles <= CABEN) return;
    const viejos = [...porTamano.values()]
      .flatMap((sellos) => [...sellos].map(([id, s]) => ({ sellos, id, visto: s.visto })))
      .filter(({ visto }) => visto < cuadro)
      .sort((a, b) => a.visto - b.visto);
    for (const { sellos, id } of viejos) {
      if (pixeles <= CABEN) break;
      soltar(sellos, id);
    }
    for (const [tamano, sellos] of porTamano)
      if (!sellos.size && tamano !== e) porTamano.delete(tamano);
  }
  const estirado = (id: string): Guardado | undefined => {
    for (const sellos of [...porTamano.values()].reverse()) {
      const s = sellos.get(id);
      if (s) return s;
    }
    return undefined;
  };
  return {
    /** From now on, `nueva` pixels for each unit. */
    escala(nueva: number): void {
      e = nueva;
      const suyos = porTamano.get(e) ?? new Map<string, Guardado>();
      porTamano.delete(e);
      porTamano.set(e, suyos);
    },
    /** Once in each frame. */
    empezar(): void {
      hacerLugar();
      cuadro++;
      queda = PRESUPUESTO_MS;
      faltan = false;
    },
    /** Something was stamped stretched: the next frame goes on. */
    faltan: () => faltan,
    sello({ id, caja: [lado, arriba, abajo], dibujar }: Dibujo): Sello {
      const sellos = porTamano.get(e)!,
        hecho = sellos.get(id) ?? (queda <= 0 ? estirado(id) : undefined);
      if (hecho) {
        hecho.visto = cuadro;
        if (hecho.e !== e) faltan = true;
        return hecho;
      }
      const empezo = performance.now(),
        px = Math.round(lado * e),
        py = Math.round(arriba * e);
      const img = fotografiar(lado * 2 * e, (arriba + abajo) * e, (c) => {
        c.setTransform(e, 0, 0, e, px, py);
        dibujar(c);
      });
      const nuevo = { img, px, py, e, visto: cuadro };
      sellos.set(id, nuevo);
      pixeles += img.width * img.height;
      queda -= performance.now() - empezo;
      return nuevo;
    },
    /** A picture that was waiting for something to load is drawn again. */
    olvidar(id: string): void {
      for (const sellos of porTamano.values()) soltar(sellos, id);
    },
    vaciar(): void {
      for (const sellos of porTamano.values())
        for (const id of [...sellos.keys()]) soltar(sellos, id);
      porTamano.clear();
    },
  };
}
