/* What comes out of the hour, without signals and without a canvas: each one is a line of `mundo.ts`. */
import { limitar } from '../../../drawings/azar';
import type { Planta, Punto } from '../../floating-islands/engine/tipos';
import { RELEVO } from './luz-del-dia';

/** The hand moves the hour as it likes, but everything is lit again only so many times in each hour. */
const PASOS = 20;
export const alPaso = (h: number): number => Math.round(h * PASOS) / PASOS;
export const deNoche = (h: number): boolean => h > RELEVO.tarde && h < RELEVO.madrugada;

const LUNA: readonly (readonly [h: number, x: number, sy: number])[] = [
  [20.9, 760, -190],
  [21.6, 700, -290],
  [22.5, 560, -392],
  [24, 470, -440],
  [28, 60, -520],
  [30, -160, -640],
];
export function lunaEn(h: number): Punto {
  const despues = LUNA.findIndex((q) => q[0] > h),
    k = limitar(despues < 0 ? LUNA.length - 1 : despues, 1, LUNA.length - 1),
    [h0, x0, y0] = LUNA[k - 1],
    [h1, x1, y1] = LUNA[k],
    u = limitar((h - h0) / (h1 - h0), 0, 1);
  return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
}

/** In hours: how long one of them takes to go, and then the other one to come. */
const TARDA = 0.8;
const suave = (u: number): number => {
  const v = limitar(u, 0, 1);
  return v * v * (3 - 2 * v);
};
/** How much of who gives the light is seen: nothing when they change places, so nobody sees them jump. */
export const cuantoAsoma = (h: number): number =>
  suave(Math.min(Math.abs(h - RELEVO.tarde), Math.abs(h - RELEVO.madrugada)) / TARDA);
/** The middle of the soft light, that is always there: it goes from one to the other. */
export function focoEn(h: number, [x, y]: readonly [number, number]): Punto {
  const tarde = Math.abs(h - RELEVO.tarde) < Math.abs(h - RELEVO.madrugada),
    pasado = suave(((h - (tarde ? RELEVO.tarde : RELEVO.madrugada)) / TARDA + 1) / 2),
    deLuna = tarde ? pasado : 1 - pasado,
    [lx, ly] = lunaEn(h);
  return [x + (lx - x) * deLuna, y + (ly - y) * deLuna];
}

/** Where the shadow of one unit of height falls, on the screen: away from who gives the light. */
export type Caida = (x: number) => Punto;
export const haciaDondeCae =
  ([luz]: readonly [number, number], [ladea, largo]: readonly [number, number]): Caida =>
  (x) => [(x - luz) * ladea, largo];

/** Where the fireflies are: beside some of the plants, never over the water. */
export const entreLasPlantas = (plantas: readonly Planta[]): Planta[] =>
  plantas.filter((p) => p.k % 2 === 0 && p.tipo !== 'nenufar');

const MOMENTOS = [
  [8, 'dawn'],
  [11.5, 'morning'],
  [15, 'noon'],
  [17.2, 'afternoon'],
  [18.9, 'golden'],
  [21.3, 'dusk'],
  [29, 'night'],
  [Infinity, 'dawn'],
] as const;
export type Momento = (typeof MOMENTOS)[number][1];
export const momentoDe = (h: number): Momento => MOMENTOS.find((m) => h < m[0])![1];
