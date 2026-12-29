/*
 * An island is painted in plates: its plain, and each terrace over it. What lies on a plate, paths and shadows,
 * is painted with it, so that the slope of the next one covers it.
 */
import { computed } from '@angular/core';
import { TAU } from '../../../drawings/pincel';
import { estaSobre, lazoDe, lugarDe } from './contornos';
import type { Cosa } from './cosas';
import { lejos, mapa, type V3 } from './esfera';
import type { Mundo } from './mundo';
import { ES_ARENA, altoEnIsla, estaEn, nivelEn } from './suelo';
import type { Banda, Isla, Lazo, Pieza } from './tipos';

export interface Plato {
  readonly isla: Isla;
  /** Which terrace, from 0, and which one of them; -1 is the plain, and -2 the beach around it. */
  readonly n: number;
  readonly k: number;
}
export const claveDe = ({ isla, n, k }: Plato): string => `${isla.id}/${n}/${k}`;
/** The plate that carries what is at `p`; null over the water. */
export function platoDe(p: V3, nivel: number, islas: readonly Isla[]): Plato | null {
  // Where two of them meet, the highest one is the ground that is seen.
  let isla: Isla | undefined,
    alto: number = ES_ARENA;
  for (const i of islas) {
    const suyo = estaEn(p, i) ? altoEnIsla(i, p) : 0;
    if (suyo < alto) continue;
    isla = i;
    alto = suyo;
  }
  if (!isla) return null;
  if (nivel < 3) return { isla, n: nivel - 3, k: 0 };
  const lomas = isla.lomas[nivel - 3],
    k = lomas.length > 1 ? lomas.findIndex((l) => estaSobre(l, p)) : 0;
  // One place of the grid is enough to be next to the line and not inside it.
  return { isla, n: nivel - 3, k: k < 0 ? masCerca(lomas, p) : k };
}
/** Which one has its line nearest to `p`. */
function masCerca(lomas: readonly Pieza[], p: V3): number {
  const lejania = lomas.map((pieza) => {
    let d = Infinity;
    for (const l of pieza) for (let k = 0; k < l.n; k++) d = Math.min(d, lejos(lugarDe(l, k), p));
    return d;
  });
  return lejania.indexOf(Math.min(...lejania));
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
/** Something round that lies on the ground, or that is inside of something round. */
export interface Mancha {
  readonly p: V3;
  readonly alto: number;
  readonly r: number;
}
/** What the paths, the shadows and the lights of a plate cover. A shadow is laid to one side. */
export const manchasDe = ({ bandas, cosas }: Encima, alto: number): Mancha[] => [
  // The side of a path that is nearer to the eye looks a bit wider than the other one.
  ...bandas.flatMap(({ w, pasos }) => pasos.map(({ p }) => ({ p, alto, r: w * 1.25 + 6 }))),
  ...cosas.map((c) => ({ p: c.p, alto: c.alto, r: Math.max(c.sombra * 1.4, c.alumbra ?? 0) })),
];
const firmas = new WeakMap<Encima, number>();
/** A number that changes when something on a plate appears, goes or moves. */
export function firmaDe(e: Encima): number {
  let r = firmas.get(e);
  if (r !== undefined) return r;
  r = 7;
  const suma = (...vs: readonly number[]): void => {
    for (const v of vs) r = (Math.imul(r!, 31) + Math.round(v * 1e6)) | 0;
  };
  for (const { w, pasos } of e.bandas) {
    suma(w, pasos.length);
    for (const { p } of pasos) suma(...p);
  }
  for (const { lazo, radio } of e.plazas) suma(...lazo.c, radio);
  for (const { p, alto, sombra, alumbra = 0 } of e.cosas) suma(...p, alto, sombra, alumbra);
  firmas.set(e, r);
  return r;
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
