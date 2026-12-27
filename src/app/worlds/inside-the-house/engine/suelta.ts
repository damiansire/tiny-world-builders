/* A piece out of the picture of its room: in the hand, falling, or under the pointer. */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { lugarDe } from './alcance';
import { cielorraso } from './casa';
import { esVentana } from './catalogo';
import type { Capas } from './cuarto/pintar';
import { conSol, giroDe } from './derivar';
import type { Hogar } from './mundo';
import type { Aspecto } from './muebles/piezas';
import { pintarPieza } from './muebles/pintar';
import type { Cosa, Lienzo, Mueble, Punto } from './tipos';
import { lienzo, soltar } from './trazos';

/** Around the box of a piece, for what goes out of it. */
const AIRE = 34,
  ARRIBA = 26;
const BORDE = 3.2;

export interface ComoVa {
  /** Where its foot goes, when it is not in its place. */
  readonly en?: Punto;
  /** How high over its place. */
  readonly alza?: number;
  /** 1 is as it is, less is squashed. */
  readonly estira?: number;
  /** The color of the line around it. */
  readonly borde?: string;
  readonly alfa?: number;
}
export type Suelta = ReturnType<typeof crearSuelta>;

export function crearSuelta() {
  // Two sheets that only grow: a canvas for each frame would be thrown away each time.
  const hojas = [lienzo(1, 1), lienzo(1, 1)] as const;
  function limpia(k: 0 | 1, w: number, h: number): Lienzo {
    const hoja = hojas[k],
      ctx = hoja.getContext('2d')!;
    if (hoja.width < w || hoja.height < h) {
      hoja.width = Math.max(w, hoja.width);
      hoja.height = Math.max(h, hoja.height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, hoja.width, hoja.height);
    return ctx;
  }

  return {
    /** `q` is how many pixels of the screen there are for each unit. */
    dibujar(ctx: Lienzo, m: Cosa, hogar: Hogar, capas: Capas, q: number, como: ComoVa): void {
      const { en, alza = 0, estira = 1, borde, alfa = 1 } = como,
        r = lugarDe(m),
        nitidez = Math.min(3, q);
      const x = r.x - AIRE,
        y = r.y - AIRE - ARRIBA,
        w = r.w + 2 * AIRE,
        h = r.h + 2 * AIRE + ARRIBA + 14,
        W = Math.ceil(w * nitidez),
        A = Math.ceil(h * nitidez);
      const c = limpia(0, W, A);
      c.setTransform(nitidez, 0, 0, nitidez, -x * nitidez, -y * nitidez);
      pintarPieza(c, m, aspectoEn(hogar, m));
      if (!esVentana(m)) {
        // The light of the place where it is.
        const sombra = limitar(capas.sombraEn(r.x + r.w / 2, r.y + r.h / 2) * 0.8, 0, 0.55);
        tapar(c, `rgba(58,26,84,${sombra})`, 'source-atop', W, A);
      }
      const medio = r.x + r.w / 2,
        pie = r.y + r.h;
      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.translate(...(en ?? ([medio, pie - alza] as const)));
      ctx.scale(2 - estira, estira);
      ctx.translate(-medio, -pie);
      if (borde) {
        const s = limpia(1, W, A);
        s.drawImage(hojas[0], 0, 0);
        tapar(s, borde, 'source-in', W, A);
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * TAU;
          ctx.drawImage(
            hojas[1],
            0,
            0,
            W,
            A,
            x + Math.cos(a) * BORDE,
            y + Math.sin(a) * BORDE,
            w,
            h,
          );
        }
      }
      ctx.drawImage(hojas[0], 0, 0, W, A, x, y, w, h);
      ctx.restore();
    },
    soltar: () => soltar(...hojas),
  };
}
function tapar(
  c: Lienzo,
  color: string,
  modo: GlobalCompositeOperation,
  w: number,
  h: number,
): void {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = modo;
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
}
/** How it would look if it stayed there: the same rules of the world, for a piece that is not in it yet. */
function aspectoEn(hogar: Hogar, m: Cosa): Aspecto {
  const casa = hogar.casa(),
    mueble = m as Cosa<Mueble>;
  return {
    estilo: casa.estilo,
    giro: m.tipo === 'silla' ? giroDe(m, hogar.suyos()) : 'frente',
    flor: m.tipo === 'planta' && conSol([mueble], hogar.charcos()).has(m.id),
    puesta: hogar.nombres()[m.piso] === 'cocina',
    cielo: cielorraso(casa, m.piso, m.x),
  };
}
