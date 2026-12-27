/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import type { Lienzo } from '../../../../drawings/pincel';
import type { Lugar } from '../apuntar';
import { DE_OBRA } from '../lugares';
import type { Mundo } from '../mundo';
import type { V3 } from '../vector';
import type { Vista } from '../vista';

/** Where the hand is: a pixel of the canvas, and the ground under it. */
export interface Punta {
  readonly x: number;
  readonly y: number;
  readonly p: Lugar | null;
}
/** What would happen there: a circle on the ground and, if there is something to say, a label. */
export interface Muestra {
  readonly n: V3;
  readonly h: number;
  readonly radio: number;
  readonly texto?: string;
  /** It cannot be done. */
  readonly mal?: boolean;
}
/** Each tool keeps its own stroke. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** It only takes things away. */
  readonly quita?: boolean;
  /** The finger is down over a place. True when something was made. */
  pasa(q: Punta): boolean;
  /** The finger is still down, one frame later. */
  sostiene?(q: Punta): boolean;
  /** The finger goes up. True when something was made. */
  suelta?(q: Punta): boolean;
  /** The stroke is over, or it was left halfway. */
  olvida(): void;
  muestra(q: Punta, pulsada: boolean): Muestra | null;
  /** Paints what is not there yet. */
  fantasma?(ctx: Lienzo, t: number): void;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
}

export const POLVO = '#efe3cf',
  ARENA = '#f3e0b8',
  CAL = '#fff6e6',
  AGUA = '#8fdde4',
  HOJA = '#79c096';
/** The leaves that fly off from a tree. */
export const hojasDe = (que: string | undefined): string =>
  que === 'cerezo' ? '#f7a8c4' : que === 'florido' ? '#ab9ee0' : HOJA;

/** Nobody digs or paves under what is built. */
export const libre = (mundo: Mundo, c: number): boolean =>
  !DE_OBRA.has(c) && !mundo.solares().has(c);
