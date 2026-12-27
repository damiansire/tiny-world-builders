/* All that is outside but the houses: what never moves goes in one layer, and the rest around the houses. */
import type { Casa, Lienzo } from '../tipos';
import { pintarAire } from './cielo';
import type { SeVe } from './planeta';
import { CERCA, LEJOS, crearPlantas } from './plantas';
import { crearObras, dondeAngie, pintarAngie, pintarPaseantes } from './quienes';
import { pintarSuelo } from './suelo';

/** Down to here, plants are right in front of the houses: they go away when one opens. */
const AL_PIE = 215;

export interface Momento {
  readonly t: number;
  /** How many pixels of the screen there are for each unit, seen from outside. */
  readonly q: number;
  readonly seVe: SeVe;
}
export function crearAfuera() {
  const plantas = crearPlantas(),
    obras = crearObras();
  return {
    obras,
    fondo(ctx: Lienzo, casas: readonly Casa[]): void {
      pintarAire(ctx);
      pintarSuelo(ctx, casas);
    },
    /** What is behind the houses. */
    detras(ctx: Lienzo, { t, q, seVe }: Momento): void {
      for (const p of LEJOS) if (seVe(p)) plantas.dibujar(ctx, p, t, q);
      obras.enElSuelo(ctx, 'baliza', seVe);
    },
    alPie(ctx: Lienzo, { t, q, seVe }: Momento): void {
      for (const p of CERCA) if (p.baja < AL_PIE && seVe(p)) plantas.dibujar(ctx, p, t, q);
    },
    /** What is in front of the houses, and Angie among the plants. */
    delante(ctx: Lienzo, { t, q, seVe }: Momento): void {
      const { baja } = dondeAngie(t);
      let falta = true;
      for (const p of CERCA) {
        if (p.baja < AL_PIE) continue;
        if (falta && p.baja > baja) {
          pintarAngie(ctx, t);
          falta = false;
        }
        if (seVe(p)) plantas.dibujar(ctx, p, t, q);
      }
      pintarPaseantes(ctx, t, seVe);
    },
    soltar: plantas.soltar,
  };
}
