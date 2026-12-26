/*
 * How the ship sails. It has a place and a direction, and nothing else: going forward moves the place along the
 * ground and carries the direction with it, so there is no north to keep and no pole to be careful with.
 */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { aLaIzquierda, girar, hacia, ir, lejos, llevar, type V3 } from './esfera';
import { en } from './inicio';
import type { Motas } from './motas';
import type { Mundo } from './mundo';
import { altoEn } from './suelo';

/** Units per second. */
const CORRE = 330;
/** It only goes where the floor is lower than this. */
export const CALADO = 0.3;
/** To go around an island, it tries to turn this much. */
const RODEOS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.55, -1.55];
/** What the hand asks for: each one from -1 to 1. The left is positive. */
export interface Timon {
  readonly gira: number;
  readonly gas: number;
}
export type Barco = ReturnType<typeof crearNave>;

export function crearNave(mundo: Mundo, motas: Motas) {
  const p = en(-210, -640);
  const nave = {
    p,
    d: hacia(p, en(-120, 0)),
    v: 0,
    /** Where it goes by itself, and whether the hand is still pointing there. */
    meta: null as V3 | null,
    pide: false,
    /** For how long it has been still, in seconds. */
    quieta: 9,
    balanceo: 0,
    /** All that it went, in units. */
    avance: 0,
  };
  /** Where it goes when it is left on land. */
  let agua: V3 | null = null;
  const hondoEn = (q: V3) => altoEn(q, mundo.islas());

  function aLaMeta(meta: V3): Timon {
    const d = lejos(nave.p, meta);
    if (d < 34) {
      nave.meta = null;
      return { gira: 0, gas: 0 };
    }
    const a = aLaIzquierda(nave.p, nave.d, hacia(nave.p, meta));
    return {
      gira: limitar(a * 2.2, -1, 1),
      gas: Math.min(1, d / 190) * (Math.abs(a) > 1.5 ? 0.35 : 1),
    };
  }
  function mover(a: V3, d: V3): void {
    nave.d = llevar(d, nave.p, a);
    nave.p = a;
  }
  /** Ahead, or a little to a side when there is land. It looks as far as its bow, or as its stern going back. */
  function avanzar(dt: number): void {
    for (const a of RODEOS) {
      const d = girar(nave.d, nave.p, a);
      if (hondoEn(ir(nave.p, d, Math.sign(nave.v) * 46)) >= CALADO) continue;
      const va = nave.v * (Math.cos(a) * 0.9 + 0.1) * dt;
      mover(ir(nave.p, d, va), a ? girar(nave.d, nave.p, Math.sign(a) * 1.4 * dt) : nave.d);
      nave.avance += va;
      return;
    }
    if (nave.v > 60) motas.gotas(nave.p, 4, 5);
    nave.v = 0;
    if (!nave.pide) nave.meta = null;
  }
  /** The nearest water: it looks around, farther and farther. */
  function buscarAgua(): V3 | null {
    for (let r = 40; r < 1800; r += 40)
      for (let k = 0; k < 24; k++) {
        const q = ir(nave.p, girar(nave.d, nave.p, (k / 24) * TAU), r);
        if (hondoEn(q) <= CALADO) return q;
      }
    return null;
  }
  /** The ground that rises under the ship pushes it out to sea, also from a hole where all around is higher. */
  function salirDeTierra(dt: number): void {
    if (hondoEn(nave.p) <= CALADO) {
      agua = null;
      return;
    }
    if (!agua || hondoEn(agua) > CALADO) agua = buscarAgua();
    mover(ir(nave.p, agua ? hacia(nave.p, agua) : nave.d, 260 * dt), nave.d);
  }
  return Object.assign(nave, {
    navegar(dt: number, timon: Timon | null): void {
      if (timon) nave.meta = null;
      const { gira, gas } = timon ?? (nave.meta ? aLaMeta(nave.meta) : { gira: 0, gas: 0 });
      nave.d = girar(nave.d, nave.p, gira * 1.7 * dt);
      const inclina = gira * Math.min(1, nave.v / 160) * 0.2;
      nave.balanceo += (inclina - nave.balanceo) * Math.min(1, dt * 5);
      nave.v += (gas * CORRE - nave.v) * Math.min(1, dt * (gas ? 1.6 : 1.9));
      if (Math.abs(nave.v) > 2) avanzar(dt);
      salirDeTierra(dt);
      // It also turns without going anywhere, and has to be seen.
      nave.quieta = gira || Math.abs(nave.v) > 14 ? 0 : nave.quieta + dt;
    },
    /** Goes there while the hand asks for it, and a little more when it lets go. */
    irA(q: V3): void {
      if (lejos(q, nave.p) >= 46) nave.meta = q;
    },
    soltar(): void {
      nave.pide = false;
      if (nave.meta && lejos(nave.meta, nave.p) > 700)
        nave.meta = ir(nave.p, hacia(nave.p, nave.meta), 420);
    },
  });
}
