/** What the hand writes and what comes out of it. */
import type { Porte } from '../../../drawings/casas';
import type { Mapa, V3 } from './esfera';

export type { Estilo } from '../../../drawings/casas';
export type { Lienzo } from '../../../drawings/pincel';
export type { V3 } from './esfera';

// --- What the hand writes ---------------------------------------------------------------------------
/** A push of the hand on the ground: up to `alto` in the middle, or down to it if `baja`. */
export interface Empuje {
  readonly id: number;
  readonly p: V3;
  readonly r: number;
  readonly alto: number;
  readonly baja: boolean;
  /** The stroke that made it, when it made a row of them. */
  readonly trazo?: number;
}
export interface Trazo {
  readonly id: number;
  readonly pts: readonly V3[];
  /** Once it is cut, the number that its end has: the one of the path that ended there. */
  readonly fin?: number;
  /** Which of its ends was made by the eraser: nobody wanted to arrive there. */
  readonly mordido?: readonly [principio: boolean, fin: boolean];
  /** Once it is cut, the path that it was, and which one of its places is the first one here. */
  readonly era?: { readonly id: number; readonly desde: number };
}
export interface Casa extends Porte {
  readonly id: number;
  readonly p: V3;
}
export interface Semilla {
  readonly id: number;
  readonly p: V3;
}
/** All that is saved of a world: undoing is going back to one of these. */
export interface Escrito {
  readonly tierra: readonly Empuje[];
  readonly casas: readonly Casa[];
  readonly camino: readonly Trazo[];
  readonly semillas: readonly Semilla[];
}

// --- The ground -------------------------------------------------------------------------------------
/** A closed line that lies on the ball, with the high side at its left. */
export interface Lazo {
  /** Its places, three numbers each one, and the way out of each one. */
  readonly P: Float32Array;
  readonly N: Float32Array;
  readonly n: number;
  readonly c: V3;
  /** From `c` to its farthest place, in units. */
  readonly radio: number;
}
/** A piece of ground: the line around it, and then the ones of its hollows. */
export type Pieza = readonly Lazo[];
/** The lines of an island, from the sea floor up. */
export interface Lineas {
  readonly bajo: readonly Lazo[];
  readonly claro: readonly Lazo[];
  readonly arena: readonly Lazo[];
  readonly pasto: readonly Lazo[];
  /** One list for each height, with its terraces. */
  readonly lomas: readonly (readonly Pieza[])[];
  /** Stains of grass, lighter and darker. */
  readonly luz: readonly Lazo[];
  readonly sombra: readonly Lazo[];
}
export interface Isla extends Lineas {
  /** Nothing on it changed while this does not change. */
  readonly id: number;
  /** It is still the same island, although the hand pulled it somewhere. */
  readonly nombre: string;
  readonly c: V3;
  readonly rad: number;
  readonly cos: number;
  /** Its heights, in a flat grid of n x n around `c`: from here come its lines and every question. */
  readonly mapa: Mapa;
  readonly n: number;
  readonly paso: number;
  readonly F: Float32Array;
}

// --- What comes out of the paths --------------------------------------------------------------------
/** A place of a path, with where it goes and what is at its side. */
export interface Paso {
  readonly p: V3;
  readonly d: V3;
  readonly l: V3;
}
/** A band on the ground, `w` units to each side. */
export interface Banda {
  readonly id: string;
  readonly nivel: number;
  readonly w: number;
  readonly pasos: readonly Paso[];
}
export interface Escalera {
  readonly id: string;
  readonly p: V3;
  /** Which way it goes up. */
  readonly d: V3;
  readonly h0: number;
  readonly h1: number;
}
/** What a path turns into over the water. */
export interface SobreAgua {
  readonly id: string;
  readonly tipo: 'puente' | 'piedras' | 'muelle';
  readonly largo: number;
  readonly pasos: readonly Paso[];
  /** How high it is at each place. */
  readonly h: readonly number[];
}
export interface Tramos {
  readonly suelo: readonly Banda[];
  readonly escaleras: readonly Escalera[];
  readonly sobreAgua: readonly SobreAgua[];
  /** How high somebody walks at each place of a path. */
  readonly alturas: ReadonlyMap<number, readonly number[]>;
}
export interface Plaza {
  readonly id: string;
  readonly p: V3;
  readonly brazos: number;
  readonly radio: number;
  readonly nivel: number;
}

// --- What stands ------------------------------------------------------------------------------------
export interface CasaEnPie extends Casa {
  readonly nivel: number;
  readonly alto: number;
  /** Nobody asked for them: the house was left over the water. */
  readonly pilotes: boolean;
}
export type NombreDePlanta =
  'coral' | 'nenufar' | 'junco' | 'palmera' | 'pino' | 'arbusto' | 'sauce' | 'cerezo' | 'manzano';
export interface Planta extends Semilla {
  readonly que: NombreDePlanta;
  readonly nivel: number;
  /** Its size. */
  readonly e: number;
}
/** A light: a lamp or a lighthouse. */
export interface Luz {
  readonly id: string;
  readonly p: V3;
  readonly alto: number;
}
export interface Vecino {
  readonly id: number;
  /** Whose house it is. */
  readonly casa: Casa;
}
export type NombreDeDetalle = 'mata' | 'flor' | 'piedra' | 'concha' | 'monton' | 'roca';
/** A point of the net that is on land, and how high the ground is there. */
export interface Mojon {
  readonly k: number;
  readonly p: V3;
  readonly f: number;
}
/** What covers the ground where there is nothing else. */
export interface Detalle {
  readonly k: number;
  readonly p: V3;
  readonly que: NombreDeDetalle;
  readonly alto: number;
  readonly e: number;
}
