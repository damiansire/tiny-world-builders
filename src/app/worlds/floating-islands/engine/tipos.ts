/** What the hand writes and what comes out of it. All in units of the world, not pixels. */

export type Lienzo = CanvasRenderingContext2D;
export type Punto = [x: number, y: number];
export type Linea = Punto[];
/** A point of a stroke, with how much the brush takes there. */
export type Toque = [x: number, y: number, radio: number];
export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
export type Campo = Float32Array;

// --- What the hand writes ---------------------------------------------------------------------------
export interface Golpe {
  readonly puntos: readonly Toque[];
  readonly signo: 1 | -1;
  /** 0 is the ground of an island; 1, a terrace on it. */
  readonly nivel: 0 | 1;
}
export interface Agua {
  readonly puntos: readonly Toque[];
}
export interface Camino {
  readonly puntos: readonly Punto[];
}
export type Estilo = 'gema' | 'hongo' | 'taller';
export interface Casa {
  readonly c: number;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly pisos: number;
  readonly estilo: Estilo;
}
export interface Semilla {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}
/** All that is saved of a world: undoing is going back to one of these. */
export interface Escrito {
  readonly tierra: readonly Golpe[];
  readonly agua: readonly Agua[];
  readonly camino: readonly Camino[];
  readonly casas: readonly Casa[];
  readonly semillas: readonly Semilla[];
}

// --- What comes out of it ---------------------------------------------------------------------------
export interface Suelo {
  readonly tierra: Campo;
  readonly loma: Campo;
}
export interface Caja {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Loma {
  readonly puntos: Linea;
  readonly caja: Caja;
  readonly area: number;
  /** Its pits: down there is the ground of the island. */
  readonly hoyos: Linea[];
}
export interface Isla {
  readonly puntos: Linea;
  readonly caja: Caja;
  readonly area: number;
  readonly centro: Punto;
  readonly hoyos: Linea[];
  readonly lomas: Loma[];
  readonly fondo: number;
}
export interface Paso {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  /** How far along the stroke. */
  readonly s: number;
}
export interface Extremo {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
/** A hanging bridge between two islands, or a pier when there is nothing on the other side. */
export interface Colgante {
  readonly clave: string;
  readonly muelle: boolean;
  readonly a: Extremo;
  readonly b: Extremo;
  readonly largo: number;
}
export interface Puente {
  readonly clave: string;
  readonly a: Paso;
  readonly b: Paso;
  readonly z: number;
  readonly largo: number;
}
export interface Escalera {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly w: number;
}
export interface Cascada {
  readonly clave: string;
  readonly isla: number;
  readonly borde: Linea;
  readonly z: number;
  readonly fondo: number;
}
export interface Plaza {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly brazos: number;
  readonly z: number;
}
export type NombreDePlanta =
  | 'manzano'
  | 'cerezo'
  | 'ambar'
  | 'pino'
  | 'sauce'
  | 'arbusto'
  | 'flores'
  | 'helecho'
  | 'junco'
  | 'nenufar';
export interface Planta {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly k: number;
  readonly tipo: NombreDePlanta;
}
export interface Farol {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
export interface Guirnalda {
  readonly clave: string;
  readonly z: number;
  readonly palos: readonly ({ readonly x: number; readonly y: number } | null)[];
}
/** A house as it is seen: which side it shows and how high it stands. */
export interface CasaDePie extends Casa {
  readonly lado: 1 | -1;
  readonly z: number;
  readonly clave: string;
}
export interface Silvestre {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tipo: 'flores' | 'mata' | 'piedra' | 'hongos';
  readonly s: number;
}
/** A building that was there from the start. Nobody builds on its ground. */
export interface Fija {
  readonly id: 'tesoreria' | 'mercado' | 'baliza' | 'remache';
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}
/** All that somebody who looks for a free place has to look at. */
export interface Entorno {
  readonly suelo: Suelo;
  readonly mojado: Campo;
  readonly pisado: Campo;
  readonly casas: readonly Casa[];
  readonly plazas: readonly Plaza[];
}
