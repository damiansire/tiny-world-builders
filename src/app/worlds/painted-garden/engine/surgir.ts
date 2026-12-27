/* What appears is born with a little jump, and what goes away shrinks and leaves its leaves or its dust. */
import type { Signal } from '@angular/core';
import type { Motas } from './aire/motas';
import type { Angie } from './angie';
import type { Cosa } from './cosas';
import { sonElMismo } from './derivar';
import type { crearCasas } from './dibujos/casa';
import { RAMPAS } from './dibujos/copa';
import { lejos } from './suelo';
import type { Tiempos } from './tiempos';

/** How long what goes away is still seen, and how many at the same time. */
const SE_VA_S = 0.22,
  CUANTAS = 40;
/** How far the middle of a bridge goes when it gets longer or shorter. */
const SE_MUEVE = 80;
export const POLVO = '#f7e8c9';
export const hojasDe = (o: Cosa): readonly string[] =>
  (o.tipo === 'planta' && RAMPAS[o.que]?.slice(2)) || ['#83c486', '#419270'];

/**
 * What each thing was a moment ago. A bridge is known by its place: its number is the one that it has in its path, and it
 * gets another when the path is cut or when water comes in before it.
 */
function quienEra(
  nueva: readonly Cosa[],
  antes: ReadonlyMap<string, Cosa>,
): ReadonlyMap<Cosa, Cosa> {
  const era = new Map<Cosa, Cosa>(),
    libres = new Map(antes),
    puentes = [...antes.values()].filter((v) => v.tipo === 'puente');
  const es = (o: Cosa, vieja: Cosa | undefined): void => {
    if (!vieja) return;
    era.set(o, vieja);
    libres.delete(vieja.clave);
  };
  for (const o of nueva)
    if (o.tipo === 'puente')
      es(
        o,
        puentes.find(
          (v) => v.parte === o.parte && libres.has(v.clave) && sonElMismo(v.puente, o.puente),
        ),
      );
  for (const o of nueva)
    if (o.tipo !== 'puente') es(o, libres.get(o.clave));
    else if (!era.has(o))
      es(
        o,
        puentes.find(
          (v) => v.parte === o.parte && libres.has(v.clave) && lejos(v.x, v.y, o.x, o.y) < SE_MUEVE,
        ),
      );
  return era;
}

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
      const era = quienEra(nueva, antes),
        siguen = new Set(era.values()),
        plantas = new Set(nueva.filter((o) => o.tipo === 'planta').map(({ x, y }) => `${x},${y}`));
      for (const o of antes.values()) if (!siguen.has(o)) seVa(o, plantas);
      tiempos.mudar([...era].map(([o, vieja]) => [vieja.clave, o.clave]));
      for (const o of nueva) {
        const vieja = era.get(o);
        if (!vieja) llega(o);
        else if (o.tipo === 'casa' && vieja.tipo === 'casa' && vieja.casa.pisos < o.casa.pisos) {
          tiempos.sacudir(o.clave);
          motas.polvo(o.x, o.sy + 40, 9, POLVO);
        }
      }
      return true;
    },
    /** What is going away, and how much of it has gone, from 0 to 1. */
    idas: () => idas.map(({ o, desde }) => ({ o, va: (tiempos.ahora() - desde) / SE_VA_S })),
    hay: () => idas.length > 0,
  };
}
