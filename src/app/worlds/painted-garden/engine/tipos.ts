/* What the hand writes and what comes out of it. All of it is only read: a change is another list. */
export type { Lienzo } from '../../../drawings/pincel';
export type { Estilo } from '../../../drawings/casas';
import type { Estilo } from '../../../drawings/casas';

/** A place on the ground, seen from right above: x to the right, y towards us. */
export type Punto = readonly [x: number, y: number];
/** The same, for what has a name for each number. */
export interface Lugar {
  readonly x: number;
  readonly y: number;
}
/** From the upper left corner to the lower right one. */
export type Caja = readonly [x0: number, y0: number, x1: number, y1: number];
/** One number for each sample of the ground. */
export type Campo = Float32Array;

// --- What the hand writes ---------------------------------------------------------------------------
/** The ground, pulled up or down around a place. */
export interface Tiron {
  readonly x: number;
  readonly y: number;
  readonly alto: number;
}
export interface Trazo {
  readonly id: number;
  readonly puntos: readonly Punto[];
  readonly resto?: Resto;
}
/** What is left of a path that was cut stays as it was: it knows which one it was and from which of its points it goes. */
export interface Resto {
  readonly de: number;
  readonly desde: number;
}
export interface Casa {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly estilo: Estilo;
  readonly ancho: number;
  readonly pisos: number;
  /** In degrees: how much its door looks to one side. */
  readonly giro: number;
}
export interface Semilla {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** What it would rather be. Where it falls decides in the end. */
  readonly que?: Especie;
}
export interface Escrito {
  readonly tierra: readonly Tiron[];
  readonly camino: readonly Trazo[];
  readonly casas: readonly Casa[];
  readonly semillas: readonly Semilla[];
}

// --- What comes out of it ---------------------------------------------------------------------------
export type Especie =
  | 'pino'
  | 'roble'
  | 'cerezo'
  | 'manzano'
  | 'dorado'
  | 'sauce'
  | 'arbusto'
  | 'cantero'
  | 'junco'
  | 'nenufar'
  | 'piedra';
/** A path without its corners, as points that are close to each other. */
export interface Linea extends Resto {
  readonly id: number;
  readonly puntos: readonly Punto[];
  readonly caja: Caja;
}
/** Closed lines around the water, at three depths. */
export interface Agua {
  readonly orilla: readonly (readonly Punto[])[];
  readonly media: readonly (readonly Punto[])[];
  readonly honda: readonly (readonly Punto[])[];
}
export interface Puente {
  readonly clave: string;
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  /** Only one of its ends is on the ground. */
  readonly muelle: boolean;
}
export interface Plaza {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** How many paths leave from there. */
  readonly brazos: number;
}
export interface Peldano {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** In radians: where the path goes. */
  readonly ang: number;
}
/** The stones from the door of a house to the path. `id` is the one of the house. */
export interface Losas {
  readonly id: number;
  readonly puntos: readonly Punto[];
}
export interface Medidas {
  /** How far the nearest path is. */
  readonly d: Campo;
  /** How long the grass is, from 0 to 1. */
  readonly l: Campo;
}
export interface Planta {
  readonly clave: string;
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly que: Especie;
}
export interface Farol {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
}
export interface Guirnalda {
  readonly clave: string;
  readonly a: Casa;
  readonly b: Casa;
}
