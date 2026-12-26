/* The dust of each change, and the light that goes from the piece that was touched to each one that depends on it. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../drawings/pincel';
import { altura, ver } from './mapa';
import type { Hilo, Llegada, PiezaVista } from './oleada';
import type { Lienzo } from './tipos';

type Materia = 'polvo' | 'agua' | 'hojas';
interface Mota {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly t: number;
  readonly dura: number;
  readonly r: number;
  readonly de: Materia;
  readonly k: number;
}
const HOJAS = ['#4f9f78', '#a8d077', '#ffadcd', '#79c096'];
export type Motas = ReturnType<typeof crearMotas>;

export function crearMotas(vistas: readonly PiezaVista[], hilos: Hilo[]) {
  let motas: Mota[] = [];
  function dibujarMota(ctx: Lienzo, m: Mota, u: number): void {
    ctx.globalAlpha = 1 - u * u;
    if (m.de !== 'hojas') {
      const crece = m.de === 'polvo' ? 0.7 + u : 0.7;
      bola(ctx, m.x, m.y, m.r * crece, m.de === 'agua' ? '#d3f4f1' : '#fff1dc');
      return;
    }
    ctx.fillStyle = HOJAS[m.k % 4];
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, m.r, m.r * 0.5, u * 5 + m.k, 0, TAU);
    ctx.fill();
  }
  function dibujarHilo(ctx: Lienzo, { a, b }: Hilo, u: number): void {
    const punta = ({ c, d }: PiezaVista) => ver(c.x, c.y, altura(d.nivel) + 14),
      [px, py] = punta(vistas[a]),
      [qx, qy] = punta(vistas[b]);
    for (let j = 0; j < 5; j++) {
      const s = limitar(u - j * 0.07, 0, 1),
        x = px + (qx - px) * s,
        y = py + (qy - py) * s - Math.sin(s * Math.PI) * 44;
      if (!j) bola(ctx, x, y, 7.5, TINTA);
      bola(ctx, x, y, 5.4 - j, j ? '#ffd27a' : '#fff6e0');
    }
  }
  return {
    /** A piece changed: what jumps from it is what it is made of. */
    saltar({ v: { c, d }, tocada }: Llegada, t: number): void {
      const [x, y] = ver(c.x, c.y, altura(d.nivel)),
        de: Materia = d.nivel === 0 ? 'agua' : d.brota ? 'hojas' : 'polvo';
      for (let k = 0; k < (tocada ? 12 : 5); k++) {
        const a = Math.random() * TAU,
          f = 40 + Math.random() * 90,
          sube = de === 'polvo' ? 20 : 90;
        motas.push({
          x: x + Math.cos(a) * 26,
          y: y + Math.sin(a) * 13,
          vx: Math.cos(a) * f,
          vy: Math.sin(a) * f * 0.4 - sube,
          t,
          dura: 0.45 + Math.random() * 0.4,
          r: 3 + Math.random() * 5,
          de,
          k,
        });
      }
    },
    hay: (): boolean => motas.length > 0 || hilos.length > 0,
    pintar(ctx: Lienzo, t: number, dt: number): void {
      for (let k = hilos.length - 1; k >= 0; k--) {
        const u = (t - hilos[k].t) / (hilos[k].dura + 0.12);
        if (u < 1) dibujarHilo(ctx, hilos[k], u);
        else hilos.splice(k, 1);
      }
      motas = motas.filter((m) => t - m.t < m.dura);
      for (const m of motas) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= 1 - 2.2 * dt;
        m.vy += (m.de === 'polvo' ? -10 : 260) * dt;
        dibujarMota(ctx, m, (t - m.t) / m.dura);
      }
      ctx.globalAlpha = 1;
    },
  };
}
