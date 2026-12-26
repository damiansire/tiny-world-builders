/* The small ships that move in: one for each house that has a path to its door. */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { dibujarCara, dibujarFuego } from './dibujos/nave';
import type { Estampas } from './estampas';
import { poner } from './lienzo';
import type { Mundo } from './mundo';
import { azar, mez } from './numeros';
import { puertaDe } from './porte';
import { CP, NIVEL, en, lejos } from './suelo';
import type { Casa, Lienzo } from './tipos';

export interface Nave {
  readonly id: number;
  casa: Casa;
  x: number;
  y: number;
  /** How high it flies over the ground. */
  z: number;
  /** Where it goes. */
  tx: number;
  ty: number;
  /** To which side it looks, from -1 to 1. */
  mira: number;
  espera: number;
  estado: 'llega' | 'vive' | 'seVa';
}
/** How high it comes from, and from where it is not seen any more. */
const DE_ALTO = 520,
  SE_PIERDE = 700;
/** How far from the ground it floats. */
const FLOTA = 13;

/** With more floors it is still the same one, and in another place it is not. */
const esLaMisma = (a: Casa, b: Casa): boolean => a.id === b.id && a.x === b.x && a.y === b.y;

export type Naves = ReturnType<typeof crearNaves>;
export function crearNaves(mundo: Mundo, estampas: Estampas, aterriza: (n: Nave) => void) {
  /** A ship that goes away is not of its house any more: another one can have the same number. */
  let naves: readonly Nave[] = [];
  let primeros = true,
    ahora = 0;

  /** It lands beside the door. The ones of the first moment were always there. */
  function mudar(casa: Casa, yaEsta: boolean): void {
    const [px, py] = puertaDe(casa),
      tx = px + 34,
      ty = py + 16;
    naves = [
      ...naves,
      {
        id: casa.id,
        casa,
        x: yaEsta ? tx : tx - 454,
        y: yaEsta ? ty : ty - 436,
        z: yaEsta ? 0 : DE_ALTO,
        tx,
        ty,
        mira: 0,
        espera: yaEsta ? azar(casa.id, 91) * 4 : 3,
        estado: yaEsta ? 'vive' : 'llega',
      },
    ];
  }
  function llegar(n: Nave, dt: number): void {
    const f = 1 - Math.exp(-dt * 2.6);
    n.x = mez(n.x, n.tx, f);
    n.y = mez(n.y, n.ty, f);
    n.z *= 1 - f;
    if (n.z >= 5) return;
    n.z = 0;
    n.estado = 'vive';
    aterriza(n);
  }
  function pasear(n: Nave, dt: number): void {
    const dx = n.tx - n.x,
      dy = (n.ty - n.y) / CP,
      falta = Math.hypot(dx, dy);
    if (falta > 3) {
      const v = Math.min(44, falta * 1.6);
      n.x += (dx / falta) * v * dt;
      n.y += (dy / falta) * v * dt * CP;
      n.mira = mez(n.mira, limitar(dx / 30, -1, 1), Math.min(1, dt * 5));
      return;
    }
    n.mira = mez(n.mira, 0, Math.min(1, dt * 3));
    n.espera -= dt;
    if (n.espera >= 0) return;
    const vez = Math.floor(ahora * 10),
      a = azar(vez, n.id, 2) * TAU,
      r = 26 + azar(vez, n.id, 3) * 92,
      [px, py] = puertaDe(n.casa),
      x = px + Math.cos(a) * r,
      y = py + Math.abs(Math.sin(a)) * r * CP;
    n.espera = 2 + azar(vez, n.id) * 5;
    if (en(mundo.terreno(), x, y) < NIVEL + 3) return;
    if (lejos(x, y, n.casa.x, n.casa.y) < n.casa.ancho * 0.6) return;
    n.tx = x;
    n.ty = y;
  }

  return {
    todas: () => naves,
    vivir(dt: number, quieto: boolean): void {
      if (!quieto) ahora += dt;
      const vecinos = mundo.vecinos();
      for (const casa of vecinos)
        if (!naves.some((n) => esLaMisma(n.casa, casa))) mudar(casa, primeros || quieto);
      primeros = false;
      naves = naves.filter((n) => n.estado !== 'seVa' || (!quieto && n.z <= SE_PIERDE));
      for (const n of naves) {
        const casa = vecinos.find((c) => esLaMisma(n.casa, c));
        if (casa) n.casa = casa;
        // The house came back before it was gone: it turns around.
        if (casa && n.estado === 'seVa') n.estado = 'llega';
        else if (!casa) n.estado = 'seVa';
        if (n.estado === 'seVa') {
          n.z += dt * 260;
          n.x += dt * 130;
        } else if (n.estado === 'llega') llegar(n, dt);
        else if (!quieto) pasear(n, dt);
      }
    },
    /** It goes somewhere else in a hurry. */
    asustar(n: Nave): void {
      n.tx = n.x + (Math.random() - 0.5) * 150;
      n.ty = n.y + 20 + Math.random() * 50;
      n.espera = 1;
    },
    dibujar(ctx: Lienzo, n: Nave): void {
      ctx.translate(0, -FLOTA + Math.sin(ahora * 2 + n.id) * 2.4);
      ctx.rotate(n.mira * 0.16);
      ctx.scale(0.86, 0.86);
      if (n.estado !== 'vive') dibujarFuego(ctx, ahora);
      poner(ctx, estampas.nave(n.id));
      dibujarCara(ctx, n.mira, (ahora + azar(n.id, 7) * 4) % 4 < 0.12);
    },
  };
}
