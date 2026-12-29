/* Water that moves: the falls, and the drops of a fountain. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { ALZA, C, mezcla } from './mapa';
import type { Plano } from './plano';
import type { Desnivel, Lienzo, Punto3 } from './tipos';

export type Aguas = ReturnType<typeof crearAguas>;
/** Where the water bends over the edge, on its way from 0 (up) to 1 (down). Less than 0 is still flat. */
const DOBLA = 0.16;

export function crearAguas(
  { cam, P, en, sitios, sumar }: Camara,
  { suelto, pararse }: Plano,
  quieto: () => boolean,
) {
  return {
    cascada(ctx: Lienzo, q: Desnivel, reloj: number): void {
      suelto(ctx);
      const t = quieto() ? 0.3 : reloj,
        deFrente = q.d === 3,
        lado = q.d === 0 ? 1 : -1;
      const arriba = q.de * ALZA - 10,
        abajo = q.a * ALZA - 8;
      const u0 = q.i * C + (deFrente ? 7 : 0),
        u1 = (q.i + (deFrente ? q.n : 1)) * C - (deFrente ? 7 : 0),
        v0 = q.j * C + (deFrente ? 0 : 7),
        v1 = (q.j + (deFrente ? 1 : q.n)) * C - (deFrente ? 0 : 7),
        borde = lado > 0 ? u1 : u0;
      /** x goes along its edge and y down it, both from 0 to 1. */
      const punto = (x: number, y: number): Punto3 => {
        const h = mezcla(arriba - 2, abajo, (y - DOBLA) / (1 - DOBLA));
        if (deFrente) {
          const u = mezcla(u0, u1, x);
          if (y < 0) return [u, v0 - 34 * y, arriba];
          return y < DOBLA ? [u, v0 + 2 - 60 * y, arriba - 3 * y] : [u, v0 - 9 - 5 * y, h];
        }
        const v = mezcla(v0, v1, x);
        if (y < DOBLA) return [borde + lado * (y < 0 ? 30 : 50) * y, v, arriba];
        return [borde + lado * (8 + 6 * y), v, h];
      };
      const lonja = (x0: number, x1: number, ys: readonly number[], a: CanvasPath = ctx): void => {
        if (a === ctx) ctx.beginPath();
        sumar(
          a,
          sitios([...ys.map((y) => punto(x0, y)), ...ys.toReversed().map((y) => punto(x1, y))]),
          false,
        );
      };
      const pintar = (color: string): void => {
        ctx.fillStyle = color;
        ctx.fill();
      };
      lonja(0, 1, [0, DOBLA, 0.6, 1]);
      ctx.lineWidth = 5 * cam.S;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = TINTA;
      ctx.stroke();
      lonja(0, 1, [-1, 0, DOBLA, 0.6, 1]);
      pintar('#6cc7cf');
      for (const x of [0, 0.9]) {
        lonja(x, x + 0.1, [0.1, DOBLA, 0.6, 1]);
        pintar('#4bb0c0');
      }
      const hilos = q.n * 5,
        // By color: each fill has its price, however small it is.
        [claros, blancos, sombraDeEspuma, espumas] = [0, 1, 2, 3].map(() => new Path2D());
      for (let k = 0; k < hilos; k++) {
        const x = (k + 0.5) / hilos + (azar(k * 3.1 + q.c) - 0.5) * 0.05,
          cae = ((t * (0.7 + 0.5 * azar(k + q.c)) + azar(k * 7 + q.c)) % 1.3) - 0.25,
          y0 = Math.max(-0.5, cae),
          y1 = Math.min(1, cae + 0.3 + 0.25 * azar(k * 5));
        if (y1 <= y0) continue;
        lonja(
          x - 0.016,
          x + 0.016,
          [y0, ...[0, DOBLA, 0.6].filter((y) => y > y0 && y < y1), y1],
          k % 3 ? claros : blancos,
        );
      }
      ctx.fillStyle = '#c6f0ec';
      ctx.fill(claros);
      ctx.fillStyle = '#ffffff';
      ctx.fill(blancos);
      // Foam where it lands.
      const espuma = q.n * 4 + 1;
      for (let k = 0; k <= espuma; k++) {
        const x = k / espuma;
        const [p] = sitios([
          deFrente
            ? [mezcla(u0 - 6, u1 + 6, x), v0 - 15 - 6 * azar(k), abajo]
            : [borde + lado * 18, mezcla(v0, v1, x), abajo],
        ]);
        if (!p) continue;
        en(...p);
        const r = (7 + 4 * azar(k * 3 + q.c) + 2.2 * Math.sin(t * 5 + k * 1.9)) * P.s;
        const suya = k % 2 ? espumas : sombraDeEspuma;
        suya.moveTo(P.x + r * 1.25, P.y);
        suya.ellipse(P.x, P.y, r * 1.25, r * 0.85, 0, 0, TAU);
      }
      ctx.fillStyle = '#dff6f2';
      ctx.fill(sombraDeEspuma);
      ctx.fillStyle = '#ffffff';
      ctx.fill(espumas);
    },
    fuente(ctx: Lienzo, t: number, e: number): void {
      if (quieto()) return;
      pararse(ctx, e);
      for (const [color, si] of [
        ['#c6f0ec', (k: number) => k % 3 > 0],
        ['#ffffff', (k: number) => k % 3 === 0],
      ] as const) {
        ctx.beginPath();
        for (let k = 0; k < 18; k++) {
          if (!si(k)) continue;
          const f = (t * 1.1 + k / 18) % 1,
            a = (k * 2.4) % TAU,
            x = Math.cos(a) * 40 * f,
            y = -58 - 56 * f * (1 - f) + 42 * f * f + Math.sin(a) * 12 * f;
          ctx.moveTo(x + 2.6, y);
          ctx.arc(x, y, 2.6, 0, TAU);
        }
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      for (let k = 0; k < 2; k++) {
        const f = (t * 0.6 + k / 2) % 1;
        ctx.globalAlpha = 0.8 * (1 - f);
        ctx.beginPath();
        ctx.ellipse(0, -14, 14 + 34 * f, 4 + 9 * f, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
}
