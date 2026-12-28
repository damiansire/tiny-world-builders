/*
 * The ground is stretched with the hand: what comes out of the sea is as high as the place where the stroke began, so a
 * meadow goes on as a meadow. It is a row of pushes, with none of them where there was that much land already.
 */
import { escalon } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import type { Lugar } from '../apuntar';
import { hacia, ir, lejos, mezcla, ronda, type V3 } from '../esfera';
import { esDeObra } from '../inicio';
import { ALTURA, altoEn, nivelEn } from '../suelo';
import type { Empuje, Isla } from '../tipos';
import { marcar, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.land;
/** The level of a meadow. The sea and a beach go on as one: a beach alone would not be seen. */
const PRADERA = 2;
/** How high a push goes to get to each level, from the meadow up. */
const HASTA = [1, 2.05, 3.05, 4.05] as const;
/** How wide a push is, how much of it is land in the sea, and how far it is from the next one. */
const RADIO = 115,
  SE_VE = RADIO * 0.72,
  PASO = 50;
/** At most this many come out of one move of the hand. */
const DE_UNA_VEZ = 24;
/** How long each one takes to come up, in seconds, and how often that is worked out, at most. */
const SALE = 0.35,
  CADA = 0.03;

/** A push that comes up: how it will be, how high the ground was there, and since when. */
interface Brote {
  readonly b: Empuje;
  readonly f0: number;
  readonly desde: number;
}
/** What decides whether a push goes somewhere: the level that is stretched, over which ground, and what came up. */
interface Suelo {
  readonly nivel: number;
  /** As they were before the stroke. */
  readonly islas: readonly Isla[];
  readonly brotes: readonly Brote[];
}
interface Estiron extends Suelo {
  readonly trazo: number;
  /** What was written before the stroke. */
  readonly base: readonly Empuje[];
  readonly brotes: Brote[];
  /** The last place of the hand, with land there or not. */
  ultimo: V3;
  mal: boolean;
  /** When it was last written, and whether some push was still coming up. */
  escrito: number;
  crece: boolean;
}

export function crearEstirar({ mundo, vista, numero, sacudir }: Taller): Herramienta {
  const { tiempos, motas, quieto } = vista;
  let g: Estiron | null = null,
    /** The hand let go of it, and it is still coming up. */
    suelta: Estiron | null = null;

  function escribir(e: Estiron, ya = quieto()): void {
    const ahora = tiempos.ahora();
    e.escrito = ahora;
    e.crece = false;
    const suyos = e.brotes.map(({ b, f0, desde }) => {
      const k = ya ? 1 : escalon(0, SALE, ahora - desde);
      if (k >= 1) return b;
      e.crece = true;
      return { ...b, alto: mezcla(f0, b.alto, k) };
    });
    mundo.tierra.set([...e.base, ...suyos]);
  }
  /** A stroke that would begin there. */
  const sueloEn = ({ nivel }: Lugar) => ({
    nivel: Math.max(PRADERA, nivel),
    islas: mundo.islas(),
    brotes: [],
  });
  /** There is that much ground already, all around. */
  const cubierto = ({ islas, nivel, brotes }: Suelo, p: V3): boolean =>
    brotes.some(({ b }) => lejos(b.p, p) < PASO * 0.95) ||
    [p, ...ronda(p, RADIO * 0.55, 8)].every((q) => nivelEn(q, islas) >= nivel);
  /** Every building that stays is on a meadow or higher: only a hill would move its ground. */
  const estorba = (s: Suelo, p: V3): boolean =>
    s.nivel > PRADERA && esDeObra(p, RADIO * 0.62) && !cubierto(s, p);
  function brotar(e: Estiron, p: V3): void {
    e.mal = estorba(e, p);
    if (e.mal || cubierto(e, p)) return;
    const b = {
      id: numero(),
      p,
      r: RADIO,
      alto: HASTA[e.nivel - PRADERA],
      baja: false,
      trazo: e.trazo,
    };
    // On the slope of something higher it does not come down to its height: it is there already.
    e.brotes.push({ b, f0: Math.min(b.alto, altoEn(p, e.islas)), desde: tiempos.ahora() });
    e.crece = true;
    if (nivelEn(p, e.islas)) motas.polvo(p, ALTURA[e.nivel], 3, 60);
    else motas.gotas(p, 4, 10, 60);
  }
  function asentar(): void {
    if (suelta) escribir(suelta, true);
    suelta = null;
  }

  return {
    pasa({ p }) {
      if (!p) return false;
      if (!g) {
        g = {
          trazo: numero(),
          ...sueloEn(p),
          base: mundo.tierra(),
          ultimo: p.p,
          mal: false,
          escrito: -1,
          crece: false,
        };
        brotar(g, p.p);
      }
      for (let k = 0; k < DE_UNA_VEZ && lejos(g.ultimo, p.p) >= PASO; k++) {
        g.ultimo = ir(g.ultimo, hacia(g.ultimo, p.p), PASO);
        brotar(g, g.ultimo);
      }
      return false;
    },
    suelta() {
      if (!g?.brotes.length) return false;
      escribir(g);
      suelta = g;
      const { p } = g.brotes[g.brotes.length - 1].b;
      motas.anillo({ p, r: SE_VE, crece: 150, dura: 1.6, fuerte: true });
      motas.polvo(p, ALTURA[g.nivel], 8, 90);
      sacudir(p, RADIO * 1.5, 1);
      return true;
    },
    olvida() {
      g = null;
    },
    avanza() {
      const e = g ?? suelta;
      if (e?.crece && tiempos.ahora() - e.escrito >= CADA) escribir(e);
      if (!suelta?.crece) suelta = null;
    },
    seMueve: () => suelta !== null,
    asienta: asentar,
    muestra(c, q) {
      const mal = g ? g.mal : !!q?.p && estorba(sueloEn(q.p), q.p.p);
      if (q?.p) marcar(c, vista, q.p.p, ALTURA[q.p.nivel], SE_VE, !mal);
      if (mal) return [T.built, true];
      if (g) return [g.brotes.length ? T.grows : T.outwards];
      return q?.p ? [q.p.nivel ? T.stretch : T.fresh] : null;
    },
  };
}
