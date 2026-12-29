/*
 * The light of the islands, when there are hours. Everything that repeats is a picture that is lit again when the
 * hour changes; what is drawn on each frame takes the color of the light on its way to the canvas.
 */
import { dibujarCascada, type Tintes } from '../../floating-islands/engine/cascada';
import type { Cosa } from '../../floating-islands/engine/cosas';
import {
  colgarLuces,
  crearDibujante,
  crearRetratos,
  dibujarPoste,
  type Retrato,
  type Retratos,
} from '../../floating-islands/engine/dibujar-cosa';
import { poner } from '../../floating-islands/engine/estampas';
import type { Escenario, Luz } from '../../floating-islands/engine/luz';
import { SUELTAS } from '../../floating-islands/engine/rocas';
import { K } from '../../floating-islands/engine/suelo';
import { bola } from '../../../drawings/pincel';
import { crearAire } from './aire';
import { crearBrillos } from './brillos';
import { OCASO, crearCielo } from './cielo';
import { BLANCO, css, mezclar, por, type Color } from './color';
import { crearEncendidas } from './encendidas';
import { crearEstampas, type Cuantas } from './estampas';
import { crearFaros, crearHalos } from './faros';
import { crearAspecto } from './gente';
import type { LuzDelDia } from './horas';
import type { Mundo } from './mundo';
import { crearTalleres, modo } from './talleres';
import { crearTono, tenir } from './tenir';

const POSTE: Retrato = { clave: 'poste', caja: [-8, -98, 8, 6], dibujar: dibujarPoste };
/** One of the rocks would be in front of the sun when it goes down. */
const LEJOS_DEL_SOL = SUELTAS.map(([x, sy, r]) =>
  Math.hypot(x - OCASO[0], sy - OCASO[1]) < 100 ? ([330, -455, r] as const) : ([x, sy, r] as const),
);
type Turno = 'cielo' | 'aire' | 'cosas' | 'suelo';
/** While the hour moves, each frame has only one of them: all in the same one is more than what a phone can do. */
const RONDA: readonly Turno[] = ['cosas', 'cielo', 'suelo', 'aire'];
/** While the hand builds, what stops the beams is looked at again after so many frames. */
const DESCANSO = 6;

export function crearLuz(
  mundo: Mundo,
  { camara, cosas, ctx, cielo, pintadas }: Escenario,
): Luz & { enCrudo(f: () => void): void } {
  const talleres = crearTalleres(),
    estampas = crearEstampas(mundo, talleres),
    retratos = conMemoria(crearRetratos()),
    fondo = crearCielo(cielo, camara, mundo, talleres),
    aire = crearAire(mundo, talleres),
    faros = crearFaros(mundo, cosas),
    halo = crearHalos(),
    aspecto = crearAspecto(mundo, talleres, estampas),
    tono = crearTono();
  const retratoDe = (o: Cosa) => (o.tipo === 'poste' ? POSTE : retratos.de(o)),
    islas = crearEncendidas(mundo, talleres, estampas, retratoDe, camara),
    dibujar = crearDibujante(ctx, estampas, retratos),
    brillar = crearBrillos(ctx, mundo, faros, halo, (i) => pintadas()[i]?.vaiven.dy ?? 0);

  let crudo = false,
    delCielo = -1,
    delAire = -1,
    ronda = 0,
    tapado: unknown = null,
    completos = false,
    descansa = 0;
  tenir(ctx, (color) => (crudo ? color : tono(color, mundo.luz())));
  /** What gives light, and what the hand marks, keeps its color. */
  function enCrudo(f: () => void): void {
    crudo = true;
    f();
    crudo = false;
  }

  /** What stops the light: the islands, and all that stands on them. */
  function tapar(): void {
    aire.tapar((g) => {
      for (const { hoja: a } of pintadas())
        if (a) g.drawImage(a.c, 0, 0, a.cw, a.ch, a.x, a.y, a.w, a.h);
      for (const o of cosas().flat()) {
        const r = retratoDe(o);
        if (!r) continue;
        const s = estampas.sinLuz(r);
        g.drawImage(s.c, o.x + s.x, o.y * K - o.z + s.y, s.w, s.h);
      }
    });
  }
  function avanzar(_: number, todo: boolean): void {
    if (completos !== retratos.completos()) {
      completos = !completos;
      tapado = null;
    }
    const ahora = mundo.paso(),
      { tapan } = mundo.rayos();
    descansa--;
    if (tapado !== tapan && (todo || descansa < 0) && pintadas().every((p) => p.escala)) {
      tapado = tapan;
      descansa = DESCANSO;
      delAire = -1;
      tapar();
    }
    const falta = {
      cielo: delCielo !== ahora,
      aire: delAire !== ahora,
      cosas: true,
      suelo: true,
    };
    do ronda = (ronda + 1) % RONDA.length;
    while (!falta[RONDA[ronda]]);
    const toca = (k: Turno): boolean => todo || RONDA[ronda] === k;
    if (falta.cielo && toca('cielo')) {
      delCielo = ahora;
      fondo.repintar();
    }
    if (falta.aire && toca('aire')) {
      delAire = ahora;
      aire.preparar();
    }
    // Nothing has its light yet: all together, or each thing would go alone through all the canvases.
    if (todo)
      estampas.preparar(
        cosas()
          .flat()
          .flatMap((o) => {
            const r = retratoDe(o);
            return r ? [[r, o.x] as const] : [];
          }),
      );
    const cuantas = (k: Turno): Cuantas => (todo ? 'todas' : toca(k) ? 'algunas' : 'ninguna');
    estampas.alDia(cuantas('cosas'));
    islas.avanzar(pintadas(), cosas(), faros(), completos, cuantas('suelo'));
  }

  /** The bulbs of a string, that shine when it gets dark. */
  function encenderFocos(o: Extract<Cosa, { tipo: 'luces' }>, t: number): void {
    const noche = mundo.oscuro();
    if (noche <= 0.05) return;
    ctx.save();
    ctx.translate(0, -o.z);
    for (const { x, y, color } of colgarLuces(o, t).focos) {
      if (noche > 0.3)
        enCrudo(() => {
          bola(ctx, x, y, 3.7, color);
          bola(ctx, x - 1, y - 1.2, 1.2, '#fff');
        });
      modo(ctx, 'lighter', noche * 0.6);
      ctx.drawImage(halo(color), x - 17, y - 17, 34, 34);
      modo(ctx, 'source-over');
    }
    ctx.restore();
  }

  let tintes: { readonly de: LuzDelDia; readonly vacio: Tintes; readonly isla: Tintes } | null =
    null;
  function tintesDeAhora() {
    const l = mundo.luz();
    if (tintes?.de !== l) tintes = { de: l, ...tintesDelAgua(l) };
    return tintes;
  }

  return {
    estampas,
    fondo,
    pintaSombras: false,
    sueltas: LEJOS_DEL_SOL,
    aspecto: {
      sombra: (c, g, salto) => enCrudo(() => aspecto.sombra(c, g, salto)),
      angie: aspecto.angie,
    },
    enCrudo,
    avanzar,
    hoja: islas.hojaDe,
    dibujarCosa(o, edad, tocada, m) {
      if (o.tipo === 'poste' && edad > 0.45) {
        ctx.save();
        ctx.translate(o.x, o.y * K - o.z);
        poner(ctx, estampas.de(POSTE.clave, POSTE.caja, POSTE.dibujar, o.x));
        ctx.restore();
        return false;
      }
      const llega = dibujar(o, edad, tocada, m);
      if (o.tipo === 'luces' && edad >= 0) encenderFocos(o, m.t);
      return llega;
    },
    cascada: (c, t) =>
      enCrudo(() => dibujarCascada(ctx, c, t, tintesDeAhora()[c.z ? 'isla' : 'vacio'])),
    aire(t, seVe) {
      aire.echar(ctx);
      brillar(t, seVe);
    },
    destruir() {
      estampas.vaciar();
      islas.destruir();
      fondo.destruir();
      aire.destruir();
      aspecto.vaciar();
      talleres.vaciar();
    },
  };
}

/** To make the name of a picture takes long for something that is asked in every frame. */
function conMemoria({ completos, de }: Retratos): Retratos {
  const hechos = new WeakMap<Cosa, Retrato>();
  return {
    completos,
    de(o) {
      const r = hechos.get(o) ?? de(o);
      if (r) hechos.set(o, r);
      return r;
    },
  };
}
/** The water that falls lets the light through: it takes the color of the sky, more or less. */
function tintesDelAgua(l: LuzDelDia): { readonly vacio: Tintes; readonly isla: Tintes } {
  const suyo: Color = por([112, 205, 216], mezclar(mezclar(...l.cosa, 0.35), BLANCO, 0.4)),
    cielo = mezclar(l.agua, BLANCO, 0.3);
  const de = (u: number) => (a: number) => css(mezclar(suyo, cielo, u), a);
  const espuma = de(0.82),
    comun = { labio: espuma(1), gota: espuma(1), pompas: [de(0.6)(1), espuma(1)] as const };
  return {
    vacio: {
      ...comun,
      cae: [
        [0, de(0.5)(1)],
        [0.45, de(0.5)(0.92)],
        [1, de(0.5)(0)],
      ],
      hilos: [
        [0, espuma(0.95)],
        [0.6, espuma(0.8)],
        [1, espuma(0)],
      ],
    },
    isla: {
      ...comun,
      cae: [[0, de(0.4)(1)]],
      hilos: [
        [0, espuma(0.95)],
        [1, espuma(0.8)],
      ],
    },
  };
}
