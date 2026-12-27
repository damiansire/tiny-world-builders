/* What the hand wrote: how it goes back, and what is told about it. */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { AVISOS } from './avisos';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many things can be undone. */
const MEMORIA = 200;

export function crearHistoria(mundo: Mundo, vista: Vista, frame: Frame) {
  const pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, vista.ahora),
    comparar = crearNovedades(mundo, {
      contar: (que) => avisos.add(que),
      olvidar: () => avisos.forget(),
      quiere: (casa, pieza) => vista.vecino(casa).querer(pieza),
    });
  return {
    avisos,
    /** There is something to undo. */
    hay: computed(() => pila().length > 0),
    escribir(hacer: () => void): void {
      const antes = mundo.foto();
      hacer();
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      comparar();
    },
    volver(): void {
      const antes = untracked(pila).at(-1);
      if (!antes) return;
      pila.update((p) => p.slice(0, -1));
      mundo.volver(antes);
      avisos.forget();
      comparar(true);
    },
  };
}
