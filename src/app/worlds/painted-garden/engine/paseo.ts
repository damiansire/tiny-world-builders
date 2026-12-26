/* Where one can walk: along the paths, from one to another where they touch, and over the bridges. */
import { computed } from '@angular/core';
import { medirPuente, MEDIO_ANCHO } from './dibujos/puente';
import type { Mundo } from './mundo';
import { CP, NIVEL, en, lejos } from './suelo';
import type { Lugar } from './tipos';

/** A place of a path, and which ones come after it. */
interface Nodo extends Lugar {
  readonly de: number;
  readonly va: number[];
}
/** One of each three points of a path is a place, and two paths touch when they are this close. */
const CADA = 3,
  SE_TOCAN = 32;

export type Paseo = ReturnType<typeof crearPaseo>;
export function crearPaseo(mundo: Mundo) {
  const red = computed((): readonly Nodo[] => {
    const nodos: Nodo[] = [];
    for (const { id, puntos } of mundo.lineas()) {
      let antes = -1;
      for (let k = 0; k < puntos.length; k += CADA) {
        const [x, y] = puntos[k],
          cual = nodos.push({ x, y, de: id, va: [] }) - 1;
        if (antes >= 0) unir(nodos, antes, cual);
        antes = cual;
      }
    }
    // From left to right, each one only looks at the few that are close.
    const enOrden = nodos.map((_, k) => k).sort((a, b) => nodos[a].x - nodos[b].x);
    enOrden.forEach((a, i) => {
      for (let j = i + 1; j < enOrden.length; j++) {
        const p = nodos[a],
          q = nodos[enOrden[j]];
        if (q.x - p.x >= SE_TOCAN) break;
        if (p.de !== q.de && lejos(p.x, p.y, q.x, q.y) < SE_TOCAN) unir(nodos, a, enOrden[j]);
      }
    });
    return nodos;
  });
  const medidos = computed(() => mundo.puentes().map((p) => ({ p, m: medirPuente(p) })));

  return {
    lugares: (): readonly Lugar[] => red(),
    /** The height of whoever is there: over a bridge, the one of its planks. */
    piso(x: number, y: number): number {
      for (const { p, m } of medidos()) {
        const dx = x - p.ax,
          dy = (y - p.ay) / CP,
          [ux, uy] = m.u,
          s = dx * ux + dy * uy;
        if (s > -4 && s < m.largo + 4 && Math.abs(dy * ux - dx * uy) < MEDIO_ANCHO + 3)
          return m.z(s);
      }
      return Math.max(NIVEL + 8, en(mundo.terreno(), x, y));
    },
    /** The way from one place to another, by the paths. Where they do not get, only to the nearest one. */
    ruta(desde: Lugar, hasta: Lugar): Lugar[] {
      const nodos = red();
      if (!nodos.length) return [];
      const masCerca = ({ x, y }: Lugar): number => {
        let d = Infinity,
          cual = 0;
        nodos.forEach((n, k) => {
          const suya = lejos(x, y, n.x, n.y);
          if (suya < d) [d, cual] = [suya, k];
        });
        return cual;
      };
      const a = masCerca(desde),
        b = masCerca(hasta),
        vinoDe = new Map([[a, -1]]),
        cola = [a];
      for (const k of cola) {
        if (k === b) break;
        for (const s of nodos[k].va)
          if (!vinoDe.has(s)) {
            vinoDe.set(s, k);
            cola.push(s);
          }
      }
      if (!vinoDe.has(b)) return [nodos[a]];
      const ruta: Lugar[] = [];
      for (let k = b; k >= 0; k = vinoDe.get(k)!) ruta.unshift(nodos[k]);
      return ruta;
    },
  };
}
function unir(nodos: readonly Nodo[], a: number, b: number): void {
  nodos[a].va.push(b);
  nodos[b].va.push(a);
}
