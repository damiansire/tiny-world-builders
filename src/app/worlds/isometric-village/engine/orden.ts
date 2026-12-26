/*
 * What goes in front of what. The order of a thing is how near it is, in squares: the x and the y of the middle
 * of what it stands on, added. Here is what that does not solve.
 */
import { limitar } from '../../../drawings/azar';
import { EN_OBRA, celda, piso } from './mapa';
import type { Lugar, Terreno } from './tipos';

/** From the far corner of a square. Raised ground goes over what is behind it and under what stands on it. */
export const DEL_SUELO = 0.45;
/** The last place of a square: after who walks there, and before the raised ground in front of it. */
export const AL_BORDE = DEL_SUELO + 1 - 0.005;
/** The boards of a bridge and its far rail: after the plants behind it, and before who crosses it. */
export const TABLAS = DEL_SUELO - 0.01;

/**
 * Of `w` by `h` squares. When a side is longer its middle is too near: the ground in front would be before it.
 * It goes right before that ground, and after all that is on the border of the squares behind.
 */
export const ordenDeBloque = ({ x, y }: Lugar, w: number, h: number): number =>
  x + y + Math.min((w + h) / 2, Math.min(w, h) + (DEL_SUELO + AL_BORDE - 1) / 2);

/** Of who can be anywhere in a square: never before its own ground, nor after what hides it from the front. */
export function ordenDePie(t: Terreno, x: number, y: number): number {
  const [cx, cy] = [Math.floor(x), Math.floor(y)],
    nivel = piso(t, celda(cx, cy)),
    tapa = (c: number): boolean => piso(t, c) > nivel || EN_OBRA.has(c),
    tapado = tapa(celda(cx + 1, cy)) || tapa(celda(cx, cy + 1));
  return limitar(x + y, cx + cy + DEL_SUELO + 0.02, tapado ? cx + cy + AL_BORDE : Infinity);
}
