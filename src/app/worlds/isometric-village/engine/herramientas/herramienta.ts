/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import type { Ser } from '../cosa';
import type { Apuntado } from '../guia';
import type { Punto } from '../iso';
import type { Mundo } from '../mundo';
import type { Vista } from '../vista';

/** Where the hand is: a point of the drawing, and the square that is seen there. In space there is none. */
export interface Punta {
  readonly en: Punto;
  readonly p: Apuntado | null;
  readonly dedo: boolean;
}
/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];
export interface Muestra {
  readonly dicho: Dicho | null;
  /** What it would do there, painted among the things of the world. */
  readonly marcas: readonly Ser[];
  /** The label goes over this height of the drawing, not to hide what is under it. */
  readonly encimaDe?: number;
}
export const NADA: Muestra = { dicho: null, marcas: [] };

/** Each tool keeps its own stroke. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** The finger is down over a place. True when something was made. */
  pasa(q: Punta): boolean;
  /** The finger goes up. True when something was made. */
  suelta?(q: Punta): boolean;
  /** The stroke is over, or it was left halfway. */
  olvida(): void;
  muestra(q: Punta, t: number, pulsada: boolean): Muestra;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
}
