/* What every tool has in common, and what it can use. */
import { TAU } from '../../../../drawings/pincel';
import type { Frame } from '../../../../kit/frame';
import type { Proyeccion } from '../camara';
import type { Mundo } from '../mundo';
import { planeta } from '../pagina';
import type { Lienzo, Pieza } from '../tipos';
import type { Vista } from '../vista';

/** Where the hand is: a pixel of the scene, and the highest sheet that is seen there. */
export interface Punta {
  readonly X: number;
  readonly Y: number;
  readonly x: number;
  readonly z: number;
  readonly h: number;
  /** It is a finger, and not a mouse. */
  readonly dedo: boolean;
}
/** How far a hand trembles, in pixels, without wanting to go anywhere. */
export const temblor = ({ dedo }: Punta): number => (dedo ? 12 : 6);
/**
 * The piece that the hand touches: the one that is seen there. When there is nothing, one of `tipos` that is right
 * beside it.
 */
export function piezaEn(
  { vista }: Taller,
  q: Punta,
  tipos: readonly Pieza['tipo'][],
  aTraves: readonly Pieza['tipo'][],
): Pieza | null {
  const { X, Y } = q,
    p = vista.sobre(X, Y, aTraves);
  if (p) return p;
  for (let k = 0; k < 8; k++) {
    const a = (k * TAU) / 8,
      r = temblor(q),
      o = vista.sobre(X + Math.cos(a) * r, Y + Math.sin(a) * r, aTraves);
    if (o && tipos.includes(o.tipo)) return o;
  }
  return null;
}
/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];

/**
 * Each tool keeps its own stroke as wet ink, and writes it when the finger goes up: the paper answers once to
 * each stroke, and what is left halfway leaves no trace.
 */
export interface Herramienta {
  /** The finger is down and goes over a place. */
  sigue(q: Punta): Dicho | null;
  /** The finger goes up. True when something was written, or why not. */
  suelta(q: Punta): Dicho | boolean;
  /** The stroke is over, or it was left halfway. */
  olvida(): void;
  /** What it would do there, for a mouse that is still up. */
  asoma?(q: Punta): Dicho | null;
  /** Its ink. `P` gives units that the zoom has already. */
  tinta?(c: Lienzo, P: Proyeccion): void;
  /** The ink is seen a little over what stands in front. */
  readonly porEncima?: boolean;
  /** Over everything: an idea of what will be there. In pixels. */
  idea?(c: Lienzo): void;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
  /** The number that the next thing will have. */
  siguiente(): number;
  numero(): number;
}
/** Where the hand can write. */
export const enLaPagina = (x: number, z: number): boolean => planeta(x, z) > 0.03;
