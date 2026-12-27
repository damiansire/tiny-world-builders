/* What the hand shows over an open house: the piece that it carries, where it would go, and what it points at. */
import { limitar } from '../../../drawings/azar';
import type { No } from './cabe';
import { TAMANOS, piesDe } from './catalogo';
import { pintarAnticipo } from './cuarto/luz';
import type { Capas } from './cuarto/pintar';
import type { Hogar } from './mundo';
import { type Obra, dibujarObras } from './obras';
import { enPiso } from './proyeccion';
import type { Suelta } from './suelta';
import type { Cosa, Lienzo, NombreDeCasa, Punto } from './tipos';

const CREMA = '#fff3d3',
  ROJO = '#ff8b78';

/** The piece that the hand carries, where it would go now. */
export interface Llevada {
  readonly q: Cosa;
  readonly no: No | null;
  /** Out of the house it goes nowhere: it is seen here, by its foot. */
  readonly en: Punto | null;
  /** When it was taken. */
  readonly desde: number;
}
/** The hand writes it, and each frame draws it. */
export interface Muestra {
  lleva: Llevada | null;
  /** The one that it would put, if it was let go here. */
  fantasma: { readonly q: Cosa; readonly no: No | null } | null;
  /** The one that is under it. `mal` if it is going to take it away. */
  senalada: { readonly m: Cosa; readonly mal: boolean } | null;
  /** Where the house can grow, and which one of them is under it. */
  obras: boolean;
  obra: Obra | null;
  /** From outside, the house under it. */
  casa: NombreDeCasa | null;
}
export const NADA: Muestra = {
  lleva: null,
  fantasma: null,
  senalada: null,
  obras: false,
  obra: null,
  casa: null,
};

/** A piece that was just let go. */
interface Caida {
  readonly m: Cosa;
  readonly desde: number;
}
const CAE = 0.42,
  EN_EL_AIRE = 0.09;

export interface Donde {
  readonly hogar: Hogar;
  readonly capas: Capas;
  readonly q: number;
  /** The pictures already show everything that there is. */
  readonly alDia: boolean;
}
export function crearDibujoDeLaMano(suelta: Suelta, reloj: () => number) {
  let caidas: Caida[] = [];

  function dibujarCaidas(ctx: Lienzo, { hogar, capas, q, alDia }: Donde): void {
    caidas = caidas.filter(
      ({ m, desde }) => (reloj() - desde < CAE || !alDia) && hogar.cosas().includes(m),
    );
    for (const { m, desde } of caidas) {
      const u = reloj() - desde,
        // It gets to its place, and then it gives a bit.
        cede = Math.max(0, u - EN_EL_AIRE);
      suelta.dibujar(ctx, m, hogar, capas, q, {
        alza: Math.max(0, 1 - u / EN_EL_AIRE) * 10,
        estira: 1 - Math.sin(cede * 21) * Math.exp(-cede * 10) * 0.16,
      });
    }
  }
  function dibujarLlevada(
    ctx: Lienzo,
    { q: m, no, en, desde }: Llevada,
    { hogar, capas, q }: Donde,
    t: number,
  ): void {
    if (en) return suelta.dibujar(ctx, m, hogar, capas, q, { en, borde: CREMA });
    const { va } = TAMANOS[m.tipo],
      enElPiso = va === 'suelo' || va === 'plana';
    if (enElPiso) {
      // Exactly what it is going to take of the floor.
      const { x0, x1, z0, z1 } = piesDe(m),
        color = no ? 'rgba(255,110,90,.4)' : 'rgba(40,16,56,.4)';
      enPiso(ctx, m.piso).acostada(0, x0 - 3, x1 + 3, z0 - 3, z1, color, 0);
    }
    suelta.dibujar(ctx, m, hogar, capas, q, {
      alza: enElPiso ? 11 * limitar((reloj() - desde) * 9, 0, 1) : 0,
      estira: 1 + Math.sin(t * 7) * 0.012,
      borde: no ? ROJO : CREMA,
      alfa: no ? 0.8 : 1,
    });
  }

  return {
    caer(m: Cosa): void {
      caidas.push({ m, desde: reloj() });
    },
    cayendo: () => caidas.length > 0,
    dibujar(ctx: Lienzo, donde: Donde, muestra: Muestra, t: number): void {
      const { hogar, capas, q } = donde,
        { lleva, fantasma, senalada } = muestra,
        casa = hogar.casa(),
        propuesta = lleva ?? fantasma;
      dibujarCaidas(ctx, donde);
      if (propuesta && !propuesta.no) pintarAnticipo(ctx, casa, propuesta.q);
      if (lleva) dibujarLlevada(ctx, lleva, donde, t);
      else if (fantasma)
        suelta.dibujar(ctx, fantasma.q, hogar, capas, q, {
          borde: fantasma.no ? ROJO : CREMA,
          alfa: 0.62,
        });
      else if (senalada)
        suelta.dibujar(ctx, senalada.m, hogar, capas, q, { borde: senalada.mal ? ROJO : CREMA });
      if (muestra.obras) dibujarObras(ctx, casa, muestra.obra, t);
    },
  };
}
