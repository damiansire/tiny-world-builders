/* The ground as it is drawn. What stands on it takes its places from here, so that nothing is off by a bit. */
import { computed, untracked } from '@angular/core';
import { corte, encauzar } from './arroyos';
import type { Mundo } from './mundo';
import { tablones } from './puentes';
import { cualesSon, escalonDe, hondoDe, mareaDe, pisoDe, type Mares } from './relieve';
import { pavimentar, suavizar } from './vias';
import { norma, por, suma, type V3 } from './vector';

export type Paisaje = ReturnType<typeof crearPaisaje>;

const iguales = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
export function crearPaisaje(mundo: Mundo) {
  /** One step up or down changes one outline: the others are not traced again. */
  const nivel = <T>(desde: number, hasta: number, trazar: (cuales: Uint8Array) => T) => {
    const cuales = computed(() => cualesSon(mundo.tierra(), desde, hasta), { equal: iguales });
    return computed(() => trazar(cuales()));
  };
  const niveles = [1, 2, 3].map((k) => nivel(k, 9, pisoDe)),
    marea = nivel(-9, -1, mareaDe),
    hondo = nivel(-9, -2, hondoDe);
  const pisos = computed(() => niveles.map((n) => n())),
    mares = computed((): Mares => ({ ...marea(), hondo: hondo() })),
    nodos = computed(() => suavizar(mundo.camino())),
    /** What the path has under it. A hill that is somewhere else does not pave it again. */
    pisado = computed(
      () => {
        const agua = mundo.agua(),
          tierra = mundo.tierra();
        return Array.from(mundo.camino(), (c) => (agua.has(c) ? -1 : escalonDe(tierra, c)));
      },
      { equal: iguales },
    ),
    vias = computed(() => {
      const camino = mundo.camino();
      pisado();
      return untracked(() => pavimentar(camino, mundo.tierra(), mundo.agua(), nodos()));
    }),
    arroyos = computed(() => encauzar(mundo.rios(), mundo.tierra(), pisos())),
    puentes = computed(() => mundo.puentes().map((c) => tablones(c, mundo.tierra(), nodos())));
  return {
    pisos,
    mares,
    nodos,
    vias,
    arroyos,
    puentes,
    /** Where the way from a cell to a higher one meets the wall. */
    pieDe(baja: number, alta: number): V3 {
      const a = nodos().get(baja)!,
        b = nodos().get(alta)!,
        x = corte(pisos()[mundo.tierra()[alta] - 1], baja, alta, a, b);
      return norma(suma(por(a, 1 - x), por(b, x)));
    },
  };
}
