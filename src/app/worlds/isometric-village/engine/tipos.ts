/* What the parts of this world tell each other. A square is a number: see `mapa.ts`. */
export type { Lienzo } from '../../../drawings/pincel';
import type { Eje } from './dibujo/calle';
import type { Estilo } from './dibujo/fachada';
import type { Lado } from './dibujo/volumen';

export type Celdas = ReadonlySet<number>;
/** How many steps up each square is. The ones that are not here are at zero, and below zero there is water. */
export type Terreno = ReadonlyMap<number, number>;

/** It stands on two by two squares. This is the farthest one. */
export interface Casa {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly estilo: Estilo;
  readonly pisos: number;
}
/** Everything that the hand writes. */
export interface Escrito {
  readonly terreno: Terreno;
  readonly caminos: Celdas;
  readonly casas: readonly Casa[];
  readonly semillas: Celdas;
}

export interface Lugar {
  readonly x: number;
  readonly y: number;
}
/** One side of a square: the one that looks towards (a, b). */
export interface Borde extends Lugar {
  readonly a: number;
  readonly b: number;
}
export interface Escalera extends Borde {
  /** How many steps the ground goes up there. */
  readonly sube: number;
}
export interface Puerta {
  readonly lado: Lado;
  /** The squares that it paves to reach a path. */
  readonly tramo: Celdas;
}
/** A square of a bridge of `n`: this one is the number `j`. */
export interface Tramo {
  readonly eje: Eje;
  readonly n: number;
  readonly j: number;
}
