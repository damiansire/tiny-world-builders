/* What the hand writes, and what comes out of it. */
import type { Estilo } from '../../../drawings/casas';
import type { NombreDeObra } from '../../../drawings/obras';

export type { Estilo } from '../../../drawings/casas';
export type { Lienzo } from '../../../drawings/pincel';

/** A place of the page: x goes right from its middle, z goes away from the reader. */
export type Punto = readonly [x: number, z: number];
export type Linea = readonly Punto[];
/** On a canvas: x, y, width and height. */
export type Rect = readonly [x: number, y: number, w: number, h: number];
/** One number for each node of the grid of the page: how many sheets are piled there. */
export type Campo = Float32Array;

/** The buildings that were there before anything was written. */
export type NombreDeFija = Extract<NombreDeObra, 'tesoreria' | 'mercado' | 'baliza' | 'remache'>;

// --- What the hand writes -----------------------------------------------------------------------------
/** A stroke that glues a sheet of card, or that cuts one. */
export interface Trazo {
  readonly sube: 1 | -1;
  /** Half of its width. */
  readonly r: number;
  readonly puntos: Linea;
}
export interface Casa {
  readonly id: number;
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly pisos: number;
  readonly estilo: Estilo;
}
export interface Tramo {
  readonly puntos: Linea;
}
export interface Semilla {
  readonly id: number;
  readonly x: number;
  readonly z: number;
}
/** All that is saved. The lists are never changed inside: another one takes their place. */
export interface Escrito {
  readonly terreno: readonly Trazo[];
  readonly casas: readonly Casa[];
  readonly camino: readonly Tramo[];
  readonly semillas: readonly Semilla[];
}

// --- What comes out of it -----------------------------------------------------------------------------
/** The closed lines where each sheet is cut. */
export interface Hojas {
  /** Where the water is deep. */
  readonly hondo: readonly Linea[];
  /** The edge of the sheet of each level, from 0 to 4. */
  readonly pisos: readonly (readonly Linea[])[];
}
interface EnSuLugar {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}
export interface Puente extends EnSuLugar {
  readonly puntos: Linea;
  /** It ends in the water: a pier. */
  readonly muelle: boolean;
  /** What is in the water is the beginning of the path, and not its end. */
  readonly delReves: boolean;
}
export interface Escalera extends EnSuLugar {
  /** Where it goes up to. */
  readonly dx: number;
  readonly dz: number;
  readonly bajo: number;
  readonly alto: number;
}
export interface Plaza extends EnSuLugar {
  readonly radio: number;
  readonly fuente: boolean;
}
/** A house that already knows where it stands. */
export interface Fachada extends Casa {
  /** The side that it turns to us. */
  readonly lado: 1 | -1;
  /** The level of its floor. */
  readonly base: number;
  /** How many sheets each leg goes down, when the ground does not reach under all of it. */
  readonly patas: readonly number[] | null;
  /** Where its doorstep meets the path. */
  readonly umbral: Punto | null;
}
export type NombreDePlanta =
  | 'manzano'
  | 'arbol'
  | 'cerezo'
  | 'pino'
  | 'sauce'
  | 'junco'
  | 'nenufar'
  | 'piedra'
  | 'arbusto'
  | 'flores';
export interface Planta extends Semilla {
  readonly planta: NombreDePlanta;
  readonly nivel: number;
}
export interface Farol extends EnSuLugar {
  readonly nivel: number;
}
export interface Cima extends EnSuLugar {
  readonly ancho: number;
  readonly nivel: number;
}
export interface Banderin {
  readonly id: string;
  /** The house on the left, and the one on the right. */
  readonly de: Fachada;
  readonly a: Fachada;
}
/** A small ship that found a home. */
export interface Vecino extends EnSuLugar {
  readonly cual: number;
  readonly nivel: number;
}
export interface Agua {
  readonly barcos: readonly EnSuLugar[];
  readonly olas: readonly { readonly x: number; readonly z: number; readonly l: number }[];
}
/** What is printed on a sheet between everything else. */
export interface Mata {
  readonly x: number;
  readonly z: number;
  readonly nivel: number;
  readonly que: 'pasto' | 'flor' | 'piedrita';
  readonly k: number;
}

/** A piece of paper that stands on the page. */
export type Pieza = EnSuLugar & {
  /** The sheet it is glued to. */
  readonly nivel: number;
  /** When it changes, the same piece is folded again with another shape. */
  readonly firma: string;
} & (
    | { readonly tipo: 'obra'; readonly obra: NombreDeFija }
    | { readonly tipo: 'casa'; readonly casa: Fachada }
    | { readonly tipo: 'planta'; readonly planta: NombreDePlanta; readonly semilla: number }
    | { readonly tipo: 'cima'; readonly ancho: number }
    | { readonly tipo: 'farol' | 'fuente' }
    | { readonly tipo: 'puente' | 'baranda'; readonly puente: Puente }
    | { readonly tipo: 'escalera'; readonly escalera: Escalera }
    | { readonly tipo: 'banderines'; readonly banderin: Banderin }
  );

/** Everything that is seen when the book is open, all of the same moment. */
export interface Papel {
  readonly altura: Campo;
  readonly hojas: Hojas;
  readonly camino: readonly Tramo[];
  readonly puentes: readonly Puente[];
  readonly escaleras: readonly Escalera[];
  readonly plazas: readonly Plaza[];
  readonly fachadas: readonly Fachada[];
  readonly vecinos: readonly Vecino[];
  readonly agua: Agua;
  readonly pasto: readonly Mata[];
  readonly piezas: readonly Pieza[];
}
