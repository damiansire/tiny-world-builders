/* Where each hour is on the arc of the clock: there is more room where the light changes more. */
import { limitar } from '../../../drawings/azar';
import { onArc } from '../../../kit/world';

const ARCO: readonly (readonly [hora: number, lugar: number])[] = [
  [6, 0],
  [9, 0.17],
  [13, 0.36],
  [16.3, 0.48],
  [18, 0.6],
  [19.6, 0.77],
  [22.5, 0.92],
  [24, 1],
];
/** The hours that are worth seeing. */
export const MARCAS = [9, 18, 19.6, 22.5];
/** Pointing this near of a mark, in the units of the face, is pointing at it. */
const CERCA = 20;

function pasar(x: number, de: 0 | 1, a: 0 | 1): number {
  const despues = ARCO.findIndex((q) => q[de] >= x),
    k = limitar(despues < 0 ? ARCO.length : despues, 1, ARCO.length - 1),
    p = ARCO[k - 1],
    q = ARCO[k],
    u = limitar((x - p[de]) / (q[de] - p[de]), 0, 1);
  return p[a] + (q[a] - p[a]) * u;
}
export const lugarDe = (hora: number): number => pasar(hora, 0, 1);
export const horaDe = (lugar: number): number => pasar(lugar, 1, 0);

export function aLaMarca(hora: number): number {
  const [x, y] = onArc(lugarDe(hora));
  return (
    MARCAS.find((m) => {
      const [mx, my] = onArc(lugarDe(m));
      return Math.hypot(mx - x, my - y) < CERCA;
    }) ?? hora
  );
}
