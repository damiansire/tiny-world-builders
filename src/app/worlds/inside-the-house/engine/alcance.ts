/* What is under the pointer, on the picture of an open house. */
import { limitar } from '../../../drawings/azar';
import { type Caja, D, G, H, PLINTO, altoDe, altoTecho, mitadDe } from './casa';
import { TAMANOS, esVentana, hondoDe } from './catalogo';
import type { Hogar } from './mundo';
import { proyectar } from './proyeccion';
import type { Casa, Cosa } from './tipos';

export const pisoEn = (casa: Casa, y: number): number =>
  limitar(Math.floor((-y - PLINTO) / H), 0, casa.pisos - 1);
export const enLaCasa = (casa: Casa, x: number, y: number): boolean =>
  Math.abs(x) < mitadDe(casa) + G + 10 && y < 12 && y > -(altoDe(casa) + altoTecho(casa));

/** The box of a piece where it is seen: X, its top, and its size. */
export function lugarDe(m: Cosa): Caja {
  const { w, d, h, va } = TAMANOS[m.tipo],
    // How deep it is, and from where to where it goes up.
    [z, y0, y1] = {
      suelo: [m.z, 0, h],
      plana: [m.z, 0, 0],
      pared: [D - 4, m.y - h / 2, m.y + h / 2],
      techo: [m.z + 14, 100, 130],
    }[va];
  // The far edge of a rug goes to the middle of the house: at each side of it, another corner is the last one.
  const esquinas = [-w / 2, w / 2].flatMap((x) => [
      proyectar(m.piso, m.x + x, y0, z),
      proyectar(m.piso, m.x + x, y1, va === 'plana' ? z + d : z),
    ]),
    [xs, ys] = [0, 1].map((k) => esquinas.map((e) => e[k])),
    [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** In the order that they are painted: the windows and the rugs go under everything. */
const orden = (m: Cosa): number =>
  hondoDe(m) + (esVentana(m) ? D : TAMANOS[m.tipo].va === 'plana' ? 2 * D : 0);
/** `aire` is how far from a piece it can still be touched. */
export function loQueHayEn(hogar: Hogar, x: number, y: number, aire: number): Cosa | null {
  /** The one that is seen there. With two at the same depth, the last one is painted over the other. */
  const masCerca = (margen: number): Cosa | undefined =>
    hogar
      .cosas()
      .filter((m) => {
        const r = lugarDe(m);
        return x > r.x - margen && x < r.x + r.w + margen && y > r.y - margen && y < r.y + r.h + margen; // prettier-ignore
      })
      .sort((a, b) => orden(b) - orden(a))
      .at(-1);
  // Something that is only near does not win over what is right there.
  return masCerca(0) ?? masCerca(aire) ?? null;
}
