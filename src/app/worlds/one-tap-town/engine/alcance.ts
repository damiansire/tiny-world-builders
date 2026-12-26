/*
 * What the hand can reach. It touches what is seen, so nothing that it can change may end up where it is not: behind
 * a building, that nobody can take away, it would be lost.
 */
import { TEXTS } from '../texts';
import type { Apuntar } from './apuntar';
import { escribir, type Escritura, type Herramienta } from './escribir';
import type { PiezaVista } from './oleada';
import { orden } from './tablero';
import type { Mano } from './tipos';

/** With less than this part of its ground in sight, a piece cannot be touched. */
const ASOMA = 0.06;
export type Alcance = ReturnType<typeof crearAlcance>;

export function crearAlcance(vistas: readonly PiezaVista[], apuntar: Apuntar) {
  /**
   * Nobody can change them: the ground of the buildings and, from the front to the back, the one that is behind them,
   * with whatever grows there. A house or a tree in front is not a reason: the hand can take it away.
   */
  const ajenas = new Set(orden.filter((i) => vistas[i].d.que === 'obra'));
  // Nothing changes meanwhile: each shape is asked once.
  apuntar.fijar();
  for (const i of orden.toReversed()) if (apuntar.aLaVista(i, ajenas) < ASOMA) ajenas.add(i);
  apuntar.soltar();
  return {
    ajenas: ajenas as ReadonlySet<number>,
    /** What a tool writes on a piece that has `sobre`. */
    escribir: (i: number, sobre: Mano, que: Herramienta, variante: string): Escritura =>
      ajenas.has(i) ? { no: TEXTS.no.owner } : escribir(sobre, que, variante),
  };
}
