/*
 * What is worked out again is often the same thing as before: the ground moved it a little, or the eraser cut what
 * was next to it. It keeps its name as long as it keeps some place that the hand wrote, so nobody sees it born twice.
 */
import type { V3 } from './esfera';

/** One thing: the places that it is made of, and the name that it may have had, for when its places give it none. */
interface Parte {
  /** What its names begin with. It never takes one of another kind. */
  readonly letra: string;
  readonly lugares: readonly V3[];
  readonly antes?: string;
}
export function crearNombres() {
  /** The last thing that each place was a part of, of any kind: what it was before that does not count. */
  const de = new WeakMap<V3, string>();
  let numero = 0;
  /**
   * The names of the things that are worked out together. The one that keeps more places of what it was chooses first.
   * Without a place in common it is `antes`, if it is free, or a new one. `usados` are the names of the others.
   */
  return (partes: readonly Parte[], usados = new Set<string>()): string[] => {
    const nombres: string[] = [],
      poner = (k: number, nombre: string): void => {
        nombres[k] = nombre;
        usados.add(nombre);
      },
      /** How many places of each name there are in each thing. */
      quedan = partes.flatMap(({ letra, lugares }, k) => {
        const votos = new Map<string, number>();
        for (const p of lugares) {
          const nombre = de.get(p);
          if (nombre?.startsWith(letra)) votos.set(nombre, (votos.get(nombre) ?? 0) + 1);
        }
        return [...votos].map(([nombre, n]) => ({ k, nombre, n }));
      });
    for (const { k, nombre } of quedan.sort((a, b) => b.n - a.n))
      if (!nombres[k] && !usados.has(nombre)) poner(k, nombre);
    partes.forEach(({ letra, lugares, antes }, k) => {
      if (!nombres[k]) poner(k, antes && !usados.has(antes) ? antes : letra + ++numero);
      for (const p of lugares) de.set(p, nombres[k]);
    });
    return nombres;
  };
}
