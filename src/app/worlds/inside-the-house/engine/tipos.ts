/** What the hand writes and what comes out of it. All in units of a house, not pixels. */
import type { Estilo } from '../../../drawings/casas';

export type { Estilo };
export type { Lienzo } from '../../../drawings/pincel';
export type Punto = readonly [x: number, y: number];
/** Inside a room: X to the right of its middle, Y up from its floor, Z to the back from its missing wall. */
export type Punto3 = readonly [x: number, y: number, z: number];

export type NombreDeCasa = Estilo;
export type Mueble =
  | 'cama'
  | 'mesa'
  | 'silla'
  | 'cocina'
  | 'estante'
  | 'planta'
  | 'alfombra'
  | 'sillon'
  | 'escritorio'
  | 'cofre'
  | 'banco'
  | 'reloj'
  | 'cuadro'
  | 'repisa'
  | 'helecho';
export type Luz = 'colgante' | 'pie' | 'farol' | 'guirnalda';
export type Ventana = 'arco' | 'redonda' | 'cuadrada';
export type Tipo = Mueble | Luz | Ventana;

// --- What the hand writes ---------------------------------------------------------------------------
export interface Casa {
  readonly id: NombreDeCasa;
  readonly estilo: Estilo;
  /** How wide it is, in columns of windows. */
  readonly cols: number;
  readonly pisos: number;
  /** Which ship lives there. */
  readonly vive: number;
}
/** A piece of furniture, a lamp or a window. */
export interface Cosa<T extends Tipo = Tipo> {
  readonly id: number;
  readonly casa: NombreDeCasa;
  readonly piso: number;
  readonly tipo: T;
  readonly x: number;
  /** On the wall, the height of its middle. */
  readonly y: number;
  /** On the floor, its front edge. */
  readonly z: number;
}
/** All that is saved of a world: undoing is going back to one of these. */
export interface Escrito {
  readonly casas: readonly Casa[];
  readonly muebles: readonly Cosa<Mueble>[];
  readonly luces: readonly Cosa<Luz>[];
  readonly ventanas: readonly Cosa<Ventana>[];
}

// --- What comes out of it ---------------------------------------------------------------------------
/** What a piece covers of the floor. */
export interface Pies {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}
export interface Escalera {
  /** The floor where it begins. */
  readonly piso: number;
  readonly x0: number;
  readonly x1: number;
  /** It goes up to the right (1) or to the left (-1). */
  readonly sube: 1 | -1;
}
/** Something that lights a room. */
export interface Charco {
  readonly clase: 'ventana' | 'fuego' | Luz;
  readonly de: Cosa;
  readonly piso: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
export interface Sombra {
  /** The piece that throws it. */
  readonly de: number;
  readonly piso: number;
  readonly pies: Pies;
  readonly dx: number;
  readonly dz: number;
  readonly alto: number;
}
export interface Tubo {
  readonly piso: number;
  readonly x: number;
  readonly z: number;
  /** The height where it begins: over the stove, or the floor in the ones above. */
  readonly desde: number;
}
/** Which way a chair looks. */
export type Giro = 'frente' | 'espalda' | 'izq' | 'der';
export type Cuarto =
  | 'cocina'
  | 'dormitorio'
  | 'taller'
  | 'biblioteca'
  | 'invernadero'
  | 'comedor'
  | 'estudio'
  | 'sala'
  | 'vacio';
export type Oficio =
  'duerme' | 'cocina' | 'lee' | 'arregla' | 'escribe' | 'riega' | 'descansa' | 'mira';
/** Something to do in a house, and where to stand to do it. */
export interface Tarea {
  readonly que: Oficio;
  /** The piece it is done with. */
  readonly de: number;
  readonly piso: number;
  readonly x: number;
  readonly z: number;
  /** Where to look: -1 left, 0 to us, 1 right. */
  readonly mira: number;
}
