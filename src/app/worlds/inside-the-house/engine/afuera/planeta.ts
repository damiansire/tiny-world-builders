/* The planet, seen from its side: everything that stands on it is a turn, and how far down from the horizon. */
import type { Lienzo, NombreDeCasa, Punto } from '../tipos';

export const R = 2600;
export interface Sitio {
  readonly giro: number;
  readonly baja: number;
}
/** Whether something that stands there is on the screen. */
export type SeVe = (sitio: Sitio) => boolean;
/** Where each house stands. */
export const SITIOS: Readonly<Record<NombreDeCasa, Sitio>> = {
  hongo: { giro: -0.312, baja: 104 },
  gema: { giro: 0, baja: 128 },
  taller: { giro: 0.318, baja: 108 },
};
/** From left to right. */
export const EN_ORDEN: readonly NombreDeCasa[] = ['hongo', 'gema', 'taller'];

export const enElPlaneta = (giro: number, baja: number): Punto => [
  Math.sin(giro) * (R - baja),
  -Math.cos(giro) * (R - baja),
];
/** From here on, (0, 0) is that place, and up is away from the planet. */
export function pararse(ctx: Lienzo, { giro, baja }: Sitio, escala = 1): void {
  ctx.rotate(giro);
  ctx.translate(0, -(R - baja));
  ctx.scale(escala, escala);
}
/** The shadow of something that stands there. */
export const SOMBRA = (a: number): string => `rgba(40,26,74,${a})`;
