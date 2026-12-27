/* Land: the ground goes one step up or down. Lower than the plain there is water. */
import { TEXTS } from '../../texts';
import type { Lugar } from '../apuntar';
import { ALZA, C, NU, NV, TOPE, celda, columna, fila, mod } from '../mapa';
import {
  AGUA,
  CREMA,
  GOTAS,
  TIERRA,
  bloqueada,
  marcar,
  type Herramienta,
  type Taller,
} from './herramienta';

const T = TEXTS.land;
/** What a stroke does. It goes on doing the same until the finger is up. */
interface Plan {
  readonly que: 'sube' | 'baja' | 'cava' | 'tapa';
  /** The level it started from. Only that one changes. */
  readonly de: number;
}

/** The cells of a round brush. */
export function brocha(p: Lugar, radio: number): number[] {
  const out = [p.c],
    n = Math.ceil(radio);
  for (let b = -n; b <= n; b++)
    for (let a = -n; a <= n; a++) {
      const du = (p.i + a + 0.5) * C - p.u,
        dv = (p.j + b + 0.5) * C - p.v,
        c = celda(p.i + a, p.j + b);
      if (c !== p.c && Math.hypot(du, dv) < radio * C) out.push(c);
    }
  return out;
}
/** The nearest turn of a cell that is seen from `p`. */
const cerca = (c: number, p: Lugar): readonly [i: number, j: number] => [
  p.i + mod(columna(c) - p.i + NU / 2, NU) - NU / 2,
  p.j + mod(fila(c) - p.j + NV / 2, NV) - NV / 2,
];

export function crearTierra({ mundo, vista, frame }: Taller): Herramienta {
  const { tierra, fuentes, camino } = mundo;
  let plan: Plan | null = null;

  function planEn(p: Lugar): Plan {
    if (frame.variant('tierra') === 'sube')
      return { que: fuentes()[p.c] && !camino()[p.c] ? 'tapa' : 'sube', de: p.nivel };
    return { que: p.nivel ? 'baja' : 'cava', de: p.nivel };
  }
  function celdas(p: Lugar, x: Plan): number[] {
    const t = tierra(),
      w = fuentes(),
      cs = brocha(p, 1.5).filter((c) => !bloqueada(mundo, c));
    if (x.que === 'tapa') return cs.filter((c) => w[c]);
    if (x.que === 'cava') return cs.filter((c) => !t[c] && !w[c]);
    if (x.que === 'sube' && x.de >= TOPE) return [];
    return cs.filter((c) => t[c] === x.de);
  }
  return {
    pasa({ p }) {
      if (!p) return false;
      plan ??= planEn(p);
      const cs = celdas(p, plan),
        { motas, surgir } = vista;
      if (!cs.length) return false;
      if (plan.que === 'cava' || plan.que === 'tapa') {
        const w = fuentes().slice();
        for (const c of cs) w[c] = plan.que === 'cava' ? 1 : 0;
        fuentes.set(w);
        motas.soltar(p.u, p.v, p.nivel * ALZA, 8, plan.que === 'cava' ? GOTAS : TIERRA);
        return true;
      }
      const { de } = plan,
        a = de + (plan.que === 'sube' ? 1 : -1),
        t = tierra().slice();
      for (const c of cs) t[c] = a;
      tierra.set(t);
      surgir.mover(cs, de, a);
      for (const c of cs.slice(0, 5)) {
        const [i, j] = cerca(c, p);
        motas.soltar((i + 0.5) * C, j * C, Math.min(a, de) * ALZA, 3, TIERRA, 6);
      }
      return true;
    },
    olvida() {
      plan = null;
    },
    muestra(ctx, { p }, _t, pulsada) {
      if (!p) return null;
      const x = plan ?? planEn(p),
        cs = celdas(p, x);
      if (x.que === 'sube' && x.de >= TOPE) return [T.top, true];
      if (pulsada) return null;
      // There is water already.
      if (!cs.length && x.que === 'cava' && fuentes()[p.c]) return null;
      if (!cs.length) return [T.built, true];
      const alza = x.que === 'sube' ? ALZA : x.que === 'baja' ? -ALZA * 0.4 : 0,
        color = x.que === 'cava' ? AGUA : x.que === 'baja' ? '#c39076' : CREMA;
      marcar(ctx, vista, cs, p.nivel, color, alza);
      return [T[x.que]];
    },
  };
}
