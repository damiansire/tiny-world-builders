/* The buildings and the ships that come from the adventure, as pictures of `public/drawings/`. */
import type { Lienzo } from './pincel';

/** The box of each picture. (0, 0) is where it touches the ground, or the middle of a ship. */
const CAJAS = {
  tesoreria: [-156, -200, 266, 214],
  mercado: [-122, -256, 298, 270],
  baliza: [-110, -242, 220, 257],
  remache: [-132, -92, 270, 150],
  'nave-a': [-168, -86.8, 240, 144.8],
  'nave-b': [-168, -86.8, 240, 144.8],
  capitan: [-168, -86.8, 240, 144.8],
} as const;
export type NombreDeObra = keyof typeof CAJAS;

export interface Obra {
  readonly w: number;
  readonly h: number;
  /** Where its foot is, inside the picture. */
  readonly px: number;
  readonly py: number;
  /** It is a picture that has to load: until then there is nothing to draw. */
  lista(): boolean;
  dibujar(ctx: Lienzo): void;
}

export function cargarObra(id: NombreDeObra): Obra {
  const [x, y, w, h] = CAJAS[id],
    img = new Image();
  img.src = new URL(`drawings/${id}.svg`, document.baseURI).href;
  return {
    w,
    h,
    px: -x,
    py: -y,
    lista: () => img.complete && img.naturalWidth > 0,
    dibujar: (ctx) => ctx.drawImage(img, x, y, w, h),
  };
}
