/* Plant: the hand only leaves seeds. What each one is comes from where it falls. */
import { TEXTS } from '../../texts';
import { loQueCrece } from '../derivar';
import { celda, vecinas } from '../malla';
import { hojasDe, type Herramienta, type Taller } from './herramienta';

export function crearPlantar({ mundo, vista }: Taller): Herramienta {
  const { semillas, sitio } = mundo;
  /** Where this stroke has already been, and around: it does not leave a wall of trees. */
  const hechas = new Set<number>();
  return {
    pasa({ p }) {
      if (!p || semillas().has(p.c) || hechas.has(p.c)) return false;
      const que = loQueCrece(p.c, sitio());
      if (!que) return false;
      for (const c of [p.c, ...vecinas[p.c]]) hechas.add(c);
      semillas.set(new Set(semillas()).add(p.c));
      vista.motas.soltar(p.n, p.h, 7, 'hoja', hojasDe(que));
      return true;
    },
    olvida: () => hechas.clear(),
    muestra({ p }, pulsada) {
      if (!p) return null;
      const donde = { n: celda[p.c], h: p.h, radio: 22 },
        que = loQueCrece(p.c, sitio());
      if (!que) return { ...donde, texto: TEXTS.seeds.nada, mal: true };
      if (pulsada) return donde;
      return { ...donde, texto: semillas().has(p.c) ? TEXTS.seeds.ya : TEXTS.plants[que] };
    },
  };
}
