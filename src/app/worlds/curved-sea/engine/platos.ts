/*
 * An island is painted in plates: its plain, and each terrace over it. What lies on a plate, paths and shadows,
 * is painted with it, so that the slope of the next one covers it.
 */
import { computed } from '@angular/core';
import { TAU } from '../../../drawings/pincel';
import { estaSobre, lazoDe } from './contornos';
import type { Cosa } from './cosas';
import { mapa, type V3 } from './esfera';
import type { Mundo } from './mundo';
import { ES_ARENA, altoEnIsla, estaEn, nivelEn } from './suelo';
import type { Banda, Isla, Lazo } from './tipos';

export interface Plato {
  readonly isla: Isla;
  /** Which terrace, from 0, and which one of them; -1 is the plain, and -2 the beach around it. */
  readonly n: number;
  readonly k: number;
}
export const claveDe = ({ isla, n, k }: Plato): string => `${isla.id}/${n}/${k}`;
/** The plate that carries what is at `p`; null over the water. */
export function platoDe(p: V3, nivel: number, islas: readonly Isla[]): Plato | null {
  const isla = islas.find((i) => estaEn(p, i) && altoEnIsla(i, p) >= ES_ARENA);
  if (!isla) return null;
  if (nivel < 3) return { isla, n: nivel - 3, k: 0 };
  const lomas = isla.lomas[nivel - 3],
    // One place of the grid is enough to be next to the line and not inside it.
    k = lomas.length > 1 ? lomas.findIndex((l) => estaSobre(l, p)) : 0;
  return { isla, n: nivel - 3, k: Math.max(0, k) };
}

/** The step nearest to the middle that is on its ground: right in the middle there may be the tip of a pond. */
function apoyo({ pasos, nivel }: Banda, islas: readonly Isla[]): V3 {
  const medio = pasos.length >> 1,
    cerca = pasos
      .map(({ p }, k) => ({ p, d: Math.abs(k - medio) }))
      .sort((a, b) => a.d - b.d)
      .find(({ p }) => nivelEn(p, islas) === nivel);
  return cerca?.p ?? pasos[medio].p;
}

export interface Encima {
  readonly bandas: Banda[];
  readonly plazas: { readonly lazo: Lazo; readonly radio: number }[];
  /** What leaves a shadow. */
  readonly cosas: Cosa[];
}
export type Platos = ReturnType<typeof crearPlatos>;

export function crearPlatos(mundo: Mundo, cosas: () => readonly Cosa[]) {
  const plazas = computed(() =>
    mundo.plazas().map((z) => {
      const m = mapa(z.p, [0, 1, 0]);
      const lazo = lazoDe(z.p, 36, (i) => {
        const w = (i / 36) * TAU;
        return m.p(Math.cos(w) * z.radio, Math.sin(w) * z.radio);
      });
      return { ...z, lazo };
    }),
  );
  /** What there is on each plate, by its key. */
  return computed((): ReadonlyMap<string, Encima> => {
    const m = new Map<string, Encima>(),
      islas = mundo.islas();
    function en(p: V3, nivel: number): Encima | null {
      const plato = platoDe(p, nivel, islas);
      if (!plato) return null;
      const clave = claveDe(plato);
      let e = m.get(clave);
      if (!e) m.set(clave, (e = { bandas: [], plazas: [], cosas: [] }));
      return e;
    }
    for (const b of [...mundo.tramos().suelo, ...mundo.senderos()])
      en(apoyo(b, islas), b.nivel)?.bandas.push(b);
    for (const z of plazas()) en(z.p, z.nivel)?.plazas.push(z);
    for (const c of cosas()) if (c.sombra) en(c.p, c.nivel)?.cosas.push(c);
    return m;
  });
}
