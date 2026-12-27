/** What the hand writes and what comes out of it. A place is a cell of the grid, or (u, v) in units of the world. */
import type { Estilo, Porte } from '../../../drawings/casas';

export type { Lienzo } from '../../../drawings/pincel';
/** One number for each cell: 1 where there is something. */
export type Mascara = Uint8Array;
/** The level of the ground in each cell. */
export type Alturas = Int8Array;
export type Punto = readonly [u: number, v: number];
/** A place with its height, all in units of the world. */
export type Punto3 = readonly [u: number, v: number, h: number];

// --- What the hand writes ---------------------------------------------------------------------------
export interface Casa extends Porte {
  readonly id: number;
  /** Its left front cell, and how many it takes from side to side. */
  readonly i: number;
  readonly j: number;
  readonly an: number;
}
export interface Semilla {
  readonly id: number;
  readonly u: number;
  readonly v: number;
}
/** All that is saved of a world: undoing is going back to one of these. */
export interface Escrito {
  readonly tierra: Alturas;
  /** Where the hand put water. The rest of it flows from there. */
  readonly fuentes: Mascara;
  readonly camino: Mascara;
  readonly casas: readonly Casa[];
  readonly semillas: readonly Semilla[];
}

// --- What comes out of it ---------------------------------------------------------------------------
export interface Celda {
  readonly i: number;
  readonly j: number;
  readonly c: number;
}
/** Cells that touch. Its coordinates do not jump where the world closes. */
export interface Grupo {
  readonly celdas: Celda[];
  i0: number;
  i1: number;
  j0: number;
  j1: number;
}
/** A step between two levels, `n` cells wide. */
export interface Desnivel {
  readonly i: number;
  readonly j: number;
  readonly c: number;
  readonly n: number;
  /** Which way it goes down: 0 right, 1 back, 2 left, 3 front. */
  readonly d: number;
  readonly de: number;
  readonly a: number;
}
export interface Puente extends Grupo {
  /** Across, along, or a pier: a path on the water that does not reach the other side. */
  readonly tipo: 'h' | 'v' | 'muelle';
  readonly nivel: number;
  readonly clave: string;
}
/** Its box is the widest one that it fills, not the one that goes around it. */
export interface Plaza extends Grupo {
  readonly u: number;
  readonly v: number;
  /** How many cells its shorter side has. */
  readonly lado: number;
  /** From its fountain to its furthest cell. */
  readonly radio: number;
  readonly nivel: number;
}
/** From the door of a house to the nearest path. */
export interface Sendero {
  readonly id: number;
  readonly de: Punto;
  readonly a: Punto;
  readonly nivel: number;
}
export interface Farol {
  readonly u: number;
  readonly v: number;
  readonly nivel: number;
  readonly clave: string;
}
export type NombreDePlanta =
  | 'roble'
  | 'manzano'
  | 'cerezo'
  | 'arbusto'
  | 'rosal'
  | 'pino'
  | 'pinoNevado'
  | 'sauce'
  | 'junco'
  | 'nenufar'
  | 'flor';
export interface Planta extends Semilla {
  readonly tipo: NombreDePlanta;
  readonly nivel: number;
  /** Its size. */
  readonly e: number;
}
/** All that somebody who looks for a free place has to look at. */
export interface Entorno {
  readonly tierra: Alturas;
  readonly agua: Mascara;
  readonly camino: Mascara;
  /** The number of the house over each cell, or 0. */
  readonly ocupadas: Int32Array;
  readonly enPlaza: Mascara;
}
export type { Estilo };
