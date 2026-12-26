/* Dust, leaves and drops: what answers to the hand. They live a moment. */
import { TAU, bola } from '../../../drawings/pincel';
import { P } from './iso';
import type { Lienzo } from './tipos';

const COLORES = {
  polvo: ['#f7e7c4', '#dcc196', '#fff6e0'],
  hoja: ['#62b06f', '#9ad583', '#d3eea0'],
  gota: ['#bff0f0', '#62c6d8', '#ffffff'],
  tierra: ['#b07b55', '#cf9a68', '#8bbf7c'],
  papel: ['#ff9fcb', '#ffd35c', '#fff4e0'],
} as const;
export type Polvo = keyof typeof COLORES;
interface Mota {
  x: number;
  y: number;
  readonly vx: number;
  vy: number;
  readonly piso: number;
  readonly r: number;
  readonly dura: number;
  readonly color: string;
  edad: number;
}
const TOPE = 260,
  CAE = 300;
export type Motas = ReturnType<typeof crearMotas>;

export function crearMotas(quieto: () => boolean) {
  let todas: Mota[] = [];
  return {
    hay: () => todas.length > 0,
    /** From a point of the world, in units. */
    soplar(que: Polvo, x: number, y: number, z: number, cuantas = 7): void {
      if (quieto()) return;
      const [px, py] = P(x, y, z);
      for (let k = 0; k < cuantas && todas.length < TOPE; k++) {
        const a = Math.random() * TAU,
          v = 26 + Math.random() * 60;
        todas.push({
          x: px + Math.cos(a) * 16,
          y: py + Math.sin(a) * 8,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.45 - 46 - Math.random() * 60,
          piso: py + Math.sin(a) * 16 + 6,
          r: 2 + Math.random() * 2.6,
          edad: 0,
          dura: 0.5 + Math.random() * 0.35,
          color: COLORES[que][k % 3],
        });
      }
    },
    pintar(c: Lienzo, dt: number): void {
      todas = todas.filter((m) => (m.edad += dt) < m.dura);
      for (const m of todas) {
        m.vy += CAE * dt;
        m.x += m.vx * dt;
        m.y = Math.min(m.piso, m.y + m.vy * dt);
        c.globalAlpha = Math.min(1, (m.dura - m.edad) * 5);
        bola(c, m.x, m.y, m.r, m.color);
      }
      c.globalAlpha = 1;
    },
  };
}
