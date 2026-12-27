/* House: a tap on the ground builds one, and a tap on a house adds a floor. */
import { TARDA_UN_PISO_S, loQueTarda } from '../../../../drawings/casas';
import { TEXTS } from '../../texts';
import type { Cosa } from '../a-la-vista';
import type { Lugar } from '../apuntar';
import { PROFUNDA } from '../derivar';
import { ALZA, C, NU, NV, celda, mod } from '../mapa';
import type { Casa, Estilo } from '../tipos';
import {
  CREMA,
  ROJO,
  bloqueada,
  marcar,
  type Herramienta,
  type Punta,
  type Taller,
} from './herramienta';

const T = TEXTS.house;
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
const ANCHO: Readonly<Record<Estilo, number>> = { gema: 132, hongo: 128, taller: 136 },
  CELDAS = 3,
  PISOS = 4;
/** Where it looks for a place when it does not fit under the hand, the nearest first. */
const CERCA = [
  [0, 0],
  [0, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [1, -1],
  [-1, -1],
  [0, -2],
  [2, 0],
  [-2, 0],
  [1, 1],
  [-1, 1],
  [2, -1],
  [-2, -1],
] as const;
interface Plan {
  /** Why it does not fit there. */
  readonly no: string | null;
  readonly casa: Casa;
  readonly celdas: readonly number[];
  readonly nivel: number;
}

export function crearCasa({ mundo, vista, frame, siguiente, numero }: Taller): Herramienta {
  const { casas, tierra, camino } = mundo,
    { plano, sellos, tiempos, motas, camara, aLaVista } = vista;

  function planEn(i: number, j: number): Plan {
    const estilo = (ESTILOS.find((e) => e === frame.variant('casa')) ?? 'gema') satisfies Estilo,
      id = siguiente(),
      t = tierra(),
      nivel = t[celda(i, j)];
    const celdas = Array.from({ length: CELDAS * PROFUNDA }, (_, k) =>
        celda(i + (k % CELDAS), j + Math.floor(k / CELDAS)),
      ),
      hay = (si: (c: number) => unknown) => celdas.some(si);
    const no = hay((c) => bloqueada(mundo, c))
      ? T.built
      : hay((c) => mundo.agua()[c])
        ? T.water
        : hay((c) => camino()[c])
          ? T.path
          : hay((c) => t[c] !== nivel)
            ? T.uneven
            : null;
    const casa: Casa = {
      id,
      i: mod(i, NU),
      j: mod(j, NV),
      an: CELDAS,
      ancho: ANCHO[estilo],
      pisos: 1,
      estilo,
      c: id + 2,
    };
    return { no, casa, celdas, nivel };
  }
  /** Where it fits, as near as it can be to the hand. */
  function plan(p: Lugar): Plan {
    const i = Math.round(p.u / C - CELDAS / 2),
      planes = CERCA.map(
        ([a, b]) =>
          () =>
            planEn(i + a, p.j + b),
      );
    for (const f of planes) {
      const x = f();
      if (!x.no) return x;
    }
    return planes[0]();
  }
  /** As it is now: what is seen can be one frame older, and two taps can come in one. */
  const deAhora = (o: Cosa) => o.casa && casas().find((h) => h.id === o.casa!.id),
    sobre = (q: Punta) => aLaVista.en(q, deAhora);

  return {
    /** Only where the finger goes up. */
    pasa: () => false,
    suelta(q) {
      const donde = sobre(q),
        vieja = donde && deAhora(donde);
      if (vieja) {
        if (vieja.pisos >= PISOS) return false;
        const alta: Casa = { ...vieja, pisos: vieja.pisos + 1 };
        casas.update((hs) => hs.map((h) => (h.id === alta.id ? alta : h)));
        tiempos.armar(alta.id, alta, loQueTarda(alta) - TARDA_UN_PISO_S);
        return true;
      }
      if (!q.p) return false;
      const { no, casa, nivel } = plan(q.p);
      if (no) return false;
      casas.update((hs) => [...hs, { ...casa, id: numero() }]);
      tiempos.armar(casa.id, casa);
      for (const x of [0.2, 0.5, 0.8])
        motas.soltar(
          (casa.i + CELDAS * x) * C,
          casa.j * C,
          nivel * ALZA,
          6,
          [CREMA, '#ecd8ab', '#dbb08a'],
          7,
        );
      return true;
    },
    olvida: () => undefined,
    muestra(ctx, q, t) {
      const vieja = sobre(q),
        casa = vieja?.casa;
      if (casa) {
        if (casa.pisos >= PISOS) return [T.top, true];
        if (tiempos.armado(casa.id) !== null) return null;
        aLaVista.pisar(vieja);
        ctx.globalAlpha = 0.5 + 0.12 * Math.sin(t * 6);
        plano.estampar(ctx, sellos.casa({ ...casa, pisos: casa.pisos + 1 }));
        ctx.globalAlpha = 1;
        return [T.floor];
      }
      if (!q.p) return null;
      const x = plan(q.p),
        s = sellos.casa(x.casa);
      marcar(ctx, vista, x.celdas, x.nivel, x.no ? ROJO : CREMA);
      camara.enMundo((x.casa.i + CELDAS / 2) * C, x.casa.j * C + 7, x.nivel * ALZA);
      ctx.globalAlpha = x.no ? 0.55 : 0.82;
      plano.estampar(ctx, x.no ? sellos.enRojo(s) : s);
      ctx.globalAlpha = 1;
      return x.no ? [x.no, true] : null;
    },
  };
}
