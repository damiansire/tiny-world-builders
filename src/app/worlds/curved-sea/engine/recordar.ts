/*
 * What is worked out again only where the ground changed. When the hand pulls an island, the other ones are the same
 * objects as before, and what stands near them only looks at them: so it is the same too.
 */
import { apoyar, brotar, encuentros } from './derivar';
import { iguales, vecinas } from './suelo';
import type { Casa, CasaEnPie, Isla, Planta, Plaza, Semilla } from './tipos';

/** To know if it is beside the shore, a seed looks at the ground 52 units around it. This is a bit more. */
const MIRA = 60;
/** The plants. One that has the same ground and the same squares around it is the same object as the last time. */
export function crearBrotes(): (
  semillas: readonly Semilla[],
  islas: readonly Isla[],
  plazas: readonly Plaza[],
) => readonly Planta[] {
  let hechos = new Map<Semilla, { readonly suyas: readonly Isla[]; readonly planta: Planta }>(),
    conPlazas: readonly Plaza[] = [],
    ultimas: readonly Planta[] = [];
  return (semillas, islas, plazas) => {
    const antes = plazas === conPlazas ? hechos : new Map<Semilla, never>(),
      cerca = vecinas(islas, MIRA);
    conPlazas = plazas;
    hechos = new Map(
      semillas.map((s) => {
        const suyas = cerca({ c: s.p, r: 0 }),
          ya = antes.get(s);
        if (ya && iguales(ya.suyas, suyas)) return [s, ya];
        // Its island is another one, but most likely it is on the same ground.
        const planta = brotar(s, islas, plazas),
          misma = ya?.planta.que === planta.que && ya.planta.nivel === planta.nivel;
        return [s, { suyas, planta: misma ? ya.planta : planta }];
      }),
    );
    const ahora = semillas.map((s) => hechos.get(s)!.planta);
    return iguales(ahora, ultimas) ? ultimas : (ultimas = ahora);
  };
}
/** A house on its ground. While it is on the same level, it is the same object as the last time. */
export function crearApoyar(): (c: Casa, islas: readonly Isla[]) => CasaEnPie {
  const hechas = new WeakMap<Casa, CasaEnPie>();
  return (c, islas) => {
    const ahora = apoyar(c, islas),
      ya = hechas.get(c);
    if (ya?.nivel === ahora.nivel) return ya;
    hechas.set(c, ahora);
    return ahora;
  };
}
/** The squares. The list is the same one while none of them changes. */
export function crearEncuentros(): typeof encuentros {
  let ultimas: Plaza[] = [];
  return (...de) => {
    const ahora = encuentros(...de);
    return mismas(ahora, ultimas) ? ultimas : (ultimas = ahora);
  };
}
const mismas = (a: readonly Plaza[], b: readonly Plaza[]): boolean =>
  a.length === b.length &&
  a.every(({ id, p, brazos, radio, nivel }, k) => {
    const q = b[k];
    return (
      id === q.id && p === q.p && brazos === q.brazos && radio === q.radio && nivel === q.nivel
    );
  });
