/* Erase: the first thing it touches says what the whole stroke takes away. A house does not go with a path. */
import { TEXTS } from '../../texts';
import type { Cosa } from '../cosas';
import { celda } from '../malla';
import { alturaDe } from '../relieve';
import type { V3 } from '../vector';
import { ARENA, CAL, hojasDe, type Herramienta, type Punta, type Taller } from './herramienta';

type Que = 'casa' | 'planta' | 'camino';
interface Hay {
  readonly que: Que;
  readonly c: number;
  /** What stands there. A path has nothing. */
  readonly cosa?: Cosa;
}
/** How far the hand has to go to take the next one: a hand that shakes does not take what was behind. */
const LEJOS_PX: Readonly<Record<Que, number>> = { casa: 40, planta: 10, camino: 0 };

export function crearBorrar({ mundo, vista }: Taller): Herramienta {
  const { casas, camino, semillas, tierra } = mundo,
    { apuntar, camara, motas } = vista;
  let solo: Que | null = null,
    /** Where the last one was taken, and the place of the ball that was there. */
    ultimo: { readonly q: Punta; readonly n: V3 } | null = null;

  const queEs = (c: Cosa): Que | null => (c.casa ? 'casa' : c.planta ? 'planta' : null);
  function queHay({ x, y, p }: Punta): Hay | null {
    const cosa = apuntar.cosa(x, y),
      que = cosa && queEs(cosa);
    if (cosa && que && que === (solo ?? que)) return { que, c: cosa.c, cosa };
    // Whoever follows a path goes on under the trees and the lamps, but not behind a house.
    const alSuelo = !cosa || que === 'planta' || cosa.que === 'farol' || cosa.que === 'fuente',
      // The planks of a bridge are higher than the water: they are not over their cell on the screen.
      c = cosa?.puente ? apuntar.tabla(cosa.puente, x, y) : alSuelo && p ? p.c : -1;
    return camino().has(c) && (solo ?? 'camino') === 'camino' ? { que: 'camino', c } : null;
  }
  const lugar = ({ x, y }: Punta): V3 => camara.desver(camara.bola(x, y));
  /** How far from the last one it is: the hand has moved, or the planet has turned under it. */
  function anduvo(q: Punta): number {
    if (!ultimo) return Infinity;
    const [x0, y0] = camara.en(ultimo.n, 0),
      [x, y] = camara.en(lugar(q), 0);
    return Math.max(Math.hypot(q.x - ultimo.q.x, q.y - ultimo.q.y), Math.hypot(x - x0, y - y0));
  }
  function quitar({ casa, planta, c, n, h }: Cosa): void {
    if (casa) {
      casas.update((hs) => hs.filter((x) => x.id !== casa.id));
      motas.soltar(n, h + 30, 22, 'polvo', CAL, 1.8);
    } else {
      semillas.update((s) => new Set([...s].filter((x) => x !== c)));
      motas.soltar(n, h + 30, 9, 'hoja', hojasDe(planta));
    }
  }
  return {
    quita: true,
    pasa(q) {
      const hay = queHay(q);
      if (!hay) return false;
      const { que, c, cosa } = hay;
      if (anduvo(q) < LEJOS_PX[que] * camara.cam.dpr) return false;
      solo = que;
      ultimo = { q, n: lugar(q) };
      if (cosa) quitar(cosa);
      else {
        camino.update((s) => new Set([...s].filter((x) => x !== c)));
        motas.soltar(celda[c], alturaDe(tierra(), c), 5, 'polvo', ARENA);
      }
      return true;
    },
    olvida() {
      solo = null;
      ultimo = null;
    },
    muestra(q, pulsada) {
      const hay = queHay(q);
      if (!hay) return null;
      const { que, c, cosa } = hay,
        donde = cosa
          ? { n: cosa.n, h: cosa.h, radio: cosa.pie + 10 }
          : { n: celda[c], h: alturaDe(tierra(), c), radio: 24 };
      if (pulsada) return donde;
      const nombre = que === 'planta' ? TEXTS.plants[cosa!.planta!] : TEXTS.erased[que];
      return { ...donde, texto: TEXTS.erase(nombre) };
    },
  };
}
