/* A crown painted leaf by leaf, with the same brush as the grass, and the trunk under it. */
import { limitar } from '../../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../../drawings/pincel';
import { azar, mez } from '../numeros';
import type { Especie, Lienzo } from '../tipos';
import { figura } from './solido';

type Bola = readonly [x: number, y: number, r: number];
/** Six tones of a color, from the shade to the light. */
export type Rampa = readonly string[];
export const RAMPAS: Readonly<Partial<Record<Especie, Rampa>>> &
  Readonly<
    Record<'manzano' | 'roble' | 'cerezo' | 'dorado' | 'arbusto' | 'pino' | 'sauce', Rampa>
  > = {
  manzano: ['#23594f', '#2f7560', '#419270', '#5cac7c', '#83c486', '#b1da92'],
  roble: ['#2c5f4a', '#3f7d53', '#5c9b5c', '#80b765', '#a9cf74', '#d3e38c'],
  cerezo: ['#a5486f', '#c96390', '#e986ac', '#f8a9c4', '#ffcbdb', '#ffe9ec'],
  dorado: ['#a8582b', '#c97833', '#e59a40', '#f4b957', '#fbd479', '#ffeaa6'],
  arbusto: ['#1f5a52', '#2c7663', '#3f936f', '#5dae7c', '#86c68a', '#b7dc97'],
  pino: ['#1c4a4a', '#235b57', '#2f7360', '#3b8a6c', '#55a47a', '#86c08a'],
  sauce: ['#4c7a45', '#639551', '#7fb05c', '#9cc76a', '#bfdc80', '#dfeca0'],
};

/** One ink line around, the dark below, and the light where it comes from. */
export function copa(
  ctx: Lienzo,
  bolas: readonly Bola[],
  rampa: Rampa,
  semilla: number,
  { hoja = 3.5, espesura = 1 } = {},
): void {
  const contorno = [...bolas, ...hojasDelBorde(bolas, semilla)];
  const forma = (): void => {
    ctx.beginPath();
    for (const [x, y, r] of contorno) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  };
  forma();
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = rampa[1];
  ctx.fill();
  ctx.save();
  forma();
  ctx.clip();
  for (const [x, y, r] of [...bolas].sort((p, q) => p[1] - q[1])) {
    bola(ctx, x + r * 0.1, y + r * 0.12, r, rampa[0]);
    bola(ctx, x - r * 0.06, y - r * 0.08, r * 0.92, rampa[1]);
    bola(ctx, x - r * 0.16, y - r * 0.2, r * 0.74, rampa[2]);
    bola(ctx, x - r * 0.26, y - r * 0.32, r * 0.46, rampa[3]);
  }
  // The leaves in the light go last, over the others.
  const hojas = bolas
    .flatMap(([x, y, r], b) =>
      Array.from({ length: Math.round(((r * r) / 11) * espesura) }, (_, k) => {
        const a = azar(k, b, semilla + 2) * TAU,
          d = Math.sqrt(azar(k, b, semilla + 3)),
          u = Math.cos(a) * d,
          v = Math.sin(a) * d,
          luz = -(u * 0.6 + v * 0.74) + (azar(k, b, semilla + 4) - 0.5) * 0.8;
        return { x: x + u * r, y: y + v * r, luz, suya: azar(k, b, semilla + 5) };
      }),
    )
    .sort((p, q) => p.luz - q.luz);
  for (const { x, y, luz, suya } of hojas) {
    const tono = Math.round(mez(0.2, 4.7, (luz + 1.05) / 2.1));
    ctx.fillStyle = rampa[limitar(tono, 0, 5)];
    ctx.beginPath();
    ctx.ellipse(x, y, hoja * (0.7 + suya * 0.6), hoja * (0.42 + suya * 0.3), suya * 9, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
/** Little balls around the big ones, so that the outline is made of leaves. */
function hojasDelBorde(bolas: readonly Bola[], semilla: number): readonly Bola[] {
  return bolas.flatMap(([x, y, r], b) => {
    const cuantas = Math.round(r * 0.62);
    return Array.from({ length: cuantas }, (_, k): Bola => {
      const a = (k / cuantas) * TAU + azar(b, k, semilla) * 0.3;
      return [
        x + Math.cos(a) * r * 0.97,
        y + Math.sin(a) * r * 0.97,
        3.6 + azar(k, b, semilla + 1) * 3,
      ];
    }).filter(([px, py]) =>
      bolas.every(([u, v, s], o) => o === b || Math.hypot(px - u, py - v) >= s - 1),
    );
  });
}

/** The balls of a round crown seen from above. The last one is the middle, and the highest. */
export function redonda(cual: number, radio: number, alto: number, cuantas = 6): readonly Bola[] {
  const bolas = Array.from({ length: cuantas }, (_, k): Bola => {
    const a = (k / cuantas) * TAU + cual * 1.7,
      e = 0.86 + azar(k, cual, 31) * 0.28;
    return [
      Math.cos(a) * radio * 0.62 * e,
      -alto + Math.sin(a) * radio * 0.5 * e,
      radio * (0.46 + azar(k, cual, 32) * 0.12),
    ];
  });
  return [...bolas, [-radio * 0.06, -alto - radio * 0.24, radio * 0.62]];
}

export function tronco(
  ctx: Lienzo,
  ancho: number,
  alto: number,
  color = '#8a5a3c',
  inclina = 0,
): void {
  const w = ancho;
  ctx.beginPath();
  ctx.moveTo(-w * 1.3, 3);
  ctx.quadraticCurveTo(-w * 0.5, -alto * 0.3, -w * 0.6 + inclina, -alto);
  ctx.lineTo(w * 0.6 + inclina, -alto);
  ctx.quadraticCurveTo(w * 0.6, -alto * 0.3, w * 1.4, 3);
  ctx.quadraticCurveTo(0, 8, -w * 1.3, 3);
  ctx.closePath();
  figura(ctx, color);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(84,40,60,.35)';
  ctx.fillRect(w * 0.05, -alto, w * 2, alto + 8);
  ctx.restore();
}
