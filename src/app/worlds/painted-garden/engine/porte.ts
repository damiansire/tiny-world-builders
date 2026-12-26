/* How big a house is: the drawing, the path to its door and the hand agree on it. */
import { CP } from './suelo';
import type { Casa, Punto } from './tipos';

/** How high each floor is, and the stone under the first one. */
export const PISO = 52,
  ZOCALO = 8;
/** The roofs come out of the walls by this much. */
export const ALERO = 20;

/** From its front to its back. */
export const fondoDe = (ancho: number): number => ancho * 0.74;
/** Half of the width of a round house. */
export const radioDe = (ancho: number): number => ancho * 0.44;

/** Just in front of its door. */
export function puertaDe({ x, y, ancho, estilo, giro }: Casa): Punto {
  const a = (giro * Math.PI) / 180,
    d = estilo === 'hongo' ? radioDe(ancho) + 14 : fondoDe(ancho) / 2 + 26;
  return [x - Math.sin(a) * d, y + Math.cos(a) * d * CP];
}
