/*
 * The town that is already there when the page opens. Each piece goes by its number: the board is always made in
 * the same way, so the numbers do not change.
 */
import type { NombreDeObra } from '../../../drawings/obras';
import { celdas } from './tablero';
import type { Escrito, Estilo, Mano } from './tipos';

export const NADA: Mano = { nivel: 1, que: '', estilo: 'gema', pisos: 0, semilla: false };

const NIVELES: readonly (readonly [nivel: number, ...piezas: number[]])[] = [
  // The mountain at the back, the hill of the beacon on the right and a low one on the left.
  [5, 158, 157],
  [4, 156, 14, 104],
  [3, 15, 19, 162, 107],
  [2, 13, 12, 16, 106, 163, 105],
  [3, 149, 148, 27],
  [4, 26],
  [2, 120, 134, 150, 151, 84, 133, 24, 25, 87],
  [2, 80, 81, 82, 83, 61],
  [3, 62, 60],
  // The water: from the foot of the mountain, a lake, and over the edge.
  [0, 164, 18, 17, 95, 94, 69, 68, 70, 169, 35, 32],
];
const CASAS: Readonly<Record<Estilo, readonly (readonly [pieza: number, pisos: number])[]>> = {
  gema: [[111, 2], [100, 2], [102, 2], [110, 1], [28, 1], [5, 4]], // prettier-ignore
  hongo: [[118, 1], [119, 1], [117, 2], [55, 1]], // prettier-ignore
  taller: [[31, 4], [38, 2], [58, 2], [94, 2]], // prettier-ignore
};
// prettier-ignore
const CAMINO = [
  113, 114, 11, 8, 10, 9, 42, 43, 69, 68, 53, 52, 138, 109, 171, 172, 29, 30, 36, 37, 56, 150, 59, 144, 145,
  66, 64,
];
// prettier-ignore
const SEMILLAS = [
  14, 107, 15, 12, 27, 26, 134, 148, 24, 81, 82, 62, 60, 92, 93, 51, 50, 48, 124, 179, 34, 177, 178, 44, 45,
  47, 46, 142, 88, 161, 6, 91, 96, 79, 97, 99, 112, 40, 41, 73, 74, 137, 139, 39, 153, 23, 22, 3, 4, 119, 5,
  173,
];

/** A building that was already there, and the pieces whose ground is its own. */
export interface Lugar {
  readonly id: NombreDeObra;
  readonly celdas: readonly number[];
  readonly x: number;
  readonly y: number;
  /** Its size, how deep it is, and the color of its back. */
  readonly e: number;
  readonly fondo: number;
  readonly dorso: string;
}
export const LUGARES: readonly Lugar[] = [
  { id: 'tesoreria', celdas: [1, 108], x: 24, y: -52, e: 0.86, fondo: 13, dorso: '#b9762f' },
  { id: 'mercado', celdas: [65, 72], x: 312, y: 216, e: 0.8, fondo: 10, dorso: '#3a8f7c' },
  { id: 'baliza', celdas: [149], x: 667, y: -122, e: 1.04, fondo: 12, dorso: '#8f7bc0' },
  { id: 'remache', celdas: [129, 152], x: 236, y: 420, e: 0.72, fondo: 16, dorso: '#8a4f2c' },
];
/** The piece that draws each building: of the ones under it, the one that is in front. */
export const LUGAR_EN: ReadonlyMap<number, Lugar> = new Map(
  LUGARES.map((l) => [l.celdas.reduce((a, b) => (celdas[a].turno > celdas[b].turno ? a : b)), l]),
);

export const INICIO: Escrito = fundar();

function fundar(): Escrito {
  const m = celdas.map(() => NADA),
    pon = (id: number, que: Partial<Mano>) => (m[id] = { ...m[id], ...que });
  for (const [nivel, ...ids] of NIVELES) for (const id of ids) pon(id, { nivel });
  for (const estilo of ['gema', 'hongo', 'taller'] as const)
    for (const [id, pisos] of CASAS[estilo]) pon(id, { que: 'casa', estilo, pisos });
  for (const id of CAMINO) pon(id, { que: 'camino' });
  for (const id of SEMILLAS) pon(id, { semilla: true });
  for (const l of LUGARES) for (const id of l.celdas) pon(id, { que: 'obra', semilla: false });
  return m;
}
