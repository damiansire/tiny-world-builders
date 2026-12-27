/* The trees, as bodies that can be seen from any side. `k` makes each one a little different. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { copa, figura, silueta, tronco, type Bola } from './redondo';
import type { V3 } from './vector';
import { disco, type Volumen } from './volumen';

type Tonos = readonly [base: string, medio: string, claro: string];
export const VERDES: Readonly<Record<'manzano' | 'cerezo' | 'arbusto' | 'florido', Tonos>> = {
  manzano: ['#3f8a6a', '#58a981', '#8fd0a4'],
  cerezo: ['#d8789f', '#f2a0bf', '#ffd3e0'],
  arbusto: ['#3c8467', '#55a47c', '#8bcb9f'],
  florido: ['#8a7fc4', '#ab9ee0', '#d6ccf6'],
};
const GRANDE: readonly Bola[] = [
    [-18, 66, 6, 23],
    [18, 64, -8, 24],
    [2, 88, 2, 26],
    [4, 62, 20, 20],
    [-4, 64, -20, 19],
  ],
  MEDIO: readonly Bola[] = [
    [-15, 58, 4, 20],
    [15, 62, 6, 21],
    [0, 78, -4, 22],
    [0, 58, -15, 18],
  ];

export function redondo(v: Volumen, k: number, cual: 'manzano' | 'cerezo' | 'florido'): void {
  const bolas = cual === 'florido' ? MEDIO : GRANDE;
  tronco(v, 50, 7, 5, '#8a5a3c');
  copa(v, bolas, ...VERDES[cual]);
  if (cual === 'manzano') manzanas(v, k, bolas);
}
function manzanas(v: Volumen, k: number, bolas: readonly Bola[]): void {
  for (let i = 0; i < 9; i++) {
    const [x, y, z, r] = bolas[i % bolas.length],
      a = azar(k + i * 3.3) * TAU,
      e = azar(k * 1.7 + i) * 1.4 - 0.5,
      n: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
    if (v.hondo(...n) < 0.2) continue;
    const [px, py, pz] = [x + n[0] * r * 0.9, y + n[1] * r * 0.9, z + n[2] * r * 0.9],
      // Another ball of the crown, nearer to us, hides it.
      tapada = bolas.some(
        ([bx, by, bz, q]) =>
          v.hondo(bx - px, by - py, bz - pz) > 0 &&
          Math.hypot(bx - px, by - py, bz - pz) < q * 0.95,
      );
    if (tapada) continue;
    disco(v.f.ctx, v.X(px, py, pz), v.Y(px, py, pz), 4.8 * v.f.s);
    v.rellenar(v.deNoche('#e0364f'));
  }
}

/** [radius, height of the edge, how tall, color]. */
const RAMAS = [
  [31, 12, 44, '#2c6f5e'],
  [25, 38, 38, '#348067'],
  [18, 62, 34, '#429274'],
] as const;
const RAMAS_DESDE_ABAJO = [...RAMAS].reverse();
export function pino(v: Volumen, nevado: boolean): void {
  const { f } = v,
    { ctx } = f,
    // The lit half goes from the tip to the part of the edge on the side of the light.
    aLaIzquierda = f.lx < 0,
    luz = v.deNoche(nevado ? '#eef2fb' : '#5fb08a');
  v.deCanto();
  ctx.beginPath();
  ctx.rect(-4.5, -20 * f.len, 9, 22 * f.len + 3);
  figura(v, v.deNoche('#7a4f38'));
  for (const [r, y, h, color] of f.uz < 0 ? RAMAS_DESDE_ABAJO : RAMAS) {
    silueta(
      v,
      [
        [r, y],
        [r * 0.93, y + 3],
        [0, y + h],
      ],
      8,
    );
    figura(v, v.deNoche(color, 0.05));
    ctx.beginPath();
    ctx.moveTo(0, 3 - (y + h) * f.len);
    ctx.ellipse(
      0,
      -y * f.len,
      r - 1.5,
      (r - 1.5) * f.k,
      0,
      aLaIzquierda ? Math.PI : 0,
      Math.PI * (aLaIzquierda ? 0.56 : 0.44),
      aLaIzquierda,
    );
    ctx.closePath();
    v.rellenar(luz);
  }
  v.recto();
}

/** How far the branches of the willow reach, and how high they begin. */
const COPA = 41,
  BAJO = 34,
  LENGUAS = 13;
export function sauce(v: Volumen, k: number): void {
  const { f } = v,
    { ctx, len, k: chato } = f;
  tronco(v, 66, 9, 6, '#7d5a44');
  v.deCanto();
  silueta(
    v,
    [
      [COPA * 0.95, BAJO],
      [COPA, 52],
      [COPA * 0.92, 74],
      [COPA * 0.68, 92],
      [COPA * 0.3, 102],
      [0, 103],
    ],
    12,
  );
  figura(v, v.deNoche('#6da65a'));
  ctx.save();
  ctx.clip();
  const mancha = (x: number, y: number, rx: number, ry: number, color: string): void => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    v.rellenar(v.deNoche(color));
  };
  mancha(f.lx * 12, -70 * len - f.ly * 8, COPA * 0.92, 44 * len + COPA * 0.8 * chato, '#8fc06c');
  mancha(
    f.lx * 24,
    -84 * len - f.ly * 16 * chato,
    COPA * 0.42,
    17 * len + COPA * 0.3 * chato,
    '#b7dc8d',
  );
  ctx.restore();

  // The hanging branches: tongues around the edge, the near ones over the crown.
  const lenguas = Array.from({ length: LENGUAS }, (_, i) => ((i + (k % 1)) / LENGUAS) * TAU)
    .map((a) => [Math.cos(a), Math.sin(a)] as const)
    .filter(([, s]) => s > -0.25)
    .sort((p, q) => p[1] - q[1]);
  for (const [c, s] of lenguas) {
    const x = c * COPA * 0.96,
      y = -BAJO * len + s * COPA * 0.96 * chato,
      cae = (20 + azar(c * 9 + k) * 13) * len + 7 * chato,
      nace = y - 34 * len - 9 * chato,
      w = 9.5;
    ctx.beginPath();
    ctx.moveTo(x * 0.7 - w * 0.5, nace);
    ctx.quadraticCurveTo(x - w * 1.1, y - 12 * len, x - w, y + cae * 0.35);
    ctx.quadraticCurveTo(x, y + cae * 1.1, x + w, y + cae * 0.3);
    ctx.quadraticCurveTo(x + w * 1.1, y - 12 * len, x * 0.7 + w * 0.5, nace);
    v.tinta(2, v.deNoche('#4c7f49'));
    v.rellenar(v.deNoche(c * f.lx > 0 ? '#a5d17e' : '#86b866'));
  }
  v.recto();
}
