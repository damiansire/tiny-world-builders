/* The clouds: near the ground only their shadows are seen, and from far the clouds that make them. */
import { TAU, escalon } from '../../../../drawings/pincel';
import { ovalo } from '../dibujos/solido';
import { estampar, soltarHoja } from '../lienzo';
import { R } from '../suelo';
import type { Caja, Lienzo } from '../tipos';

/** Each one: where it begins, how big it is and how fast it goes. */
const NUBES = [
  [0, -700, 3.4, 13],
  [900, -160, 4.1, 10],
  [-700, 380, 3.7, 11.5],
  [350, 760, 3, 12.5],
] as const;
/** When one goes out on one side it comes in on the other. */
const VUELTA = 3800;
type Bulto = readonly [x: number, y: number, rx: number, ry: number];
const BULTOS: readonly Bulto[] = [
    [70, 74, 56, 34],
    [116, 56, 60, 38],
    [156, 78, 50, 30],
    [110, 88, 66, 26],
  ],
  COPOS: readonly Bulto[] = [
    [62, 74, 40, 26],
    [104, 58, 46, 33],
    [150, 74, 42, 25],
    [110, 84, 62, 20],
  ],
  W = 220,
  H = 130;

export function crearNubes() {
  const sombra = estampar([0, 0, W, H], 1, (ctx) => {
      ctx.fillStyle = '#16245c';
      for (const b of BULTOS) {
        ovalo(ctx, ...b);
        ctx.fill();
      }
    }),
    nube = estampar([0, 0, W, H], 2, (ctx) => {
      for (const [baja, mengua, color] of [
        [9, 0, '#c9cdf0'],
        [3, 0, '#e9ebfb'],
        [-3, 6, '#ffffff'],
      ] as const) {
        ctx.fillStyle = color;
        for (const [x, y, rx, ry] of COPOS) {
          ovalo(ctx, x + baja * 0.4, y + baja, rx - mengua, ry - (mengua ? 5 : 0));
          ctx.fill();
        }
      }
    });
  const donde = (t: number) =>
    NUBES.map(([x, y, e, v]) => ({
      x: ((x + t * v + VUELTA / 2) % VUELTA) - VUELTA / 2,
      y,
      e,
    }));
  return {
    sombras(ctx: Lienzo, [x0, y0, x1, y1]: Caja, t: number): void {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.clip();
      ctx.globalAlpha = 0.17;
      for (const { x, y, e } of donde(t))
        if (x + W * e > x0 && x < x1 && y + H * e > y0 && y < y1)
          ctx.drawImage(sombra.tela, x, y, W * e, H * e);
      ctx.restore();
    },
    /** `aumento` is how close the camera is, next to how it was at the beginning. */
    pintar(ctx: Lienzo, t: number, aumento: number): void {
      const seVen = escalon(0.78, 0.5, aumento);
      if (seVen < 0.01) return;
      ctx.globalAlpha = 0.93 * seVen;
      for (const { x, y, e } of donde(t)) {
        const nx = x - 90,
          ny = y - 150;
        if (Math.hypot(nx + (W / 2) * e, ny + (H / 2) * e) < R + 260)
          ctx.drawImage(nube.tela, nx, ny, W * e * 0.8, H * e * 0.8);
      }
      ctx.globalAlpha = 1;
    },
    destruir: () => [sombra, nube].forEach(soltarHoja),
  };
}
