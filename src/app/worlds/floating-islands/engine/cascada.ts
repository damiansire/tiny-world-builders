/* Water that falls: from an island to the void, or from a terrace to its island. */
import { bola } from '../../../drawings/pincel';
import { K, hash, ultimo } from './suelo';
import type { Cascada, Lienzo, Punto } from './tipos';

/** The colors of the water that falls, from the top to the bottom. */
export interface Tintes {
  readonly cae: readonly [u: number, color: string][];
  readonly hilos: readonly [u: number, color: string][];
  readonly labio: string;
  readonly gota: string;
  readonly pompas: readonly [string, string];
}
const AL_VACIO: Tintes = {
    cae: [
      [0, 'rgba(112, 205, 216, 1)'],
      [0.45, 'rgba(112, 205, 216, .92)'],
      [1, 'rgba(150, 190, 232, 0)'],
    ],
    hilos: [
      [0, 'rgba(246, 254, 250, .95)'],
      [0.6, 'rgba(236, 250, 250, .8)'],
      [1, 'rgba(220, 236, 255, 0)'],
    ],
    labio: '#f4fdf9',
    gota: '#d9f4f7',
    pompas: ['#d4f3f2', '#f4fdf9'],
  },
  A_LA_ISLA: Tintes = {
    ...AL_VACIO,
    cae: [[0, '#6fcbd6']],
    hilos: [
      [0, 'rgba(246, 254, 250, .95)'],
      [1, 'rgba(236, 250, 250, .8)'],
    ],
  };

export function dibujarCascada(
  ctx: Lienzo,
  { borde, z, fondo: L, clave }: Cascada,
  t: number,
  { cae, hilos, labio, gota, pompas }: Tintes = z === 0 ? AL_VACIO : A_LA_ISLA,
): void {
  const p = borde.map(([x, y]): Punto => [x, y * K - z + 7]).reverse(),
    a = p[0],
    b = ultimo(p),
    ancho = Math.max(14, b[0] - a[0]);
  const y0 = Math.min(a[1], b[1]),
    enVacio = z === 0,
    s = clave.length * 7 + Math.round(a[0]);
  const g = ctx.createLinearGradient(0, y0, 0, y0 + L);
  for (const [u, color] of cae) g.addColorStop(u, color);
  const abre = enVacio ? ancho * 0.1 : 2;
  ctx.beginPath();
  for (const q of p) ctx.lineTo(q[0], q[1] - 3);
  ctx.quadraticCurveTo(b[0] + abre * 0.3, b[1] + L * 0.3, b[0] + abre, b[1] + L);
  // On the ground, its foot goes as the edge does.
  if (!enVacio) for (const q of p.slice(1, -1).reverse()) ctx.lineTo(q[0], q[1] + L);
  ctx.lineTo(a[0] - abre, a[1] + L);
  ctx.quadraticCurveTo(a[0] - abre * 0.3, a[1] + L * 0.3, a[0], a[1] - 3);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  if (!enVacio) {
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(43, 27, 51, .5)';
    ctx.stroke();
  }
  const blanca = ctx.createLinearGradient(0, y0, 0, y0 + L);
  for (const [u, color] of hilos) blanca.addColorStop(u, color);
  const n = Math.max(3, Math.round(ancho / 10));
  ctx.strokeStyle = blanca;
  ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n,
      x = a[0] + (b[0] - a[0]) * u,
      y = p[Math.round(u * (p.length - 1))][1],
      v = hash(k, s, 210);
    ctx.lineWidth = 2 + v * 3.4;
    ctx.setLineDash([18 + v * 40, 16 + 30 * hash(k, s, 211)]);
    ctx.lineDashOffset = -t * (enVacio ? 190 : 120) * (0.8 + v * 0.4) - v * 200;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (u - 0.5) * abre * 2, y + L * (enVacio ? 0.86 + v * 0.14 : 0.94));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = labio;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const q of p) ctx.lineTo(q[0], q[1] - 3);
  ctx.stroke();
  for (let k = 0; k < (enVacio ? 9 : 7); k++) {
    const v = hash(k, s, 212),
      u = (t * (enVacio ? 0.45 : 1.1) + v) % 1;
    if (enVacio) {
      ctx.globalAlpha = 0.75 * (1 - u);
      bola(
        ctx,
        a[0] - 4 + v * (ancho + 8) + Math.sin(k + t) * 3,
        y0 + L * (0.5 + 0.6 * u),
        2 + 3.4 * hash(k, s, 213),
        gota,
      );
    } else {
      const x = a[0] + (k / 6) * ancho;
      bola(
        ctx,
        x,
        p[Math.round((k / 6) * (p.length - 1))][1] + L - 3 - Math.abs(Math.sin(t * 5 + k * 2)) * 4,
        5.5 + v * 3,
        pompas[k % 2],
      );
    }
  }
  ctx.globalAlpha = 1;
}
