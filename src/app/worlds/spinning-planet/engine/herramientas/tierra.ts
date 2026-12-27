/* Land: the ground goes one step up or down around the hand, and more if the hand stays. */
import { TEXTS } from '../../texts';
import { limitar } from '../../../../drawings/azar';
import { NIEVE } from '../derivar';
import { celda, vueltasDe } from '../malla';
import { alturaDe } from '../relieve';
import { AGUA, POLVO, libre, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.land,
  FONDO = -2;
/** How long the hand has to stay for it to grow, and how many times it does. */
const MAS_S = 0.42,
  VECES = 2;

export function crearTierra({ mundo, vista, frame }: Taller): Herramienta {
  const { tierra } = mundo,
    { motas, tiempos } = vista;
  /** How it was before the stroke: going twice over the same place does not raise it twice. */
  let antes: Int8Array | null = null,
    aqui = -1,
    desde = 0,
    veces = 0;
  const sentido = (): 1 | -1 => (frame.variant('tierra') === 'bajar' ? -1 : 1);

  function amasar(c: number): boolean {
    antes ??= tierra();
    const t = tierra().slice(),
      d = sentido();
    let algo = false;
    vueltasDe(c, veces + 1).forEach((vuelta, k) => {
      // The middle goes up more than the sides: otherwise it would be a wall.
      const cuanto = d * (veces + 1 - Math.max(0, k - 1));
      for (const x of vuelta) {
        const q = limitar(antes![x] + cuanto, FONDO, NIEVE);
        if (!libre(mundo, x) || (d > 0 ? q <= t[x] : q >= t[x])) continue;
        t[x] = q;
        algo = true;
      }
    });
    if (!algo) return false;
    tierra.set(t);
    if (t[c] < 0) motas.soltar(celda[c], 0, 7, 'gota', AGUA);
    else motas.soltar(celda[c], alturaDe(t, c), 7, 'polvo', POLVO);
    return true;
  }
  function loQuePasa(nivel: number): readonly [texto: string, mal?: boolean] {
    if (sentido() > 0) {
      if (nivel >= NIEVE) return [T.tope, true];
      if (nivel === NIEVE - 1) return [T.nieva];
      return [nivel === -1 ? T.seca : T.sube];
    }
    if (nivel <= FONDO) return [T.fondo, true];
    return [nivel === 0 ? T.inunda : T.baja];
  }
  return {
    pasa({ p }) {
      if (!p || p.c === aqui) return false;
      aqui = p.c;
      desde = tiempos.ahora();
      veces = 0;
      return amasar(p.c);
    },
    sostiene() {
      // The same hill, though the ground that goes up leaves another cell under the hand.
      if (aqui < 0 || veces >= VECES || tiempos.ahora() - desde < MAS_S) return false;
      desde = tiempos.ahora();
      veces++;
      return amasar(aqui);
    },
    olvida() {
      antes = null;
      aqui = -1;
      veces = 0;
    },
    muestra({ p }, pulsada) {
      if (pulsada && aqui >= 0)
        return { n: celda[aqui], h: alturaDe(tierra(), aqui), radio: 78 + veces * 48 };
      if (!p) return null;
      const donde = { n: celda[p.c], h: p.h, radio: 78 };
      if (!libre(mundo, p.c)) return { ...donde, texto: T.ocupada, mal: true };
      const [texto, mal] = loQuePasa(tierra()[p.c]);
      return { ...donde, texto, mal };
    },
  };
}
