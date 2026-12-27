/* The only light. It does not turn with the planet: that is why there is day on one side and night on the other. */
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { norma } from './vector';

/** Where it comes from, in the view: the left, above and in front of whoever looks. */
export const LUZ = norma([-0.52, 0.55, 0.62]);
/** How much night there is at a place, from the angle of the light on its ground. */
export const nocheEn = (luz: number): number => 0.6 * escalon(0.24, -0.2, luz);

type Rgb = readonly [number, number, number];
const deHex = (c: string): Rgb => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)) as never;
const NOCHE = deHex('#2c2466'),
  SOL = deHex('#fff3cf');
/** Between one tone and the next. */
const PASOS = 30;

export type Tono = (color: string, k: number) => string;
/** The tone of a color: below 0 it goes to the light, above 0 to the night. It remembers the ones it made. */
export function crearTonos(): Tono {
  const hechos = new Map<string, string[]>();
  return (color, k) => {
    let fila = hechos.get(color);
    if (!fila) hechos.set(color, (fila = []));
    const i = Math.round(limitar(k, -0.4, 0.9) * PASOS);
    return (fila[i + 12] ??= mezclar(deHex(color), i < 0 ? SOL : NOCHE, Math.abs(i) / PASOS));
  };
}
const mezclar = (c: Rgb, a: Rgb, t: number): string =>
  `rgb(${c.map((x, j) => Math.round(x + (a[j] - x) * t)).join(',')})`;
