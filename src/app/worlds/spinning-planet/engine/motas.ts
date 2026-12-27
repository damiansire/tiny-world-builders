/* Bits that fly off when something is done: dust, leaves and drops. */
import { TAU, TINTA, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { V3 } from './vector';

export type Tipo = 'polvo' | 'hoja' | 'gota';
interface Mota {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Down, to the middle of the planet. */
  readonly gx: number;
  readonly gy: number;
  /** From 0 to 1, how much of its life has gone. */
  va: number;
  readonly dura: number;
  readonly r: number;
  a: number;
  readonly tipo: Tipo;
  readonly color: string;
}
/** More than these at once are only a cloud. */
const TOPE = 320;

export function crearMotas({ cam, ver, en }: Camara, quieto: () => boolean) {
  let motas: Mota[] = [];
  return {
    hay: () => motas.length > 0,
    /** From a place on the planet, `h` high. */
    soltar(n: V3, h: number, cuantas: number, tipo: Tipo, color: string, fuerza = 1): void {
      if (quieto()) return;
      const [x, y, z] = en(n, h),
        u = ver(n),
        { E } = cam;
      if (z < 0) return;
      for (let i = 0; i < cuantas && motas.length < TOPE; i++) {
        const a = Math.random() * TAU,
          v = (30 + Math.random() * 80) * fuerza * E;
        motas.push({
          x,
          y,
          vx: Math.cos(a) * v + u[0] * 70 * E,
          vy: Math.sin(a) * v * 0.7 - u[1] * 70 * E - 20 * E,
          gx: -u[0] * 190 * E,
          gy: u[1] * 190 * E + 60 * E,
          va: 0,
          dura: 0.5 + Math.random() * 0.45,
          r: (tipo === 'polvo' ? 8 : 5) * (0.6 + Math.random() * 0.8) * E,
          a: Math.random() * TAU,
          tipo,
          color,
        });
      }
    },
    pintar(ctx: Lienzo, dt: number): void {
      if (!motas.length) return;
      for (const m of motas) {
        const polvo = m.tipo === 'polvo',
          cae = polvo ? 0.1 : 1,
          frena = polvo ? 1 - 3 * dt : 1;
        m.va += dt / m.dura;
        m.vx = (m.vx + m.gx * dt * cae) * frena;
        m.vy = (m.vy + m.gy * dt * cae) * frena;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.a += dt * 6;
        if (m.va >= 1) continue;
        ctx.globalAlpha = 1 - m.va ** 2;
        ctx.beginPath();
        if (polvo) ctx.arc(m.x, m.y, m.r * (0.6 + m.va), 0, TAU);
        else ctx.ellipse(m.x, m.y, m.r, m.r * (m.tipo === 'gota' ? 0.8 : 0.45), m.a, 0, TAU);
        ctx.fillStyle = m.color;
        ctx.fill();
        if (polvo) continue;
        ctx.lineWidth = 1.2 * cam.E;
        ctx.strokeStyle = TINTA;
        ctx.stroke();
      }
      motas = motas.filter((m) => m.va < 1);
      ctx.globalAlpha = 1;
    },
  };
}
