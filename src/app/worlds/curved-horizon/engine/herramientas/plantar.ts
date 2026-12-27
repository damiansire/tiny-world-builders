/* Plant: the hand sows, and the place decides what grows. */
import { TEXTS } from '../../texts';
import type { Lugar } from '../apuntar';
import { brotes } from '../derivar';
import { ALZA, MU, MV, lejos, mod } from '../mapa';
import type { Planta } from '../tipos';
import { GOTAS, HOJAS, type Herramienta, type Taller } from './herramienta';

/** How far one plant is from the next: in the same stroke, and from any other one. */
const SEGUIDAS = 52,
  JUNTAS = 26;

export function crearPlantar({ mundo, vista, siguiente, numero }: Taller): Herramienta {
  let ultima: Lugar | null = null;
  const nace = ({ u, v }: Lugar): Planta | undefined =>
    brotes([{ id: siguiente(), u: mod(u, MU), v: mod(v, MV) }], mundo.entorno())[0];
  return {
    pasa({ p }) {
      if (!p || (ultima && Math.hypot(p.u - ultima.u, p.v - ultima.v) < SEGUIDAS)) return false;
      const planta = nace(p),
        hay = mundo.semillas();
      if (!planta) return false;
      const { u, v, tipo } = planta;
      if (hay.some((s) => Math.hypot(lejos(s.u, u, MU), lejos(s.v, v, MV)) < JUNTAS)) return false;
      mundo.semillas.set([...hay, { id: numero(), u, v }]);
      ultima = p;
      vista.motas.soltar(p.u, p.v, p.nivel * ALZA, 7, tipo === 'nenufar' ? GOTAS : HOJAS, 4);
      return true;
    },
    olvida() {
      ultima = null;
    },
    muestra(ctx, { p }, _t, pulsada) {
      if (!p) return null;
      const planta = nace(p);
      if (!planta) return [TEXTS.seeds.none, true];
      if (!pulsada) {
        vista.camara.enMundo(p.u, p.v, p.nivel * ALZA);
        ctx.globalAlpha = 0.7;
        vista.plano.estampar(ctx, vista.sellos.planta(planta.tipo, planta.id), planta.e * 1.08);
        ctx.globalAlpha = 1;
      }
      return [TEXTS.seeds.grows(TEXTS.plants[planta.tipo])];
    },
  };
}
