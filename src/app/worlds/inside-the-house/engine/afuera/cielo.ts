/* The space around the planet, and its air. */
import { azar } from '../../../../drawings/azar';
import { fotografiar } from '../../../../drawings/foto';
import { TAU } from '../../../../drawings/pincel';
import type { Lienzo } from '../tipos';
import { elipse, estrella, pintar } from '../trazos';
import { R } from './planeta';

const CIELO = [
  [0, '#12123c'],
  [0.24, '#26215e'],
  [0.44, '#5a3f88'],
  [0.62, '#a8628f'],
  [0.78, '#f09a84'],
  [1, '#ffc795'],
] as const;
interface Planeta {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly claro: string;
  readonly medio: string;
  readonly hondo: string;
  readonly anillo?: string;
}
/** In parts of the picture. */
const PLANETAS: readonly Planeta[] = [
  { x: 0.83, y: 0.17, r: 0.075, claro: '#ffd18e', medio: '#f2ab6a', hondo: '#b05a6e', anillo: '#f9b9cf' }, // prettier-ignore
  { x: 0.135, y: 0.25, r: 0.034, claro: '#b7e6d8', medio: '#8fd0c0', hondo: '#4f7f98' },
  { x: 0.66, y: 0.09, r: 0.014, claro: '#e0d3f6', medio: '#c9b6ea', hondo: '#7f6aa8' },
];

/** A picture of w x h units, with `q` pixels for each one. Whoever asks for it has to close it. */
export function fotoDelCielo(w: number, h: number, q: number): ImageBitmap {
  return fotografiar(w * q, h * q, (ctx) => {
    ctx.scale(q, q);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [t, c] of CIELO) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const cuantas = Math.round((w * h) / 5200),
      u = Math.sqrt(h / 800);
    for (let k = 0; k < cuantas; k++) {
      const x = azar(k * 1.3) * w,
        y = azar(k * 2.7 + 5) ** 1.3 * h * 0.92,
        r = (0.6 + azar(k * 6.1) * 1.1) * u,
        brillo = (0.25 + 0.7 * azar(k * 3.7)) * (1 - (y / h) * 0.7);
      elipse(ctx, x, y, r, r, `rgba(255,246,226,${brillo})`);
    }
    for (let k = 0; k < 16; k++) {
      const x = azar(k * 8.7 + 2) * w,
        y = azar(k * 4.1 + 9) * h * 0.5;
      estrella(ctx, x, y, (4 + azar(k) * 5) * u, k % 3 ? '#fff3d6' : '#ffd9a8');
    }
    for (const p of PLANETAS) pintarPlaneta(ctx, { ...p, x: p.x * w, y: p.y * h, r: p.r * h });
  });
}
function pintarPlaneta(ctx: Lienzo, { x, y, r, claro, medio, hondo, anillo }: Planeta): void {
  const arco = (a: number, b: number): void => {
    if (!anillo) return;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.9, r * 0.46, -0.32, a, b);
    pintar(ctx, null, r * 0.17);
    ctx.lineWidth = r * 0.11;
    ctx.strokeStyle = anillo;
    ctx.stroke();
  };
  // Half of its ring is behind it, and the other half in front.
  arco(Math.PI, TAU);
  ctx.save();
  elipse(ctx, x, y, r, r, medio);
  ctx.clip();
  elipse(ctx, x - r * 0.4, y - r * 0.3, r * 0.9, r * 0.8, claro);
  elipse(ctx, x + r * 0.2, y + r * 0.1, r * 0.7, r * 0.12, medio);
  elipse(ctx, x - r * 0.1, y - r * 0.36, r * 0.6, r * 0.09, medio);
  ctx.globalAlpha = 0.5;
  elipse(ctx, x + r * 0.55, y + r * 0.4, r * 0.95, r * 0.95, hondo);
  ctx.restore();
  elipse(ctx, x, y, r, r, null, Math.max(1.6, r * 0.05));
  arco(0, Math.PI);
}
/** The air of the planet, lit from behind on the left. */
export function pintarAire(ctx: Lienzo): void {
  for (const [dx, r0, r1, color, a] of [
    [-150, R - 60, R + 620, '255,176,126', 0.6],
    [0, R - 20, R + 150, '255,232,180', 0.7],
  ] as const) {
    const g = ctx.createRadialGradient(dx, 0, r0, dx, 0, r1);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(0.35, `rgba(${color},${a * 0.36})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.beginPath();
    ctx.arc(dx, 0, r1, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
  }
}
