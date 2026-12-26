/*
 * What is worked out again is often the same thing as before: the ground moved it a little, or the eraser cut what
 * was next to it. It keeps its name as long as it keeps some place that the hand wrote, so nobody sees it born twice.
 */
import type { V3 } from './esfera';

export function crearNombres(letra: string) {
  /** What each place was a part of, the last time. */
  const de = new WeakMap<V3, string>();
  let numero = 0;
  /**
   * The name of the thing that is made of those places. `usados` are the names of the others. Without a place in
   * common it is `antes`, if it is free, or a new one.
   */
  return (lugares: readonly V3[], usados: Set<string>, antes?: string): string => {
    const votos = new Map<string, number>();
    for (const p of lugares) {
      const q = de.get(p);
      if (q && !usados.has(q)) votos.set(q, (votos.get(q) ?? 0) + 1);
    }
    let nombre = antes && !usados.has(antes) ? antes : null,
      mas = 0;
    for (const [q, n] of votos)
      if (n > mas) {
        nombre = q;
        mas = n;
      }
    nombre ??= letra + ++numero;
    usados.add(nombre);
    for (const p of lugares) de.set(p, nombre);
    return nombre;
  };
}
