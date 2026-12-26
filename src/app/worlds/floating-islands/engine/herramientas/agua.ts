/* Water: a river, or a pond where the finger does not move. */
import { TEXTS } from '../../texts';
import { libreDeCasas } from '../derivar';
import { K, enCampo, hash, ultimo } from '../suelo';
import type { Agua, Toque } from '../tipos';
import {
  GOTAS,
  MAL,
  anillo,
  type Dicho,
  type Herramienta,
  type Lugar,
  type Taller,
} from './herramienta';

const T = TEXTS.water;

export function crearAgua({ mundo, vista, no, numero }: Taller): Herramienta {
  let g: { puntos: Toque[]; trazo: Agua | null; choca: boolean; readonly n: number } | null = null;

  const enTierra = (p: Lugar) => enCampo(mundo.suelo().tierra, p.x, p.y) > 6;
  const puede = (p: Lugar) =>
    enCampo(mundo.suelo().tierra, p.x, p.y) > -76 && libreDeCasas(mundo.casas(), p.x, p.y, 22);
  function escribe(puntos: Toque[]): void {
    if (!g) return;
    const { trazo } = g,
      nuevo = { puntos };
    g.puntos = puntos;
    g.trazo = nuevo;
    mundo.agua.update((l) => [...l.filter((a) => a !== trazo), nuevo]);
  }
  return {
    empieza(p) {
      if (!enTierra(p)) return no(T.start);
      if (!puede(p)) return no(T.blocked);
      g = { puntos: [], trazo: null, choca: false, n: numero() };
      escribe([[p.x, p.y, 34]]);
      return true;
    },
    sigue(p) {
      if (!g) return;
      const u = ultimo(g.puntos),
        dx = p.x - u[0],
        dy = p.y - u[1],
        d = Math.hypot(dx, dy);
      if (d < 22) return;
      // It does not jump over what is in the way: the hand has to come back to where the water stopped.
      g.choca = !puede(p) || d > 90;
      if (g.choca) return;
      escribe([
        ...g.puntos,
        [u[0] + dx * 0.8, u[1] + dy * 0.8, 29 + 7 * hash(g.puntos.length, g.n, 301)],
      ]);
      vista.soltar(p.x, p.y * K - p.z, 3, { colores: GOTAS, r: 4, sube: 90, dura: 0.5 });
    },
    termina(p) {
      if (!g) return false;
      const [[x, y]] = g.puntos;
      if (g.puntos.length === 1) escribe([[x, y, 62]]);
      const [fx, fy] = ultimo(g.puntos);
      vista.soltar(fx, fy * K - p.z, 14, { colores: GOTAS, r: 5, sube: 150, ancho: 60 });
      vista.golpe(x, y, 40);
      return true;
    },
    olvida() {
      g = null;
    },
    dice(p): Dicho | null {
      if (g) return g.choca ? [T.blocked, true] : null;
      return !enTierra(p) ? [T.start, true] : puede(p) ? null : [T.blocked, true];
    },
    pinta(c, p, t) {
      if (!g) anillo(c, p.x, p.y * K - p.z, 36, enTierra(p) && puede(p) ? '#58c0cb' : MAL, t);
    },
  };
}
