/* Who moves by themselves, among what stands: a neighbour, the little train and the ships. */
import type { Lienzo } from '../../../drawings/pincel';
import type { Angie } from './angie';
import type { Camara } from './camara';
import { R, celdaDe } from './malla';
import type { Naves } from './naves';
import type { Viva } from './orden';
import type { Recorte } from './recorte';
import { sombra } from './sombras';
import type { Tapar } from './tapar';
import type { Tren } from './tren';
import type { V3 } from './vector';
import type { Volumen } from './volumen';

interface Todo {
  readonly camara: Camara;
  readonly volumen: Volumen;
  readonly recorte: Recorte;
  readonly tapar: Tapar;
  readonly angie: Angie;
  readonly tren: Tren;
  readonly naves: Naves;
}
interface Quien extends Pick<Viva, 'n' | 'h' | 'alto' | 'mas'> {
  pinta(ctx: Lienzo): void;
}
/** A ship higher than this over its house has no shadow. */
const ALTA = 420,
  /** From the middle of somebody to the side of the paper where a hill cuts them. */
  PAPEL = 80;

export function crearVivas({ camara, volumen, recorte, tapar, angie, tren, naves }: Todo) {
  /** Without the part that the hills in front hide. */
  function cortar(ctx: Lienzo, { n, h, pinta }: Quien): void {
    const [x, y, z] = camara.en(n, h + PAPEL / 2),
      r = PAPEL * camara.cam.E;
    recorte.pintar(ctx, { caja: [x - r, y - r, x + r, y + r], h, hondo: z * (R + h) }, pinta);
  }
  return {
    lista(ctx: Lienzo, t: number, dt: number): Viva[] {
      const quienes: readonly Quien[] = [
        { ...angie.en, alto: 60, mas: 8, pinta: (en) => angie.dibujar(en, volumen) },
        ...tren.vagones().map((w) => ({
          n: w.n,
          h: w.h,
          alto: 60,
          mas: 10,
          pinta: (en: Lienzo) => tren.pintar(en, volumen, w),
        })),
        ...[...naves.todas()].map((v) => ({
          n: v.n,
          h: v.h,
          alto: 40,
          mas: 0,
          pinta: (en: Lienzo) => naves.pintar(en, v, t, dt),
        })),
      ];
      return quienes.map((q) => ({
        ...q,
        pintar: () => q.pinta(ctx),
        detras: () => cortar(ctx, q),
      }));
    },
    /** Apart from the others, which stay in the picture of the ground. */
    sombras(ctx: Lienzo): void {
      const cae = (n: V3, h: number, alto: number, pie: number): void => {
        // The one of who is behind a hill would fall on the hill.
        if (!tapar.deLugar(n, celdaDe(n), h)) sombra(ctx, camara, n, h, alto, pie);
      };
      cae(angie.en.n, angie.en.h, 40, 15);
      for (const v of tren.vagones()) cae(v.n, v.h, 24, 17);
      for (const v of naves.todas()) if (v.h - v.suelo < ALTA) cae(v.n, v.suelo, 4, 15);
    },
  };
}
