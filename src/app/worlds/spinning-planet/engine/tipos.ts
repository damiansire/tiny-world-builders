/* What the hand writes, and the shape of what comes out of it. */
import type { Estilo } from '../../../drawings/casas';
import type { V3 } from './vector';

export type { Estilo };
export type Celdas = ReadonlySet<number>;

export interface Casa {
  readonly id: number;
  /** Its cell. The ones around are its yard. */
  readonly c: number;
  readonly estilo: Estilo;
  readonly ancho: number;
  readonly pisos: number;
  /** Where its door looks while there is no path near. */
  readonly giro: V3;
  /** It was already there, with nobody in it: somebody comes when it has a second floor. */
  readonly vacia?: boolean;
}
/** All that the hand writes. Nothing here changes inside: it is replaced. */
export interface Escrito {
  /** The step of each cell, from -2, deep water, to 3, snow. */
  readonly tierra: Int8Array;
  readonly camino: Celdas;
  readonly casas: readonly Casa[];
  /** The seeds are all the same: the place decides what grows. */
  readonly semillas: Celdas;
}

/** A stream, from its summit to some water. If it finds none, it ends in a pond. */
export interface Rio {
  readonly celdas: readonly number[];
  readonly laguna: boolean;
}
/** A stretch of path over the water, from shore to shore. A pier has only the first one. */
export interface Cruce {
  readonly celdas: readonly number[];
  readonly muelle: boolean;
}
export interface Puerta {
  readonly casa: Casa;
  readonly f: V3;
  /** The nearest cell of path, or -1. */
  readonly camino: number;
}
export interface Farol {
  readonly c: number;
  readonly n: V3;
}
export interface Pico {
  readonly c: number;
  readonly n: V3;
  readonly tam: number;
}
/** The buildings that were already there. */
export type NombreDeObra = 'tesoreria' | 'mercado' | 'baliza' | 'remache';
export type TipoDePlanta =
  | 'manzano'
  | 'cerezo'
  | 'florido'
  | 'arbusto'
  | 'pino'
  | 'pinoNevado'
  | 'sauce'
  | 'piedra'
  | 'junco'
  | 'nenufar'
  | 'flor';
export interface Planta {
  readonly c: number;
  readonly que: TipoDePlanta;
}
/** What a seed looks at to know what to be. */
export interface Sitio {
  readonly tierra: Int8Array;
  readonly agua: Celdas;
  readonly camino: Celdas;
  readonly plazas: readonly number[];
  readonly solares: Celdas;
}
