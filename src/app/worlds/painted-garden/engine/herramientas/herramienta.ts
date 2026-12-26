/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import type { Punta } from '../apuntar';
import { ovalo } from '../dibujos/solido';
import type { Mundo } from '../mundo';
import type { Lienzo } from '../tipos';
import type { Vista } from '../vista';

/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];

/** Each tool keeps its own stroke. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** The hand is down over a place. */
  pasa(q: Punta): void;
  /** The hand goes up. */
  suelta?(q: Punta): void;
  /** The stroke is over, or it was left halfway. */
  olvida(): void;
  /** Once in each frame of a stroke. */
  avanza?(): void;
  /** Paints on the ground where it would work. */
  marca?(ctx: Lienzo, q: Punta, pulsada: boolean): void;
  /** Paints what it would do there, and says it. */
  muestra(ctx: Lienzo, q: Punta, t: number, pulsada: boolean): Dicho | null;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
}

export const DE_CAMINO = '#ead3ab';
/** How far from the hand the eraser gets, on the ground. A path that it could not get to is not written. */
export const BORRA = 24;

/** A ring on the ground, that is seen over the grass and over the water. */
export function anillo(
  ctx: Lienzo,
  x: number,
  sy: number,
  r: number,
  bien: boolean,
  lleno = false,
): void {
  ovalo(ctx, x, sy, r);
  if (lleno) {
    ctx.fillStyle = bien ? 'rgba(255,246,230,.26)' : 'rgba(255,110,94,.3)';
    ctx.fill();
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(43,27,51,.55)';
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = bien ? '#fff6e6' : '#ff9a86';
  ctx.stroke();
}
