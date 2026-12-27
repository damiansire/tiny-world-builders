/* The page that lies down: its size, the shape of the planet that is glued on it, and what was there before. */
import { limitar } from '../../../drawings/azar';
import type { Campo, NombreDeFija, Punto } from './tipos';

/** From side to side, and from its front edge to the fold. */
export const PAGINA = { ancho: 2560, fondo: 1270 } as const;
/** The thickness of one sheet of card, and how far below the ground the page is. */
export const HOJA = 29,
  PAGINA_H = -3 * HOJA;
/** The highest pile, over the first sheet. */
export const TOPE = 4;

// --- The grid of the fields ---------------------------------------------------------------------------
export const CELDA = 32,
  NX = 82,
  NZ = 43,
  X0 = -1296,
  Z0 = -48,
  N = NX * NZ;
export function recorrer(
  fn: (n: number, x: number, z: number, i: number, j: number) => void,
): void {
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) fn(j * NX + i, X0 + i * CELDA, Z0 + j * CELDA, i, j);
}

// --- The planet: a cut-out that is almost round -------------------------------------------------------
const RX = 1190,
  RZ = 548,
  ZC = 632,
  REDONDO = 2.5;
const ondula = (a: number): number => 1 + 0.012 * Math.sin(a * 5 + 1) + 0.01 * Math.sin(a * 9 + 2);

/** More than 0 inside of the planet, 0 at its edge. */
export function planeta(x: number, z: number): number {
  const o = ondula(Math.atan2((z - ZC) / RZ, x / RX));
  return 1 - Math.abs(x / (RX * o)) ** REDONDO - Math.abs((z - ZC) / (RZ * o)) ** REDONDO;
}
/** Its edge, grown some units. */
export function orilla(crece: number): Punto[] {
  return Array.from({ length: 200 }, (_, k): Punto => {
    const a = (k / 200) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      o = ondula(a),
      r = (Math.abs(c) ** REDONDO + Math.abs(s) ** REDONDO) ** (-1 / REDONDO);
    return [(RX * o + crece) * r * c, ZC + (RZ * o + crece) * r * s];
  });
}
/** No pile is higher than this: the sheets get lower at the edge. */
export const BORDE: Campo = new Float32Array(N);
recorrer((n, x, z) => (BORDE[n] = planeta(x, z) * 18 - 0.5));

// --- The buildings that were there, and Remache -------------------------------------------------------
export interface Fija {
  readonly id: NombreDeFija;
  readonly x: number;
  readonly z: number;
  /** Nobody builds, digs or sows closer than this. */
  readonly r: number;
}
export const FIJAS: readonly Fija[] = [
  { id: 'tesoreria', x: -70, z: 850, r: 158 },
  { id: 'mercado', x: 455, z: 770, r: 172 },
  { id: 'baliza', x: 970, z: 400, r: 88 },
  { id: 'remache', x: -470, z: 205, r: 138 },
];
/** A circle on the ground is seen this much lower. */
export const CHATO = 0.55;
const aFija = (o: Fija, x: number, z: number): number =>
  Math.hypot(x - o.x, (z - o.z) / CHATO) - o.r;
export const enFija = (x: number, z: number, m = 0): boolean =>
  FIJAS.some((o) => aFija(o, x, z) < m);
/** How much of a stroke the ground takes: none under a building. */
export const MASCARA: Campo = new Float32Array(N);
recorrer(
  (n, x, z) => (MASCARA[n] = Math.min(1, ...FIJAS.map((o) => limitar(aFija(o, x, z) / 40, 0, 1)))),
);
