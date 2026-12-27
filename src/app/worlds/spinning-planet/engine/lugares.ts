/* Places of the planet by their name: how far they are from the square, and what the noise says of them. */
import { azar } from '../../../drawings/azar';
import type { NombreDeObra } from './tipos';
import { CELDAS, R, celda, celdaDe, cercaDe } from './malla';
import { dot, haciaDesde, norma, por, suma, type V3 } from './vector';

export const PLAZA: V3 = [0, 0, 1];
/** From the square, that far to the east and to the north, over the ground. */
export function lugar(e: number, n: number): V3 {
  const d = Math.hypot(e, n),
    w = d / R;
  if (!d) return PLAZA;
  return norma(suma(por(PLAZA, Math.cos(w)), por([e / d, n / d, 0], Math.sin(w))));
}
export const enCelda = (e: number, n: number): number => celdaDe(lugar(e, n));

const ONDAS = Array.from({ length: 14 }, (_, k) => ({
  d: norma([azar(k * 3 + 1) - 0.5, azar(k * 3 + 2) - 0.5, azar(k * 3 + 3) - 0.5]),
  f: 2.2 + azar(k + 40) * 6,
  a: azar(k + 60) * 6,
}));
/** Soft noise over the ball, around 0. It is made of waves that cross it, so it has no seam. */
export const ruido = (p: V3, salto = 0): number =>
  ONDAS.reduce(
    (s, { d, f, a }) => s + Math.sin(dot(p, d) * f + a + salto * f) / (1 + f * 0.25),
    0,
  ) / 4;

/** The poles are far from the village: one behind the mountain, the other one on the night side. */
const EJE = norma([-0.72, 0.69, 0]);
/** How near a pole is: near 1 there is always snow. */
export const polar = (p: V3): number => Math.abs(dot(p, EJE)) + ruido(p, 5) * 0.12;
export const POLAR = Float32Array.from({ length: CELDAS }, (_, c) => polar(celda[c]));
/** Which trees each place likes. */
export const ZONA = Float32Array.from({ length: CELDAS }, (_, c) => ruido(celda[c], 21));

/** What was already there: nobody can build on it, and nothing takes it away. */
export interface ObraPuesta {
  readonly id: NombreDeObra;
  readonly c: number;
  readonly n: V3;
  /** Where it looks. */
  readonly f: V3;
  readonly escala: number;
  /** The cells it stands on. */
  readonly suelo: readonly number[];
}
type Desde = readonly [este: number, norte: number];
function puesta(
  id: NombreDeObra,
  [e, n]: Desde,
  [de, dn]: Desde,
  escala: number,
  radio: number,
): ObraPuesta {
  const c = enCelda(e, n),
    p = lugar(e, n);
  return {
    id,
    c,
    n: p,
    f: haciaDesde(p, lugar(e + de, n + dn)),
    escala,
    suelo: cercaDe(c, radio),
  };
}
export const OBRAS: readonly ObraPuesta[] = [
  puesta('tesoreria', [-30, 205], [10, -90], 0.8, 101.5),
  puesta('mercado', [262, 105], [-50, -70], 0.7, 86),
  puesta('baliza', [412, 262], [-40, -60], 0.95, 53.3),
  puesta('remache', [118, -272], [-25, -90], 0.66, 63.6),
];
/** Which one stands on each cell. */
export const DE_OBRA: ReadonlyMap<number, ObraPuesta> = new Map(
  OBRAS.flatMap((o) => o.suelo.map((c) => [c, o] as const)),
);
