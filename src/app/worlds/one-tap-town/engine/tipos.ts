/** What the hand writes on a piece, and what the piece decides by looking at the ones around it. */
import type { Signal } from '@angular/core';
import type { Estilo } from '../../../drawings/casas';
import type { Celda } from './tablero';

export type { Estilo };
export type { Lienzo } from '../../../drawings/pincel';
export type Punto = readonly [x: number, y: number];

// --- What the hand writes ---------------------------------------------------------------------------
export interface Mano {
  /** 0 is water, 1 the meadow, and up to 5. */
  readonly nivel: number;
  /** `obra` is the ground of a building that was always there: nobody writes on it. */
  readonly que: '' | 'casa' | 'camino' | 'obra';
  readonly estilo: Estilo;
  readonly pisos: number;
  readonly semilla: boolean;
}
/** All that is saved of a town: undoing is going back to one of these. */
export type Escrito = readonly Mano[];

// --- What comes out of it ---------------------------------------------------------------------------
/** What a piece fills in the air: a house, or the room that hangs over a path. */
export interface Volumen {
  readonly nivel: number;
  /** The first floor that is there: over a path it is the second one. */
  readonly base: number;
  readonly pisos: number;
  readonly estilo: Estilo;
}
/** The path goes between two houses: side `k` and the one in front of it. */
export interface Arco {
  readonly k: number;
  readonly pisos: number;
}
/** How a piece takes the one beside it. 0: nobody. 1: the same roof. 2: a taller wall. 3: lower, or another. */
export type Trato = 0 | 1 | 2 | 3;
export type Brote =
  | ''
  | 'jardin'
  | 'enredadera'
  | 'macetas'
  | 'juncos'
  | 'nenufares'
  | 'pinos'
  | 'sauce'
  | 'huerto'
  | 'bosque'
  | 'cerezo'
  | 'manzano';

/** All that somebody needs to know to draw a piece, without looking at any other. */
export interface Dibujo {
  readonly nivel: number;
  readonly que: Mano['que'];
  readonly volumen: Volumen | null;
  readonly techo: readonly Trato[];
  /** In which corners the roof goes on, and in which ones there is a house in every piece around. */
  readonly rincones: readonly boolean[];
  readonly macizas: readonly boolean[];
  readonly torre: boolean;
  readonly chimenea: boolean;
  /** The side of the door, or -1. */
  readonly puerta: number;
  readonly balcones: readonly number[];
  readonly palafito: boolean;
  readonly puente: boolean;
  readonly muelle: boolean;
  readonly arco: Arco | null;
  /** The sides that the path goes to and, on a bridge, how high it gets there. */
  readonly conecta: readonly number[];
  readonly llegan: readonly number[];
  /** Sides with steps, and how much they go up. */
  readonly escaleras: readonly (readonly [lado: number, sube: number])[];
  /** Corners in the middle of a square, and the ones that have a fountain. */
  readonly plaza: readonly number[];
  readonly fuentes: readonly number[];
  readonly farol: boolean;
  readonly patio: boolean;
  readonly brota: Brote;
  /** Sides where water comes down from a mountain, and the level it comes from. */
  readonly cascada: readonly (readonly [lado: number, nivel: number])[];
  /** Sides where the water falls out of the planet. */
  readonly alVacio: readonly number[];
  /** From where to where the house beside covers this one, for each side. */
  readonly tapan: readonly (readonly [desde: number, hasta: number] | null)[];
  /** All of the above as text: if it is the same, nothing has to be drawn again. */
  readonly clave: string;
}

/** A piece of the town: what is written on it, its neighbours, and everything it decides. */
export interface Pieza {
  readonly id: number;
  readonly c: Celda;
  /** The piece at each side, or null at the edge of the planet. */
  readonly lados: readonly (Pieza | null)[];
  /** The same ones, without the holes. */
  readonly vecinas: readonly Pieza[];
  /** All the pieces around each corner, this one too. */
  readonly esquinas: readonly (readonly Pieza[])[];

  readonly mano: Signal<Mano>;
  readonly nivel: Signal<number>;
  readonly agua: Signal<boolean>;
  readonly casa: Signal<boolean>;
  readonly camino: Signal<boolean>;
  readonly obra: Signal<boolean>;
  readonly vacia: Signal<boolean>;
  readonly semilla: Signal<boolean>;
  readonly pisos: Signal<number>;
  readonly suela: Signal<number>;
  readonly puente: Signal<boolean>;
  readonly arco: Signal<Arco | null>;
  readonly volumen: Signal<Volumen | null>;
  readonly techo: Signal<readonly Trato[]>;
  readonly torre: Signal<boolean>;
  readonly chimenea: Signal<boolean>;
  readonly patio: Signal<boolean>;
  readonly puerta: Signal<number>;
  readonly conecta: Signal<readonly number[]>;
  readonly plaza: Signal<readonly number[]>;
  readonly dibujo: Signal<Dibujo>;
}
