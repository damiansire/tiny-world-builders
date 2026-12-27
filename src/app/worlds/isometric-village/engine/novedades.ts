/* What appeared by itself since the last time: there is one more of something than there was. */
import { computed } from '@angular/core';
import type { Mundo } from './mundo';

export type Suceso =
  | 'puente'
  | 'cascada'
  | 'pilotes'
  | 'escalera'
  | 'pico'
  | 'plaza'
  | 'huerto'
  | 'agua'
  | 'puerta'
  | 'farola'
  | 'planta';

/** `contar` says whether the notice begins to wait with this. */
export function crearNovedades(m: Mundo, contar: (que: Suceso) => boolean) {
  const cuantos = computed((): Readonly<Record<Suceso, number>> => ({
    puente: m.puentes().size,
    cascada: m.cascadas().length,
    pilotes: m.pilotes().size,
    escalera: m.escaleras().length,
    pico: m.picos().length,
    plaza: m.plazas().length,
    huerto: m.huertos().size,
    agua: m.agua().size,
    puerta: [...m.puertas().values()].reduce((n, p) => n + p.tramo.size, 0),
    farola: m.farolas().length,
    planta: m.plantas().size - m.huertos().size,
  }));
  let habia = cuantos(),
    largo = m.calles().size;
  /** How many there were before the notice began to wait. */
  const antes = new Map<Suceso, number>();
  /** Whether there is still one more: it could be erased before its turn to be told. */
  const sigue = (que: Suceso): boolean => habia[que] > (antes.get(que) ?? Infinity);
  /** With `callado`, nobody hears about it: going back is not a discovery. */
  function comparar(callado = false): void {
    const hay = cuantos(),
      crece = m.calles().size > largo;
    largo = m.calles().size;
    if (hay === habia) return;
    if (!callado)
      for (const que of Object.keys(hay) as Suceso[])
        // When a street is cut its lamps change places, and there can be more of them: it did not get longer.
        if (hay[que] > habia[que] && (que !== 'farola' || crece) && contar(que))
          antes.set(que, habia[que]);
    habia = hay;
  }
  return { comparar, sigue };
}
