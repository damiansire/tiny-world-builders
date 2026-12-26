/*
 * How the islands are lit. What the world is and how it moves does not depend on it: whoever gives `crearVista`
 * another light changes what is seen, and nothing else.
 */
import type { Camara } from './camara';
import { dibujarCascada } from './cascada';
import { crearCielo } from './cielo';
import type { crearCosas } from './cosas';
import { crearDibujante, crearRetratos, type Dibujante } from './dibujar-cosa';
import { crearEstampas, type Estampas } from './estampas';
import type { Aspecto } from './gente';
import type { Mundo } from './mundo';
import type { Hoja, Pintada } from './pintura';
import type { Sueltas } from './rocas';
import type { Cascada, Lienzo } from './tipos';

export type SeVe = (x0: number, y0: number, x1: number, y1: number) => boolean;
/** What a light can use to know what it falls on. */
export interface Escenario {
  readonly mundo: Mundo;
  readonly camara: Camara;
  readonly cosas: ReturnType<typeof crearCosas>;
  readonly ctx: Lienzo;
  /** The canvas behind the one of the islands. */
  readonly cielo: HTMLCanvasElement;
  pintadas(): readonly Pintada[];
}
export interface Luz {
  readonly estampas: Estampas;
  readonly fondo: { olvidar(): void; dibujar(t: number, dpr: number): void };
  readonly dibujarCosa: Dibujante;
  /** False when the light lays the shadows: then the pictures of the islands come without them. */
  readonly pintaSombras: boolean;
  /** The loose rocks, when some of them would be in front of what gives the light. */
  readonly sueltas?: Sueltas;
  /** How somebody who walks is seen, when it is not as always. */
  readonly aspecto?: Aspecto;
  /** Before each frame. With `todo`, it is the first one and nothing can be left for later. */
  avanzar(dt: number, todo: boolean): void;
  /** The picture of an island as it is seen now. */
  hoja(p: Pintada): Hoja | null;
  cascada(c: Cascada, t: number): void;
  /** What the air does over the islands. */
  aire(t: number, seVe: SeVe): void;
  destruir(): void;
}
export type Alumbrar = (e: Escenario) => Luz;

/** The same light always, painted in the pictures. */
export const luzFija: Alumbrar = ({ ctx, cielo, camara }) => {
  const estampas = crearEstampas();
  return {
    estampas,
    fondo: crearCielo(cielo, camara),
    dibujarCosa: crearDibujante(ctx, estampas, crearRetratos()),
    pintaSombras: true,
    avanzar: () => undefined,
    hoja: (p) => p.hoja,
    cascada: (c, t) => dibujarCascada(ctx, c, t),
    aire: () => undefined,
    destruir: () => estampas.vaciar(),
  };
};
