/* The steps of the ground and the seas, as areas with a soft outline. */
import { PLAZA, polar, ruido } from './lugares';
import { campoDe, campoLibre, region, type Region } from './region';
import { dot } from './vector';

/** How high each step is. */
export const ALTURA = [0, 36, 74, 118] as const;
/** How far under the shore the water is. */
export const HUNDE = 11;
/** The highest step that can be walked: over it there is snow. */
export const PISABLE = 2;

/** The step of a cell. The water is as low as the first one. */
export const escalonDe = (tierra: Int8Array, c: number): number => Math.max(0, tierra[c]);
export const alturaDe = (tierra: Int8Array, c: number): number => ALTURA[escalonDe(tierra, c)];

/** 1 for the cells of some levels, and 0 for the others. */
export type Cuales = Uint8Array;
export function cualesSon(tierra: Int8Array, desde: number, hasta: number): Cuales {
  const s = new Uint8Array(tierra.length);
  for (let c = 0; c < s.length; c++) s[c] = tierra[c] >= desde && tierra[c] <= hasta ? 1 : 0;
  return s;
}
/** The part of the planet that is as high as a step, or higher. */
export const pisoDe = (altas: Cuales): Region =>
  region(
    campoDe((c) => altas[c]),
    0.42,
  );
export interface Mares {
  readonly arena: Region;
  readonly agua: Region;
  readonly espuma: Region;
  readonly hondo: Region;
}
export function mareaDe(mojadas: Cuales): Omit<Mares, 'hondo'> {
  const mar = campoDe((c) => mojadas[c]);
  return { arena: region(mar, 0.2), agua: region(mar, 0.42), espuma: region(mar, 0.66) };
}
export const hondoDe = (hondas: Cuales): Region =>
  region(
    campoDe((c) => hondas[c], 2),
    0.4,
  );

/** The tones of the meadow and the snow of the poles. Nothing changes them. */
export const PRADO: readonly (readonly [Region, string])[] = (() => {
  const verdes = campoLibre((p) => ruido(p, 1)),
    oscuros = campoLibre((p) => ruido(p, 13)),
    // The pink meadows leave the village alone.
    rosas = campoLibre((p) => ruido(p, 21) - Math.max(0, dot(p, PLAZA) - 0.75) * 0.6),
    polos = campoLibre(polar);
  return [
    [region(verdes, 0.12), '#b4d99b'],
    [region(verdes, 0.34), '#c6e3a4'],
    [region(oscuros, 0.2), '#8fc48d'],
    [region(oscuros, 0.42), '#7fb98a'],
    [region(rosas, 0.24), '#d3bfd2'],
    [region(rosas, 0.36), '#e6c4d6'],
    [region(polos, 0.8), '#d5e6d8'],
    [region(polos, 0.86), '#f4f4fb'],
    [region(polos, 0.95), '#ffffff'],
  ];
})();
