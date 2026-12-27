/* Dust, drops and leaves: they live a moment. */
import { TAU, TINTA, bola } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Lienzo } from './tipos';

interface Mota {
  u: number;
  v: number;
  h: number;
  readonly du: number;
  readonly dv: number;
  dh: number;
  readonly r: number;
  readonly color: string;
  readonly piso: number;
  readonly dura: number;
  edad: number;
}
const TOPE = 260,
  CAE = 300;
export type Motas = ReturnType<typeof crearMotas>;

export function crearMotas({ P, enMundo }: Camara, quieto: () => boolean) {
  let todas: Mota[] = [];
  return {
    hay: () => todas.length > 0,
    soltar(
      u: number,
      v: number,
      h: number,
      cuantas: number,
      colores: readonly string[],
      r = 5,
    ): void {
      if (quieto()) return;
      for (let k = 0; k < cuantas && todas.length < TOPE; k++) {
        const a = Math.random() * TAU,
          q = 30 + Math.random() * 70;
        todas.push({
          u,
          v: v - 2,
          h,
          du: Math.cos(a) * q,
          dv: Math.sin(a) * q * 0.7,
          dh: 60 + Math.random() * 120,
          r: r * (0.6 + Math.random() * 0.8),
          color: colores[k % colores.length],
          piso: h,
          dura: 0.5 + Math.random() * 0.45,
          edad: 0,
        });
      }
    },
    pintar(ctx: Lienzo, dt: number): void {
      todas = todas.filter((m) => (m.edad += dt) < m.dura);
      for (const m of todas) {
        m.u += m.du * dt;
        m.v += m.dv * dt;
        m.h = Math.max(m.piso, m.h + m.dh * dt);
        m.dh -= CAE * dt;
        enMundo(m.u, m.v, m.h);
        if (P.d > 0) continue;
        const r = m.r * P.s * (1 - (m.edad / m.dura) ** 2);
        bola(ctx, P.x, P.y, r + 1.4 * P.s, TINTA);
        bola(ctx, P.x, P.y, r, m.color);
      }
    },
  };
}
