/* Where things fit: the same answer for what is drawn under the hand and for what it leaves there. */
import { masCerca } from './contornos';
import type { Mundo } from './mundo';
import { azar } from './numeros';
import { OBRAS } from './planeta';
import { NIVEL, R, en, lejos } from './suelo';
import type { Casa, Estilo, Linea, Punto } from './tipos';

/** The number that the next one will have. */
export const siguiente = (lista: readonly { readonly id: number }[]): number =>
  lista.reduce((n, o) => Math.max(n, o.id), 0) + 1;

/** Nobody walks through there. `margen` is how much room it leaves. */
export const ocupado = ({ casas }: Mundo, x: number, y: number, margen: number): boolean =>
  Math.hypot(x, y) > R - 46 ||
  OBRAS.some((o) => lejos(o.x, o.y, x, y) < o.r * 0.72 + margen) ||
  casas().some((c) => lejos(c.x, c.y, x, y) < c.ancho * 0.54 + margen);

/** The point of another path that is close enough to join. */
export function pegado(
  lineas: readonly Linea[],
  x: number,
  y: number,
  r: number,
  menos?: number,
): Punto | null {
  let d = r,
    punto: Punto | null = null;
  for (const l of lineas) {
    const cerca = l.id === menos ? null : masCerca(l, x, y, d);
    if (cerca) [d, punto] = [cerca.d, l.puntos[cerca.k]];
  }
  return punto;
}

// --- Houses -----------------------------------------------------------------------------------------
export type NoCabe = 'edge' | 'near' | 'taken' | 'path' | 'bridge';
const ANCHOS = [118, 130, 140, 124, 148];

function porQueNo({ casas, pasto, terreno, puentes }: Mundo, { x, y, ancho }: Casa): NoCabe | null {
  if (Math.hypot(x, y) > R - 100) return 'edge';
  if (casas().some((o) => lejos(o.x, o.y, x, y) < (o.ancho + ancho) * 0.62)) return 'near';
  if (OBRAS.some((o) => lejos(o.x, o.y, x, y) < o.r + ancho * 0.56)) return 'taken';
  if (en(pasto().d, x, y) < ancho * 0.46) return 'path';
  const hayPuente = puentes().some((p) => lejos((p.ax + p.bx) / 2, (p.ay + p.by) / 2, x, y) < 110);
  return hayPuente && en(terreno(), x, y) < NIVEL ? 'bridge' : null;
}
/** A tap rarely falls on a perfect place: the house slides to the nearest free one. */
export function casaNueva(
  mundo: Mundo,
  x: number,
  y: number,
  estilo: Estilo,
): { readonly casa: Casa; readonly no: NoCabe | null } {
  const id = siguiente(mundo.casas()),
    casa: Casa = {
      id,
      x: Math.round(x),
      y: Math.round(y),
      estilo,
      ancho: ANCHOS[id % ANCHOS.length],
      pisos: 1,
      giro: Math.round((azar(id, 3) - 0.5) * 34),
    },
    no = porQueNo(mundo, casa);
  if (no)
    for (let r = 20; r <= 140; r += 20)
      for (let k = 0; k < 14; k++) {
        const a = (k * Math.PI) / 7,
          otra = {
            ...casa,
            x: Math.round(x + Math.cos(a) * r),
            y: Math.round(y + Math.sin(a) * r),
          };
        if (!porQueNo(mundo, otra)) return { casa: otra, no: null };
      }
  return { casa, no };
}
