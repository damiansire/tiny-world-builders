/* Erase: the first thing it touches says what the whole stroke takes away. A house does not go with a path. */
import { TEXTS } from '../../texts';
import type { Cosa } from '../a-la-vista';
import { ALZA } from '../mapa';
import {
  CREMA,
  GOTAS,
  HOJAS,
  POLVO,
  ROJO,
  marcar,
  type Herramienta,
  type Punta,
  type Taller,
} from './herramienta';
import { brocha } from './tierra';

const T = TEXTS.erase,
  /** How far the hand trembles, in pixels, without wanting to go anywhere. */
  TEMBLOR = 9;
type Que = 'planta' | 'casa' | 'camino' | 'agua';
type Tocado =
  | { readonly que: 'planta' | 'casa'; readonly o: Cosa }
  | { readonly que: 'camino' | 'agua'; readonly celdas: readonly number[] };

export function crearBorrar({ mundo, vista }: Taller): Herramienta {
  const { camino, fuentes, semillas, casas, agua } = mundo,
    { aLaVista, motas, plano, sellos } = vista;
  let solo: Que | null = null,
    listo = false;
  /** Where the last plant was: a hand that trembles there does not want the one behind it. */
  let ida: Punta | null = null;

  function queHay(q: Punta): Tocado | null {
    const { p } = q,
      va = (que: Que) => !solo || solo === que;
    // What was just taken away is still among what is seen until the next frame.
    const o = aLaVista.en(
      q,
      ({ planta, casa }) =>
        (planta && va('planta') && semillas().some((s) => s.id === planta.id)) ||
        (casa && va('casa') && casas().some((h) => h.id === casa.id)),
    );
    if (o) return { que: o.casa ? 'casa' : 'planta', o };
    if (p && camino()[p.c] && va('camino')) return { que: 'camino', celdas: [p.c] };
    if (p && fuentes()[p.c] && va('agua'))
      return { que: 'agua', celdas: brocha(p, 1).filter((c) => fuentes()[c]) };
    return null;
  }
  function quitar({ planta, casa, u, v, nivel }: Cosa): void {
    const h = nivel * ALZA;
    if (planta) {
      semillas.update((ss) => ss.filter((s) => s.id !== planta.id));
      motas.soltar(u, v, h + 40, 9, planta.tipo === 'cerezo' ? ['#ffb1cf', '#ee86b4'] : HOJAS);
    }
    if (casa) {
      casas.update((hs) => hs.filter((x) => x.id !== casa.id));
      for (const k of [-50, 0, 50])
        motas.soltar(u + k, v, h + 30, 8, [CREMA, '#c9b48f', '#a8704a'], 7);
    }
  }
  return {
    pasa(q) {
      if (ida && Math.hypot(q.x - ida.x, q.y - ida.y) < TEMBLOR) return false;
      const b = listo ? null : queHay(q);
      if (!b) return false;
      solo = b.que;
      if ('o' in b) {
        quitar(b.o);
        ida = q;
        // One house for each stroke: they are not weeds.
        listo = b.que === 'casa';
        return true;
      }
      const escrita = b.que === 'camino' ? camino : fuentes,
        m = escrita().slice();
      for (const c of b.celdas) m[c] = 0;
      escrita.set(m);
      const { u, v, nivel } = q.p!;
      motas.soltar(u, v, nivel * ALZA, 5, b.que === 'camino' ? POLVO : GOTAS, 4);
      return true;
    },
    olvida() {
      solo = null;
      listo = false;
      ida = null;
    },
    muestra(ctx, q, _t, pulsada) {
      const b = listo ? null : queHay(q);
      if (!b) {
        // Water that only falls from above goes away up there.
        const { p } = q;
        return !pulsada && p && agua()[p.c] ? [T.above, true] : null;
      }
      if ('o' in b) {
        const s = b.o.casa ? sellos.casa(b.o.casa) : b.o.sello?.();
        aLaVista.pisar(b.o);
        if (s) plano.estampar(ctx, sellos.enRojo(s), b.o.e);
      } else marcar(ctx, vista, b.celdas, q.p!.nivel, ROJO);
      return pulsada ? null : [b.que === 'planta' ? TEXTS.plants[b.o.planta!.tipo] : T[b.que]];
    },
  };
}
