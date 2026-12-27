/* Who lives there, with the light of the place where it is: painted aside, darkened, and put in the room. */
import { limitar } from '../../../../drawings/azar';
import { D, ESCALERA, H } from '../casa';
import { type Capas, vaDelante } from '../cuarto/pintar';
import type { Hogar } from '../mundo';
import { type Pincel, enPiso, esc } from '../proyeccion';
import type { Lienzo } from '../tipos';
import { elipse, lienzo, soltar } from '../trazos';
import { pintarDormido } from './dormir';
import { HACE, pintarNave } from './hacer';
import { type Vecino, haciendo } from './vecino';

/** The picture where it is painted: its side, and where its floor is. */
const LADO = 150,
  PIE = 118;
/** On an armchair, it is this high and this deep in it. */
const ASIENTO = 14,
  HUNDIDO = 12;
const LEJOS = 900;

export type DibujaVecinos = ReturnType<typeof crearDibujoDeVecinos>;

export function crearDibujoDeVecinos() {
  const taller = lienzo(1, 1),
    c = taller.getContext('2d')!;

  function pintar(v: Vecino, t: number, q: number): void {
    const e = limitar(q, 0.6, 3),
      px = Math.ceil(LADO * e),
      hace = haciendo(v);
    // A new size also erases it.
    taller.width = taller.height = px;
    c.setTransform(e, 0, 0, e, (LADO / 2) * e, PIE * e);
    if (hace && hace !== 'duerme') return HACE[hace](c, v, t, v.tarea!.mira);
    c.translate(0, -24);
    c.rotate(v.rapidez * 0.16);
    c.translate(0, 24);
    pintarNave(c, v, t, { fuego: Math.abs(v.rapidez) * 0.2 + (v.altura === null ? 0 : 0.12) });
  }
  function poner(ctx: Lienzo, w: Pincel, v: Vecino, Y: number, Z: number, capas: Capas): void {
    const [x, y] = w.P(v.x, Y, Z),
      s = esc(Z);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = `rgba(58,26,84,${limitar(capas.sombraEn(x, y - 40 * s) * 0.92, 0, 0.66)})`;
    c.fillRect(0, 0, taller.width, taller.height);
    if (!Y) elipse(ctx, ...w.P(v.x, 0, Z), 21 * s, 6 * s, 'rgba(48,20,62,.38)');
    ctx.drawImage(taller, x - (LADO / 2) * s, y - PIE * s, LADO * s, LADO * s);
  }

  return {
    /** `q` is how many pixels of the screen there are for each unit. */
    dibujar(ctx: Lienzo, v: Vecino, hogar: Hogar, capas: Capas, t: number, q: number): void {
      const hace = haciendo(v),
        casa = hogar.casa();
      if (hace === 'duerme') {
        const cama = hogar.suyos().find((m) => m.id === v.tarea!.de);
        if (cama) pintarDormido(ctx, cama, casa.estilo, v.cual, t);
        return;
      }
      pintar(v, t, q);
      ctx.save();
      const alto = (v.altura ?? 0) * H;
      if (alto < H * 0.9) {
        const w = enPiso(ctx, v.piso);
        w.recortar(casa);
        if (hace === 'descansa') poner(ctx, w, v, ASIENTO, v.z + HUNDIDO, capas);
        else poner(ctx, w, v, v.altura === null ? 0 : alto + 8, v.z, capas);
      } else {
        // It comes out of the hole of the floor above: what is under that floor is not seen.
        const w = enPiso(ctx, v.piso + 1),
          [, borde] = w.P(0, 0, D - ESCALERA.fondo);
        ctx.beginPath();
        ctx.rect(-LEJOS, borde - LEJOS, 2 * LEJOS, LEJOS);
        ctx.clip();
        poner(ctx, w, v, alto - H, v.z, capas);
      }
      ctx.restore();
    },
    soltar: () => soltar(taller),
  };
}
/** On a piece that is at the front, it goes over it and not behind. */
export function vaEncima(v: Vecino, hogar: Hogar): boolean {
  const hace = haciendo(v);
  if (hace !== 'descansa' && hace !== 'duerme') return false;
  const mueble = hogar.suyos().find((m) => m.id === v.tarea!.de);
  return !!mueble && vaDelante(mueble);
}
