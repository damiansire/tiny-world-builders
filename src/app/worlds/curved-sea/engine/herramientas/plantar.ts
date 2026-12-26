/* Seeds fall where the hand goes. The place decides what grows, and the label says it before. */
import { azar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { brotar } from '../derivar';
import { lejos, mapa, type V3 } from '../esfera';
import { esDeObra } from '../inicio';
import { ANCHO } from '../partir';
import { ALTURA } from '../suelo';
import type { Planta, Semilla } from '../tipos';
import { marcar, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.seeds;
/** From one handful to the next, and from one seed to another. */
const PUNADO = 46,
  ENTRE_SEMILLAS = 24;
/** How far from the hand a seed may fall. */
const CAE = 22;

export function crearPlantar({ mundo, vista, siguiente, numero }: Taller): Herramienta {
  const { motas } = vista;
  let ultimo: V3 | null = null,
    /** The last thing that grew in this stroke. */
    crecio: Planta | null = null,
    /** Whether something has fallen under the finger yet. */
    primera = true;

  const cabe = (p: V3): boolean =>
    !esDeObra(p, -30) &&
    !mundo.barrio().hay(p, 80, (c) => lejos(c.p, p) < c.ancho * 0.45) &&
    !mundo.pisadas().hay(p, ANCHO + 4) &&
    !mundo.semillas().some((s) => lejos(s.p, p) < ENTRE_SEMILLAS);
  const creceria = (s: Semilla): Planta => brotar(s, mundo.islas(), mundo.plazas());
  function caer(p: V3): boolean {
    if (!cabe(p)) return false;
    const s = { id: numero(), p };
    mundo.semillas.update((l) => [...l, s]);
    crecio = creceria(s);
    motas.hojas(p, ALTURA[crecio.nivel], 5);
    if (!crecio.nivel) motas.gotas(p, 5);
    return true;
  }

  return {
    pasa({ p }) {
      if (!p || (ultimo && lejos(ultimo, p.p) < PUNADO)) return false;
      ultimo = p.p;
      // The first one falls right where the label said; the others, around the hand.
      let hizo = false;
      if (primera) hizo = caer(p.p);
      primera = false;
      const n = siguiente(),
        a = azar(n * 1.7) * 2 * Math.PI,
        d = (hizo ? 0.9 + azar(n * 2.9) * 0.4 : azar(n * 2.9)) * CAE * 1.2,
        q = mapa(p.p, vista.camara.cam.f).p(Math.cos(a) * d, Math.sin(a) * d);
      return caer(q) || hizo;
    },
    olvida() {
      ultimo = crecio = null;
      primera = true;
    },
    muestra(c, q, pulsada) {
      if (pulsada && crecio) return [T.grows(TEXTS.plants[crecio.que])];
      if (!q?.p) return null;
      const { p, nivel } = q.p,
        si = cabe(p);
      marcar(c, vista, p, ALTURA[nivel], 26, si);
      if (!si) return [T.none, true];
      return [T.grows(TEXTS.plants[creceria({ id: siguiente(), p }).que])];
    },
  };
}
