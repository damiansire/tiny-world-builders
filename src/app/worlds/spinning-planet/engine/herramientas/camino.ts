/* Path: it goes where the hand goes, and around what is in the way. */
import { TEXTS } from '../../texts';
import { celda, celdaDe, distancia, vecinas } from '../malla';
import type { Mundo } from '../mundo';
import { PISABLE, alturaDe } from '../relieve';
import { entre, type V3 } from '../vector';
import { ARENA, libre, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.path;
/** How far apart the places are that are looked at along a stroke. */
const PASO = 10;
/** How many cells it can go to get around something. */
const RODEO = 16;

/** Whether the path can go through there. */
export const pisable = (mundo: Mundo, c: number): boolean =>
  libre(mundo, c) && mundo.tierra()[c] <= PISABLE;

/** The cells from `a` to `b`, without `a`, going around houses and summits. */
export function rodeo(mundo: Mundo, a: number, b: number): readonly number[] {
  if (a < 0 || a === b || vecinas[a].includes(b)) return [b];
  const de = new Map([[a, -1]]);
  let frente = [a];
  for (let k = 0; k < RODEO && !de.has(b); k++) {
    const siguiente: number[] = [];
    for (const x of frente)
      for (const v of vecinas[x])
        if (!de.has(v) && pisable(mundo, v)) {
          de.set(v, x);
          siguiente.push(v);
        }
    frente = siguiente;
  }
  if (!de.has(b)) return [b];
  const r: number[] = [];
  for (let x = b; x !== a; x = de.get(x)!) r.push(x);
  return r.reverse();
}

export function crearCamino({ mundo, vista }: Taller): Herramienta {
  const { camino, tierra } = mundo;
  /** The last place of the hand, and the last cell that could be walked. */
  let ultimo: V3 | null = null,
    ultima = -1;
  return {
    pasa({ p }) {
      if (!p) return false;
      const via = new Set(camino()),
        nuevas: number[] = [],
        desde = ultimo ?? p.n,
        n = Math.ceil(distancia(desde, p.n) / PASO) || 1;
      let c = p.c;
      for (let i = ultimo ? 1 : 0; i <= n; i++) {
        c = celdaDe(entre(desde, p.n, i / n), c);
        if (!pisable(mundo, c)) continue;
        for (const x of rodeo(mundo, ultima, c))
          if (!via.has(x)) {
            via.add(x);
            nuevas.push(x);
          }
        ultima = c;
      }
      ultimo = p.n;
      if (!nuevas.length) return false;
      camino.set(via);
      for (const x of nuevas)
        vista.motas.soltar(celda[x], alturaDe(tierra(), x), 3, 'polvo', ARENA, 0.7);
      return true;
    },
    olvida() {
      ultimo = null;
      ultima = -1;
    },
    muestra({ p }, pulsada) {
      if (!p) return null;
      const donde = { n: celda[p.c], h: p.h, radio: 24 };
      if (!pisable(mundo, p.c)) return { ...donde, texto: T.no, mal: true };
      if (pulsada || camino().has(p.c)) return donde;
      return { ...donde, texto: mundo.agua().has(p.c) ? T.puente : T.camino };
    },
  };
}
