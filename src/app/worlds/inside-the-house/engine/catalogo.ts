/* What can be put in a house: how much each piece takes, and where it goes. */
import { D } from './casa';
import type { Cosa, Luz, Mueble, Pies, Punto, Tipo, Ventana } from './tipos';

export interface Tamano {
  readonly w: number;
  /** How deep it is. What hangs has none. */
  readonly d: number;
  readonly h: number;
  /** `plana` is a rug: it goes under the others. */
  readonly va: 'suelo' | 'plana' | 'pared' | 'techo';
}
export const TAMANOS: Readonly<Record<Tipo, Tamano>> = {
  cama: { w: 116, d: 56, h: 62, va: 'suelo' },
  mesa: { w: 88, d: 42, h: 42, va: 'suelo' },
  silla: { w: 30, d: 28, h: 54, va: 'suelo' },
  cocina: { w: 78, d: 44, h: 64, va: 'suelo' },
  estante: { w: 74, d: 26, h: 112, va: 'suelo' },
  planta: { w: 34, d: 30, h: 74, va: 'suelo' },
  alfombra: { w: 164, d: 78, h: 0, va: 'plana' },
  sillon: { w: 66, d: 46, h: 60, va: 'suelo' },
  escritorio: { w: 92, d: 40, h: 46, va: 'suelo' },
  cofre: { w: 58, d: 34, h: 40, va: 'suelo' },
  banco: { w: 112, d: 42, h: 46, va: 'suelo' },
  reloj: { w: 34, d: 24, h: 116, va: 'suelo' },
  helecho: { w: 44, d: 0, h: 62, va: 'techo' },
  repisa: { w: 70, d: 0, h: 36, va: 'pared' },
  cuadro: { w: 46, d: 0, h: 38, va: 'pared' },
  colgante: { w: 40, d: 0, h: 30, va: 'techo' },
  pie: { w: 32, d: 28, h: 104, va: 'suelo' },
  farol: { w: 22, d: 0, h: 34, va: 'pared' },
  guirnalda: { w: 230, d: 0, h: 26, va: 'pared' },
  arco: { w: 56, d: 0, h: 66, va: 'pared' },
  redonda: { w: 54, d: 0, h: 54, va: 'pared' },
  cuadrada: { w: 62, d: 0, h: 54, va: 'pared' },
};
/** In the order of the drawer. */
export const MUEBLES: readonly Mueble[] = [
  'cama',
  'mesa',
  'silla',
  'cocina',
  'estante',
  'planta',
  'alfombra',
  'sillon',
  'escritorio',
  'cofre',
  'banco',
  'reloj',
  'cuadro',
  'repisa',
  'helecho',
];
export const LUCES: readonly Luz[] = ['colgante', 'pie', 'farol', 'guirnalda'];
export const VENTANAS: readonly Ventana[] = ['arco', 'redonda', 'cuadrada'];

const es =
  <T extends Tipo>(lista: readonly T[]) =>
  (m: Cosa): m is Cosa<T> =>
    (lista as readonly Tipo[]).includes(m.tipo);
export const esMueble = es(MUEBLES);
export const esLuz = es(LUCES);
export const esVentana = es(VENTANAS);
/** How far from the front it is seen: what covers what. */
export const hondoDe = (m: Cosa): number =>
  ({ suelo: m.z, plana: m.z, techo: m.z + 14, pared: D })[TAMANOS[m.tipo].va];
/** It stands on the floor: nothing else fits there. */
export const deSuelo = (m: Cosa): boolean => TAMANOS[m.tipo].va === 'suelo';

export function piesDe(m: Cosa): Pies {
  const { w, d } = TAMANOS[m.tipo];
  return { x0: m.x - w / 2, x1: m.x + w / 2, z0: m.z, z1: m.z + d };
}
export const seTocan = (a: Pies, b: Pies, aire = 0): boolean =>
  a.x0 < b.x1 + aire && a.x1 > b.x0 - aire && a.z0 < b.z1 + aire && a.z1 > b.z0 - aire;

/** The outline of a window, around its middle. */
export function contorno(tipo: Ventana): readonly Punto[] {
  const { w, h } = TAMANOS[tipo];
  if (tipo === 'redonda')
    return Array.from({ length: 28 }, (_, k): Punto => {
      const a = (k / 14) * Math.PI;
      return [(Math.cos(a) * w) / 2, (Math.sin(a) * h) / 2];
    });
  const arriba: readonly Punto[] =
    tipo === 'arco'
      ? Array.from({ length: 15 }, (_, k): Punto => {
          const a = (k / 14) * Math.PI;
          return [(-Math.cos(a) * w) / 2, h / 2 - w / 2 + (Math.sin(a) * w) / 2];
        })
      : [
          [-w / 2, h / 2],
          [w / 2, h / 2],
        ];
  return [[-w / 2, -h / 2], ...arriba, [w / 2, -h / 2]];
}
