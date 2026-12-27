/* What appeared by itself. It is asked when the hand lets go: half a path would say things that are not so. */
import type { Mundo } from './mundo';
import { NIVEL } from './suelo';
import type { Especie } from './tipos';

/** The ones that say more go first. */
export const SUCESOS = [
  'muelle',
  'puente',
  'vecino',
  'pilotes',
  'plaza',
  'agua',
  'escalones',
  'guirnalda',
  'nenufar',
  'cerezo',
  'pino',
  'farol',
  'pasto',
] as const;
export type Suceso = (typeof SUCESOS)[number];

function contar(m: Mundo): Readonly<Record<Suceso, number>> {
  const muelles = m.puentes().filter((p) => p.muelle).length,
    plantas = (...cuales: readonly Especie[]): number =>
      m.plantas().filter((p) => cuales.includes(p.que)).length;
  return {
    muelle: muelles,
    puente: m.puentes().length - muelles,
    vecino: m.vecinos().length,
    pilotes: m.pilotes().length,
    plaza: m.plazas().length,
    // Not its shores: an island in a lake has one more.
    agua: m.terreno().reduce((n, z) => n + (z < NIVEL ? 1 : 0), 0),
    escalones: m.escalones().length,
    guirnalda: m.guirnaldas().length,
    nenufar: plantas('junco', 'nenufar'),
    cerezo: plantas('cerezo'),
    pino: plantas('pino'),
    farol: m.faroles().length,
    // Not how many paths: one that is cut in two is not a new one.
    pasto: m.lineas().reduce((n, l) => n + l.puntos.length, 0) + m.casas().length,
  };
}

/** With less than this it is not worth telling: the ground moved a little. */
const DESDE: Readonly<Partial<Record<Suceso, number>>> = { agua: 5, escalones: 3 };

/** `decir` says whether the notice begins to wait with this. */
export function crearNovedades(mundo: Mundo, decir: (que: Suceso) => boolean) {
  let habia = contar(mundo);
  /** How many there were before the notice began to wait. */
  const antes = new Map<Suceso, number>();
  /** Whether there are still more: they could be erased before their turn to be told. */
  const sigue = (que: Suceso): boolean =>
    habia[que] - (antes.get(que) ?? Infinity) >= (DESDE[que] ?? 1);
  /** With `callado`, nobody hears about it: going back is not a discovery. */
  function comparar(callado = false): void {
    const hay = contar(mundo);
    if (!callado)
      for (const que of SUCESOS)
        if (hay[que] - habia[que] >= (DESDE[que] ?? 1) && decir(que)) antes.set(que, habia[que]);
    habia = hay;
  }
  return { comparar, sigue };
}
