/*
 * Colors on their way to a canvas. The drawings of the islands do not know that there are hours: they give their
 * color to the canvas as always, and here it is changed before the canvas has it.
 */
import { TINTA } from '../../../drawings/pincel';
import { SOMBRA } from '../../floating-islands/engine/pintar';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { css, leer, mezclar, por } from './color';
import type { LuzDelDia } from './horas';

/** A color, or a gradient. */
type Pintura = string | CanvasGradient | CanvasPattern;
export type Tinte = (color: Pintura) => Pintura;

/** From now on, each color that is given to this canvas goes through `f` first. */
export function tenir(ctx: Lienzo, f: Tinte): Lienzo {
  for (const n of ['fillStyle', 'strokeStyle'] as const) {
    const { get, set } = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, n)!;
    Object.defineProperty(ctx, n, {
      configurable: true,
      get,
      set(v: Pintura) {
        set!.call(this, f(v));
      },
    });
  }
  return ctx;
}

/** The shade that some drawings bring is always on the same side: here the hour lays it. */
export const sinSombra: Tinte = (color) => (color === SOMBRA ? 'transparent' : color);

/** The colors of a drawing that give light, and the color of the light that each one gives. */
export type Emite = Readonly<Record<string, string>>;
/** Only what gives light is left; the rest is black, and to add black changes nothing. */
export const soloLuz =
  (emite: Emite): Tinte =>
  (color) => {
    if (typeof color !== 'string') return '#000';
    const a = leer(color)?.a ?? 1;
    return emite[color] ?? `rgba(0,0,0,${a})`;
  };

/** What is drawn on each frame has no picture that can be lit: its colors take the hour one by one. */
export function crearTono(): (color: Pintura, luz: LuzDelDia) => Pintura {
  let tonos = new Map<string, string>(),
    de: LuzDelDia | null = null;
  return (color, luz) => {
    // The ink does not change: it is what holds the drawing.
    if (typeof color !== 'string' || color === TINTA) return color;
    if (luz !== de) {
      de = luz;
      tonos = new Map();
    }
    let r = tonos.get(color);
    if (r === undefined) {
      const c = leer(color);
      r = c ? css(por(c.color, mezclar(...luz.cosa, 0.42)), c.a) : color;
      tonos.set(color, r);
    }
    return r;
  };
}
