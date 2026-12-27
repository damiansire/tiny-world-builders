/* House: a new one where it fits, near the hand, or one more floor. */
import type { Lienzo } from '../../../../drawings/pincel';
import { azar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { dibujarCasa, edadConPisos } from '../casas';
import { claveDe } from '../cosas';
import { NIEVE, miraAlCamino } from '../derivar';
import { DE_OBRA } from '../lugares';
import { celda, vecinas, vueltasDe } from '../malla';
import type { Mundo } from '../mundo';
import { alturaDe } from '../relieve';
import type { Casa, Estilo } from '../tipos';
import { dot, tangente } from '../vector';
import { CAL, POLVO, type Herramienta, type Punta, type Taller } from './herramienta';

export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
export const PISOS = 4;
const T = TEXTS.house;
/** How many places around the hand are tried. */
const INTENTOS = 12;

interface Plan {
  readonly casa: Casa;
  /** It is there already: it gets another floor. */
  readonly ya: boolean;
  /** Why not. */
  readonly no?: string;
}

/** Why a house does not fit there, if it does not. Its yard has to be free too. */
export function noCabe(mundo: Mundo, c: number): string | undefined {
  const tierra = mundo.tierra(),
    suelo = [c, ...vecinas[c]];
  if (suelo.some((x) => DE_OBRA.has(x))) return T.obra;
  if (suelo.some((x) => mundo.solares().has(x))) return T.cerca;
  if (suelo.some((x) => mundo.agua().has(x))) return T.agua;
  if (tierra[c] >= NIEVE) return T.nieve;
  if (suelo.some((x) => tierra[x] !== tierra[c])) return T.desparejo;
  return suelo.some((x) => mundo.camino().has(x)) ? T.camino : undefined;
}

export function crearCasa({ mundo, vista, frame }: Taller): Herramienta {
  const { casas, camino, tierra } = mundo,
    { apuntar, camara, motas, tiempos, volumen } = vista;
  let plan: Plan | null = null,
    /** A number is never used again: what was of the old house is not of the new one. */
    ultima = 0;

  /** Nobody has to hit the exact spot: the nearest one where it fits is good. */
  function planear({ x, y, p }: Punta): Plan | null {
    const ya = apuntar.cosa(x, y)?.casa;
    if (ya) return { casa: ya, ya: true, no: ya.pisos >= PISOS ? T.tope : undefined };
    if (!p) return null;
    const cerca = vueltasDe(p.c, 2)
        .flat()
        .sort((a, b) => dot(celda[b], p.n) - dot(celda[a], p.n))
        .slice(0, INTENTOS),
      c = cerca.find((q) => !noCabe(mundo, q)) ?? p.c;
    const casa = {
      id: 1 + casas().reduce((a, h) => Math.max(a, h.id), ultima),
      c,
      estilo: frame.variant('casa') as Estilo,
      ancho: 98 + Math.round(azar(c) * 20),
      pisos: 1,
      giro: tangente(celda[c], camara.desver([0, -1, 0.15])),
    };
    return { casa, ya: false, no: noCabe(mundo, c) };
  }
  function construir({ casa, ya }: Plan): void {
    const n = celda[casa.c],
      h = alturaDe(tierra(), casa.c),
      clave = claveDe.casa(casa.id);
    if (!ya) {
      ultima = casa.id;
      casas.update((hs) => [...hs, casa]);
      motas.soltar(n, h, 16, 'polvo', POLVO, 1.6);
      return;
    }
    casas.update((hs) => hs.map((x) => (x.id === casa.id ? { ...x, pisos: x.pisos + 1 } : x)));
    // The floor is there at once, and only the roof is still moving.
    tiempos.renacer(clave, edadConPisos(casa.pisos));
    tiempos.golpear(clave);
    motas.soltar(n, h + 40, 10, 'polvo', CAL);
  }
  return {
    pasa: () => false,
    suelta(q) {
      const x = planear(q);
      if (!x || x.no) return false;
      construir(x);
      return true;
    },
    olvida() {
      plan = null;
    },
    muestra(q) {
      plan = planear(q);
      if (!plan) return null;
      const { casa, ya, no } = plan;
      return {
        n: celda[casa.c],
        h: alturaDe(tierra(), casa.c),
        radio: 66,
        texto: no ?? (ya ? T.piso : T.nueva),
        mal: !!no,
      };
    },
    fantasma(ctx: Lienzo, t: number) {
      if (!plan || plan.no || plan.ya) return;
      const { casa } = plan;
      volumen.pararse(
        ctx,
        celda[casa.c],
        miraAlCamino(casa, camino()).f,
        alturaDe(tierra(), casa.c),
      );
      volumen.f.alfa = 0.62 + Math.sin(t * 5) * 0.08;
      dibujarCasa(volumen, casa);
      volumen.f.alfa = ctx.globalAlpha = 1;
      volumen.recto();
    },
  };
}
