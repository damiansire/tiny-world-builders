/* The way as it is walked: over a bridge it goes with its arch, and up the steps with them. */
import { computed } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { celda } from './malla';
import type { Mundo } from './mundo';
import type { Paisaje } from './paisaje';
import { POR_CELDA, type Puente } from './puentes';
import { alturaDe } from './relieve';
import { entre, type V3 } from './vector';

export interface Paso {
  readonly n: V3;
  readonly h: number;
}
export type Andar = ReturnType<typeof crearAndar>;

export function crearAndar(mundo: Mundo, paisaje: Paisaje) {
  /** For two cells that follow each other on a bridge: which one, from which cell of it, and which way. */
  const tramos = computed(() => {
    const m = new Map<string, readonly [Puente, number, 1 | -1]>();
    for (const b of paisaje.puentes())
      for (let i = 1; i < b.celdas.length; i++) {
        const [c, d] = [b.celdas[i - 1], b.celdas[i]];
        m.set(`${c},${d}`, [b, i - 1, 1]);
        m.set(`${d},${c}`, [b, i, -1]);
      }
    return m;
  });
  /** From one cell to the next, with `u` from 0 to 1. */
  return (a: number, b: number, u: number): Paso => {
    const tramo = tramos().get(`${a},${b}`);
    if (tramo) {
      const [{ filas }, i, sentido] = tramo,
        g = limitar((i + sentido * u) * POR_CELDA, 0, filas.length - 1),
        k = Math.min(filas.length - 2, Math.floor(g)),
        A = filas[k],
        B = filas[k + 1];
      return { n: entre(A.p, B.p, g - k), h: A.h + (B.h - A.h) * (g - k) + 1 };
    }
    const tierra = mundo.tierra(),
      nodos = paisaje.nodos(),
      ha = alturaDe(tierra, a),
      hb = alturaDe(tierra, b),
      // The steps are on the low side.
      sube = ha < hb ? escalon(0, 0.6, u) : escalon(0.4, 1, u);
    return {
      n: entre(nodos.get(a) ?? celda[a], nodos.get(b) ?? celda[b], u),
      h: ha === hb ? ha : ha + (hb - ha) * sube,
    };
  };
}
