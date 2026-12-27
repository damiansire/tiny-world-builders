/* How a house opens and closes: each part of it has its own clock. All of them are pure functions of the time. */
import { limitar } from '../../../drawings/azar';

export interface Partes {
  /** How close the camera is: 0 is outside, 1 is in the house. */
  readonly cam: number;
  /** How open the front is, and the lid of the roof. They can go a bit past 1. */
  readonly muro: number;
  readonly tapa: number;
}
export const CERRADA: Partes = { cam: 0, muro: 0, tapa: 0 },
  ABIERTA: Partes = { cam: 1, muro: 1, tapa: 1 };
/** In seconds. */
export const DURA = { abrir: 1.9, cerrar: 1.35 } as const;
/** When the front gets to its place, closing. */
export const GOLPE = 0.8;

const entre = (a: number, b: number, t: number): number => limitar((t - a) / (b - a), 0, 1);
/** Slow at both ends. */
export const suave = (k: number): number => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
/** It goes on moving after it got there, less each time. */
const rebote = (t: number, vaiven: number, freno: number): number =>
  t > 0 ? Math.sin(t * vaiven) * Math.exp(-t * freno) : 0;

export function alAbrir(t: number): Partes {
  const k = entre(0.2, 1.12, t),
    q = entre(0.5, 1.3, t);
  /** The latch gives, the wall waits an instant, and it swings: past its place, and back. */
  const muro =
    t < 0.2
      ? 0.05 * Math.sin((t / 0.2) * Math.PI * 0.5)
      : 0.05 +
        0.95 * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) +
        0.035 * rebote(t - 1, 13, 5.5);
  return {
    cam: suave(entre(0.12, 1.42, t)),
    muro,
    tapa: q && 1 - (1 - q) ** 3 + Math.sin(q * Math.PI) * 0.05,
  };
}
export function alCerrar(t: number): Partes {
  const m = entre(0.12, GOLPE, t);
  return {
    cam: 1 - suave(entre(0.1, 1.2, t)),
    muro: m < 1 ? 1 - m ** 2.4 : Math.max(0, 0.05 * rebote(t - GOLPE, 17, 9)),
    tapa: 1 - entre(0, 0.52, t) ** 2,
  };
}
