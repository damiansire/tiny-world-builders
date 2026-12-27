/* What the hand would do at a point of the open house: what is under it, and how that is shown before it is done. */
import { TEXTS } from '../texts';
import { enLaCasa, loQueHayEn } from './alcance';
import { esLuz, esVentana } from './catalogo';
import type { Muestra } from './en-mano';
import type { NombreDeHerramienta } from './herramientas';
import { tomarNueva } from './llevar';
import type { Hogar, Mundo } from './mundo';
import { derriboEn, obraEn } from './obras';
import type { Cosa, Punto, Tipo } from './tipos';

/** With what: the tool, and the piece that would be put by touching a room, or `''`. */
export interface Con {
  readonly cual: NombreDeHerramienta;
  readonly nueva: Tipo | '';
  /** How close the camera is. */
  readonly z: number;
}
export interface Senal {
  readonly cursor: string;
  readonly que: Partial<Muestra>;
  readonly rotulo: readonly [texto: string, mal?: boolean] | null;
}

export const bajoLaMano = (h: Hogar, [x, y]: Punto, { z }: Con): Cosa | null =>
  loQueHayEn(h, x, y, 4 / z);

/** A lamp with the lamps, a window with the windows; and with the furniture, anything. */
export function sePuedeTomar(m: Cosa, { cual, nueva }: Con): boolean {
  switch (cual) {
    case 'mueble':
      return !nueva;
    case 'luz':
      return esLuz(m);
    case 'ventana':
      return esVentana(m);
    default:
      return false;
  }
}

export function senalar(mundo: Mundo, h: Hogar, p: Punto, con: Con): Senal {
  const { cual, nueva } = con,
    obra = cual === 'cuarto' ? obraEn(h, ...p) : null;
  if (obra) {
    const rotulo = obra.no ? ([TEXTS.no[obra.no], true] as const) : ([TEXTS.does[obra.que]] as const); // prettier-ignore
    return { cursor: 'pointer', que: { obra }, rotulo };
  }
  if (!enLaCasa(h.casa(), ...p)) return { cursor: 'pointer', que: {}, rotulo: null };
  const m = bajoLaMano(h, p, con);
  if (cual === 'borrar') {
    if (m) return { cursor: 'pointer', que: { senalada: { m, mal: true } }, rotulo: [TEXTS.does.sacar] }; // prettier-ignore
    const derribo = derriboEn(h, ...p);
    if (derribo && !derribo.no) return { cursor: 'pointer', que: {}, rotulo: [TEXTS.takes[derribo.que]] }; // prettier-ignore
  } else if (m && sePuedeTomar(m, con)) {
    return { cursor: 'grab', que: { senalada: { m, mal: false } }, rotulo: null };
  } else if (nueva) {
    const { q, no } = tomarNueva(mundo, h, nueva, p, 0).va;
    return {
      cursor: 'pointer',
      que: { fantasma: { q, no } },
      rotulo: no ? [TEXTS.no[no], true] : [TEXTS.things[nueva]],
    };
  }
  return { cursor: 'default', que: {}, rotulo: null };
}
