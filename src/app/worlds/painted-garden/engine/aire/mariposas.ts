/* Some butterflies that go around the middle of the garden. */
import { TAU } from '../../../../drawings/pincel';
import { figura, ovalo } from '../dibujos/solido';
import { azar, mez, ruido } from '../numeros';
import type { Caja, Lienzo } from '../tipos';

const COLORES = ['#ffd75e', '#ffffff', '#ff9fcf', '#c9b6ff'];
/** The middle of where they fly, and how far from it they go. */
const MEDIO = -380,
  LEJOS = 820;

export function crearMariposas() {
  const todas = Array.from({ length: 7 }, (_, k) => ({
    x: (azar(k, 95) - 0.5) * 1500,
    y: -780 + azar(k, 96) * 760,
    k,
    color: COLORES[k % COLORES.length],
  }));
  return {
    avanzar(dt: number, t: number): void {
      for (const m of todas) {
        const a = ruido(t * 0.22 + m.k * 9, 3, 91) * TAU * 2;
        m.x += Math.cos(a) * 24 * dt;
        m.y += Math.sin(a) * 17 * dt;
        if (Math.hypot(m.x, m.y - MEDIO) < LEJOS) continue;
        m.x *= 1 - 0.3 * dt;
        m.y = mez(m.y, MEDIO, 0.3 * dt);
      }
    },
    pintar(ctx: Lienzo, [x0, y0, x1, y1]: Caja, t: number): void {
      for (const { x, y, k, color } of todas) {
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        const vuela = y - 26 + Math.sin(t * 3 + k) * 6,
          abre = 0.35 + 0.65 * Math.abs(Math.sin(t * 11 + k));
        ctx.fillStyle = 'rgba(27,42,94,.26)';
        ovalo(ctx, x + 9, y + 5, 4.5 * abre, 2.4);
        ctx.fill();
        for (const s of [-1, 1]) {
          ovalo(ctx, x + s * 3.6 * abre, vuela, 4.2 * abre, 5.2, s * 0.5);
          figura(ctx, color, 1.6);
        }
      }
    },
  };
}
