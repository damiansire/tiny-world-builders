/* How the planet is found: a hill with its beacon, a river, a lake, six houses and what grows around. */
import { CELDAS, EN_OBRA, bloque, celda } from './mapa';
import type { Casa, Escrito } from './tipos';

type Bloque = readonly [x: number, y: number, w: number, h: number];
/** How high, and which blocks of squares. The last ones win. */
const LOMAS: readonly (readonly [nivel: number, bloques: readonly Bloque[]])[] = [
  [1, [[-1, -13, 6, 8], [-3, -12, 2, 6], [-6, -10, 3, 4], [2, -14, 2, 1]]], // prettier-ignore
  [2, [[0, -12, 4, 6], [-2, -12, 2, 5], [-5, -9, 3, 2]]], // prettier-ignore
  [3, [[-3, -11, 6, 3], [1, -12, 2, 5], [-5, -9, 3, 2]]], // prettier-ignore
  [4, [[-2, -11, 2, 2], [-5, -9, 2, 2]]], // prettier-ignore
  // The river, from the foot of the hill to the edge, and the lake.
  [-1, [[6, -12, 2, 4], [6, -8, 1, 1], [6, -7, 2, 1], [7, -6, 1, 2], [7, -4, 2, 6], [7, 2, 8, 1], [8, 3, 7, 1]]], // prettier-ignore
  [-1, [[-6, 5, 3, 1], [-7, 6, 5, 2], [-6, 8, 4, 1], [-5, 9, 2, 1]]], // prettier-ignore
];
/** The first one is the square with the fountain. */
const CALLES: readonly Bloque[] = [
  [-1, -1, 3, 3],
  [-6, 0, 5, 1],
  [-6, 0, 1, 4],
  [-11, 3, 6, 1],
  [0, 2, 1, 8],
  [2, 0, 10, 1],
  [10, -7, 1, 8],
  [1, -8, 1, 7],
];
const CASAS: readonly Casa[] = [
  { id: 1, x: -3, y: 2, estilo: 'gema', pisos: 2 },
  { id: 2, x: -3, y: 9, estilo: 'hongo', pisos: 1 },
  { id: 3, x: -8, y: -3, estilo: 'taller', pisos: 2 },
  { id: 4, x: -11, y: 0, estilo: 'hongo', pisos: 2 },
  { id: 5, x: 8, y: -7, estilo: 'gema', pisos: 3 },
  { id: 6, x: 11, y: -5, estilo: 'taller', pisos: 1 },
];
/** The highest number of a house. */
export const ULTIMA = CASAS.length;
const SEMILLAS = `3,3 4,3 5,3 3,4 4,4 5,4
  -13,2 -13,4 -12,5 -11,5 -13,6 -10,6 -11,7 -9,7 -10,8 -9,5 -8,4 -8,8 -9,9 -8,9 -6,10 -5,11
  -6,-7 -7,-5 -8,-5 -9,-4 -10,-3 -11,-2 -12,-1 -4,-6 -5,-2 -10,-1 -9,2 -7,4 -7,2
  -2,-7 0,-7 3,-11 4,-12 4,-9 3,-8 -1,-8 -3,-7 2,-12 0,-12
  5,-6 5,-9 4,-5 5,-4 9,-9 9,-10 8,-10 8,-9 11,-8 12,-7 13,-6 12,-1 13,-1 11,1 12,1 9,-1 6,-4 9,-4 13,-2
  7,5 2,10 1,11 -1,12 0,12 6,2 2,4 1,6 2,7 -1,5 -4,4 -2,7 -5,7 -4,6 -6,7 -1,2 7,4 3,10 -1,3 -3,4
  -12,8 -11,9 -7,10 -13,3 4,10 6,8 14,-3 14,-4 13,-8 10,-10 -14,1 -14,3 1,8 -4,11 -3,12 2,3`;

function crearInicio(): Escrito {
  const terreno = new Map<number, number>(),
    libre = (c: number): boolean => CELDAS.has(c) && !EN_OBRA.has(c),
    deBloques = (bloques: readonly Bloque[]): number[] =>
      bloques.flatMap(([x, y, w, h]) => bloque({ x, y }, w, h));
  for (const [nivel, bloques] of LOMAS)
    for (const c of deBloques(bloques))
      if (nivel > 0 ? CELDAS.has(c) : libre(c)) terreno.set(c, nivel);
  const semillas = SEMILLAS.split(/\s+/).map((s) => {
    const [x, y] = s.split(',').map(Number);
    return celda(x, y);
  });
  return {
    terreno,
    caminos: new Set(deBloques(CALLES).filter(libre)),
    casas: CASAS,
    semillas: new Set(semillas.filter(libre)),
  };
}
export const INICIO = crearInicio();
