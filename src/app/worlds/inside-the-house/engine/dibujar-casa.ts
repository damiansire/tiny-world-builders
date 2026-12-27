/* One house, whole: its rooms, who lives in them, and its front, as open as it is now. */
import { limitar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';
import type { Partes } from './abertura';
import { SITIOS, SOMBRA, pararse } from './afuera/planeta';
import type { Camara } from './camara';
import { G, altoDe, anchoDe, mitadDe } from './casa';
import { pintarCarteles } from './cuarto/carteles';
import { bocaDeLaChimenea } from './cuarto/corte';
import { vaDelante } from './cuarto/pintar';
import { dibujarPolvillo } from './cuarto/polvillo';
import { type Muestra, crearDibujoDeLaMano } from './en-mano';
import { dibujarMuro, dibujarSombraDelMuro, dibujarTapa } from './fachada/abrir';
import { dibujarHumo, dibujarSoplo } from './fachada/humo';
import { crearMotas } from './motas';
import { VIVO } from './muebles/vivo';
import type { Mundo } from './mundo';
import { pisoNuevo } from './obras';
import type { DeUnaCasa, Pintadas } from './pintadas';
import { enPiso } from './proyeccion';
import { crearSuelta } from './suelta';
import type { Casa, Lienzo, NombreDeCasa } from './tipos';
import { elipse } from './trazos';
import { crearDibujoDeVecinos, vaEncima } from './vecinos/dibujar';
import { crearVecino } from './vecinos/vecino';

/** How long a house takes to grow. */
const CRECE = 0.7;
const LEJOS = 2000;

/** How it moves by itself: somebody hit it, or it just grew. */
interface Animo {
  readonly vecino: ReturnType<typeof crearVecino>;
  golpe: { readonly desde: number; readonly fuerza: number };
  casa: Casa;
  crece: { readonly desde: number; readonly antes: Casa } | null;
}
/** The one that is open, or opening, and how. */
export interface Activa {
  readonly partes: Partes;
  readonly cam: Camara;
  /** Where the screen begins, on the picture of the house. */
  readonly borde: number;
  readonly muestra: Muestra;
}

export function crearDibujoDeCasas(
  mundo: Mundo,
  pintadas: Pintadas,
  reloj: () => number,
  quieto: () => boolean,
) {
  const motas = crearMotas(quieto),
    suelta = crearSuelta(),
    mano = crearDibujoDeLaMano(suelta, reloj),
    vecinos = crearDibujoDeVecinos();
  const animos = new Map<NombreDeCasa, Animo>(
    mundo.hogares.map((h) => [
      h.id,
      { vecino: crearVecino(h), golpe: { desde: -9, fuerza: 0 }, casa: h.casa(), crece: null },
    ]),
  );
  const de = (id: NombreDeCasa): Animo => animos.get(id)!;

  /** How much of its change of size it already did: 1 is all of it. */
  function crecido(a: Animo): number {
    if (!a.crece) return 1;
    const u = (reloj() - a.crece.desde) / CRECE;
    if (u < 1) return Math.min(1.03, salePasado(limitar(u, 0, 1)));
    a.crece = null;
    return 1;
  }
  /** A floor that is new comes from under the roof, that goes up with everything over it. */
  function capa(ctx: Lienzo, p: DeUnaCasa, a: Animo, cual: 'atras' | 'adelante', k: number): void {
    const casa = p.hogar.casa();
    if (!a.crece || casa.pisos <= a.crece.antes.pisos) return pintadas.poner(ctx, p, cual, reloj());
    const corte = pisoNuevo(casa),
      baja = (1 - Math.min(1, k)) * (altoDe(casa) - altoDe(a.crece.antes));
    for (const [y, dy] of [
      [corte, 0],
      [corte - LEJOS, baja],
    ]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-LEJOS, y, 2 * LEJOS, LEJOS);
      ctx.clip();
      ctx.translate(0, dy);
      pintadas.poner(ctx, p, cual, reloj());
      ctx.restore();
    }
  }

  return {
    motas,
    mano,
    vecino: (id: NombreDeCasa) => de(id).vecino,
    golpear(id: NombreDeCasa, fuerza: number): void {
      de(id).golpe = { desde: reloj(), fuerza };
    },
    avanzar(t: number, dt: number, enLaMano: number | null): void {
      motas.avanzar(dt);
      for (const h of mundo.hogares) {
        const a = de(h.id),
          casa = h.casa();
        if (quieto()) a.vecino.llegar(enLaMano);
        else a.vecino.mover(t, dt, enLaMano);
        if (a.casa === casa) continue;
        if (!quieto()) a.crece = { desde: reloj(), antes: a.casa };
        a.casa = casa;
      }
    },
    /** Something of a house is still moving by itself. */
    seMueven: (): boolean =>
      motas.hay() ||
      mano.cayendo() ||
      pintadas.ocupadas() ||
      [...animos.values()].some((a) => a.crece || reloj() - a.golpe.desde < 1.5),
    /** `q` is how many pixels of the screen there are for each unit. */
    dibujar(ctx: Lienzo, id: NombreDeCasa, t: number, q: number, activa: Activa | null): void {
      const p = pintadas.de(id),
        { hogar, capas, lejos, cerca } = p;
      if (!capas || !lejos || !cerca) return;
      const a = de(id),
        casa = hogar.casa(),
        { muro, tapa } = activa?.partes ?? { muro: 0, tapa: 0 },
        k = crecido(a);
      ctx.save();
      pararse(ctx, SITIOS[id]);
      elipse(ctx, 26, 6, mitadDe(casa) + G + 62, 19, SOMBRA(0.34));
      const hace = reloj() - a.golpe.desde,
        tiembla = hace < 1 && !quieto() ? a.golpe.fuerza * Math.exp(-hace * 7) * Math.sin(hace * 26) * 0.03 : 0; // prettier-ignore
      ctx.scale(1 + tiembla, 1 - tiembla);
      if (a.crece) {
        const antes = anchoDe(a.crece.antes) / anchoDe(casa);
        ctx.scale(antes + (1 - antes) * k, 1);
      }

      capa(ctx, p, a, 'atras', k);
      const vivos = (delante: boolean): void => {
        for (const m of hogar.suyos())
          if (m.id !== p.con?.sin && vaDelante(m) === delante)
            VIVO[m.tipo]?.(enPiso(ctx, m.piso), m, t);
      };
      vivos(false);
      const { v } = a.vecino,
        encima = vaEncima(v, hogar);
      const vecino = (): void => {
        if (!a.crece) vecinos.dibujar(ctx, v, hogar, capas, t, q);
      };
      if (!encima) vecino();
      if (activa && !quieto()) dibujarPolvillo(ctx, hogar.charcos(), t);
      capa(ctx, p, a, 'adelante', k);
      vivos(true);
      if (encima) vecino();
      if (activa) {
        // Not before: they hang over the foot of the house, and would show under its front.
        if (muro > 0.75) {
          ctx.globalAlpha = Math.min(1, (muro - 0.75) * 4);
          pintarCarteles(ctx, hogar, activa.borde, Math.min(1, 1.45 / activa.cam.z));
          ctx.globalAlpha = 1;
        }
        mano.dibujar(ctx, { hogar, capas, q, alDia: !p.nuevas && !p.viejas }, activa.muestra, t);
      }

      const frente = muro < 0.001 && q < lejos.q * 1.12 ? lejos : cerca;
      if (muro > 0) dibujarSombraDelMuro(ctx, frente, muro);
      dibujarMuro(ctx, frente, Math.max(0, muro));
      dibujarTapa(ctx, frente, tapa);
      if (hogar.suyos().some((m) => m.tipo === 'cocina' && m.id !== p.con?.sin)) {
        const boca = bocaDeLaChimenea(casa);
        dibujarHumo(ctx, boca, t, casa.cols);
        if (a.golpe.fuerza === 1 && hace < 1.5 && !quieto()) dibujarSoplo(ctx, boca, hace);
      }
      motas.dibujar(ctx, id);
      ctx.restore();
    },
    soltar(): void {
      suelta.soltar();
      vecinos.soltar();
    },
  };
}
