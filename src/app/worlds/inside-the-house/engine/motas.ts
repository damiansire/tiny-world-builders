/* Dust: what a piece lifts when it falls, and what a front throws when it closes. */
import type { Caja } from './casa';
import type { Lienzo, NombreDeCasa } from './tipos';
import { elipse } from './trazos';

interface Mota {
  readonly casa: NombreDeCasa;
  readonly dura: number;
  readonly r: number;
  readonly color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}
const DEL_SUELO = ['#e8d9b8', '#e8d9b8', '#cfd9b0'];
/** From -1 to 1, one for each. */
const aLoAncho = (n: number): number[] =>
  Array.from({ length: n }, (_, k) => (k / (n - 1)) * 2 - 1);
const alAzar = (n: number): number => (Math.random() - 0.5) * n;

export function crearMotas(quieto: () => boolean) {
  let motas: Mota[] = [];
  return {
    hay: () => motas.length > 0,
    /** Around a piece that is let go, or that goes away. */
    soplar(casa: NombreDeCasa, { x, y, w }: Caja, color: string, cuantas = 9): void {
      if (quieto()) return;
      for (const l of aLoAncho(cuantas))
        motas.push({
          casa,
          x: x + (w * (1 + l)) / 2,
          y,
          vx: l * 70 + alAzar(30),
          vy: -20 - Math.random() * 42,
          r: 3 + Math.random() * 5,
          color,
          t: 0,
          dura: 0.5 + Math.random() * 0.3,
        });
    },
    /** All along the foot of a house, `mitad` to each side. */
    alCerrar(casa: NombreDeCasa, mitad: number): void {
      if (quieto()) return;
      aLoAncho(26).forEach((l, k) =>
        motas.push({
          casa,
          x: l * mitad,
          y: 4,
          vx: l * 90 + alAzar(50),
          vy: -16 - Math.random() * 50,
          r: 6 + Math.random() * 9,
          color: DEL_SUELO[k % 3],
          t: 0,
          dura: 0.7 + Math.random() * 0.5,
        }),
      );
    },
    avanzar(dt: number): void {
      for (const p of motas) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - dt * 3;
        p.vy += 30 * dt;
      }
      motas = motas.filter((p) => p.t < p.dura);
    },
    dibujar(ctx: Lienzo, casa: NombreDeCasa): void {
      for (const p of motas) {
        if (p.casa !== casa) continue;
        const k = p.t / p.dura,
          r = p.r * (0.6 + k);
        ctx.globalAlpha = (1 - k) * 0.85;
        elipse(ctx, p.x, p.y, r, r, p.color);
      }
      ctx.globalAlpha = 1;
    },
  };
}
