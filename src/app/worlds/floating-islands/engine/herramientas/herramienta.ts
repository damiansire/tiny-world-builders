/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import { TAU } from '../../../../drawings/pincel';
import type { Mundo } from '../mundo';
import { K } from '../suelo';
import type { Lienzo } from '../tipos';
import type { Vista } from '../vista';

/** A place of the ground, with its height. */
export interface Lugar {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];

/** Each tool keeps its own gesture. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** The finger went down. False when the place is not good and nothing begins. */
  empieza(p: Lugar): boolean;
  sigue(p: Lugar): void;
  /** The finger went up. False when nothing was made: then the world goes back to how it was. */
  termina(p: Lugar): boolean;
  /** The gesture is over, or it was left halfway. */
  olvida(): void;
  /** What the label beside the pointer says, with the finger down or not. */
  dice(p: Lugar): Dicho | null;
  /** The mark on the ground. */
  pinta(c: Lienzo, p: Lugar, t: number): void;
  /** Whether the last gesture took something away. */
  quita?(): boolean;
}

export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
  /** In pixels of the stage. */
  readonly puntero: { readonly x: number; readonly y: number; readonly dedo: boolean };
  /** The ground under a pixel. With `z`, the place of that height, whatever there is now. */
  sueloEn(px: number, py: number, z?: number): Lugar;
  /** Says no, and why. Always false, to be returned. */
  no(texto: string): false;
  /** Does something later, unless the world is gone by then. */
  despues(ms: number, f: () => void): void;
  /** A number that no other stroke has. */
  numero(): number;
}

export const CREMA = '#fff6e6',
  MAL = '#ff7d68';
export const HOJAS = ['#5cab7c', '#86ca92', '#b4e3a4'],
  POLVO = ['#e4cfa6', '#c79a72', '#fff1dc'],
  GOTAS = ['#93e0de', '#f1fbf6', '#58c0cb'];

/** The mark of a tool: a ring lying on the ground. */
export function anillo(
  c: Lienzo,
  x: number,
  sy: number,
  r: number,
  color: string | null,
  t: number,
): void {
  c.beginPath();
  c.ellipse(x, sy, r, r * K, 0, 0, TAU);
  if (color) {
    c.globalAlpha = 0.45;
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 1;
  }
  c.setLineDash([10, 8]);
  c.lineDashOffset = -t * 22;
  c.lineCap = 'butt';
  c.lineWidth = 5;
  c.strokeStyle = 'rgba(43, 27, 51, .7)';
  c.stroke();
  c.lineWidth = 2.6;
  c.strokeStyle = color === MAL ? MAL : CREMA;
  c.stroke();
  c.setLineDash([]);
}
