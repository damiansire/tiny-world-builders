/* Little things that fly: dust, leaves, drops. */
import { TAU } from '../../../drawings/pincel';
import { K } from './suelo';
import type { Lienzo } from './tipos';

export interface Punado {
  readonly colores: readonly string[];
  readonly r?: number;
  readonly hoja?: boolean;
  readonly ancho?: number;
  readonly sube?: number;
  readonly fuerza?: number;
  readonly dura?: number;
}
interface Mota {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dura: number;
  t: number;
  r: number;
  color: string;
  hoja: boolean;
}
const CAIDA = 160,
  TOPE = 260;

export function crearMotas() {
  const motas: Mota[] = [];
  return {
    hay: () => motas.length > 0,
    soltar(
      x: number,
      y: number,
      cuantas: number,
      { colores, r = 5, hoja = false, ancho = 20, sube = 60, fuerza = 90, dura = 0.6 }: Punado,
    ): void {
      for (let k = 0; k < cuantas && motas.length < TOPE; k++) {
        const a = Math.random() * TAU;
        motas.push({
          x: x + (Math.random() - 0.5) * ancho,
          y: y + (Math.random() - 0.5) * ancho * K,
          vx: Math.cos(a) * fuerza * (0.4 + Math.random() * 0.8),
          vy: Math.sin(a) * fuerza * 0.5 - sube * (0.5 + Math.random()),
          dura: dura * (0.6 + Math.random() * 0.7),
          t: 0,
          r: r * (0.6 + Math.random() * 0.8),
          color: colores[Math.floor(Math.random() * colores.length)],
          hoja,
        });
      }
    },
    dibujar(ctx: Lienzo, dt: number): void {
      for (let k = motas.length - 1; k >= 0; k--) {
        const m = motas[k];
        m.t += dt;
        if (m.t > m.dura) {
          motas.splice(k, 1);
          continue;
        }
        m.vy += CAIDA * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= 1 - dt * 1.6;
        const u = m.t / m.dura;
        ctx.globalAlpha = u > 0.6 ? (1 - u) / 0.4 : 1;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        if (m.hoja) ctx.ellipse(m.x, m.y, m.r, m.r * 0.45, m.t * 7 + m.r, 0, TAU);
        else ctx.arc(m.x, m.y, m.r * (1 - u * 0.5), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}
