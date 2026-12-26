/* The curve of each bridge: what walks on it has to be at the same height as its boards. */
import type { Colgante, Puente } from './tipos';

const comba = (p: Colgante): number => (p.muelle ? 0 : Math.min(44, p.largo * 0.14));
/** `da` and `db` are how much its two islands are floating up or down now. */
export const alturaDelColgante = (p: Colgante, s: number, da: number, db: number): number =>
  p.a.z + (p.b.z - p.a.z) * s - comba(p) * 4 * s * (1 - s) - (da + (db - da) * s);

export const alturaDelPuente = (p: Puente, s: number, crece = 1): number =>
  p.z + Math.min(30, 8 + p.largo * 0.13) * Math.sin(Math.PI * s) * crece;
