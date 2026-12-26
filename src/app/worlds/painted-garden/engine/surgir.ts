/* What appears is born with a little jump, and what goes away shrinks and leaves its leaves or its dust. */
import type { Signal } from '@angular/core';
import type { Motas } from './aire/motas';
import type { Angie } from './angie';
import type { Cosa } from './cosas';
import type { crearCasas } from './dibujos/casa';
import { RAMPAS } from './dibujos/copa';
import type { Tiempos } from './tiempos';

/** How long what goes away is still seen, and how many at the same time. */
const SE_VA_S = 0.22,
  CUANTAS = 40;
export const POLVO = '#f7e8c9';
export const hojasDe = (o: Cosa): readonly string[] =>
  (o.tipo === 'planta' && RAMPAS[o.que]?.slice(2)) || ['#83c486', '#419270'];

export function crearSurgir(
  cosas: Signal<readonly Cosa[]>,
  tiempos: Tiempos,
  casas: ReturnType<typeof crearCasas>,
  motas: Motas,
  angie: Angie,
  quieto: () => boolean,
) {
  let lista = cosas(),
    porClave = new Map(lista.map((o) => [o.clave, o])),
    idas: { readonly o: Cosa; readonly desde: number }[] = [];

  function llega(o: Cosa): void {
    if (o.tipo === 'casa') angie.apartar(o.casa);
    if (!quieto()) tiempos.nacer(o.clave, o.tipo === 'casa' ? casas.tarda(o.casa) : undefined);
  }
  function seVa(o: Cosa, sonAhora: ReadonlySet<string>): void {
    tiempos.olvidar(o.clave);
    // A plant that is another one now did not go away.
    if (o.tipo === 'planta' && sonAhora.has(`${o.x},${o.y}`)) return;
    if (!quieto()) idas = [...idas.slice(1 - CUANTAS), { o, desde: tiempos.ahora() }];
    if (o.tipo === 'planta') motas.hojas(o.x, o.sy - 30, 8, hojasDe(o));
    else if (o.tipo !== 'puente' || o.parte === 'detras') motas.polvo(o.x, o.sy, 8, POLVO);
  }

  return {
    lista: () => lista,
    porClave: (): ReadonlyMap<string, Cosa> => porClave,
    /** Once in each frame. Says whether something changed. */
    mirar(): boolean {
      idas = idas.filter(({ desde }) => tiempos.ahora() - desde < SE_VA_S);
      const nueva = cosas();
      if (nueva === lista) return false;
      const antes = porClave;
      lista = nueva;
      porClave = new Map(nueva.map((o) => [o.clave, o]));
      for (const o of nueva) {
        const vieja = antes.get(o.clave);
        if (!vieja) llega(o);
        else if (o.tipo === 'casa' && vieja.tipo === 'casa' && vieja.casa.pisos < o.casa.pisos) {
          tiempos.sacudir(o.clave);
          motas.polvo(o.x, o.sy + 40, 9, POLVO);
        }
      }
      const plantas = new Set(
        nueva.filter((o) => o.tipo === 'planta').map(({ x, y }) => `${x},${y}`),
      );
      for (const [clave, o] of antes) if (!porClave.has(clave)) seVa(o, plantas);
      return true;
    },
    /** What is going away, and how much of it has gone, from 0 to 1. */
    idas: () => idas.map(({ o, desde }) => ({ o, va: (tiempos.ahora() - desde) / SE_VA_S })),
    hay: () => idas.length > 0,
  };
}
