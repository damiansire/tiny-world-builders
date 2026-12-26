/* Rocks that went loose and float between the islands. */
import { TAU, TINTA } from '../../../drawings/pincel';
import { poner, type Estampas } from './estampas';
import { ROCA, curva, flecos, roca } from './pintar';
import { K, hash, islaEn } from './suelo';
import type { Isla, Lienzo, Linea } from './tipos';

/** Where each one floats, and how big it is. */
export type Sueltas = readonly (readonly [x: number, sy: number, r: number])[];
export const SUELTAS: Sueltas = [
  [-560, 330, 26],
  [-640, 360, 14],
  [180, 520, 22],
  [420, 470, 34],
  [340, 540, 13],
  [-260, 500, 17],
  [760, 420, 20],
  [1290, 330, 24],
  [-1210, 60, 30],
  [-1160, 110, 14],
  [620, -60, 18],
  [-560, -330, 20],
  [1240, -210, 26],
  [30, -330, 16],
  [-1000, 420, 18],
  [980, 470, 15],
];

export function dibujarRocas(
  ctx: Lienzo,
  estampas: Estampas,
  islas: readonly Isla[],
  t: number,
  seVe: (x0: number, y0: number, x1: number, y1: number) => boolean,
  sueltas = SUELTAS,
): void {
  sueltas.forEach(([x, y, r], k) => {
    if (!seVe(x - 60, y - 60, x + 60, y + 90) || islaEn(islas, x, (y + r) / K) >= 0) return;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * (0.5 + hash(k, 1, 216) * 0.4) + k * 2) * 7);
    ctx.rotate(Math.sin(t * 0.3 + k) * 0.06);
    poner(
      ctx,
      estampas.de('suelta' + k, [-r * 1.5, -r * 1.3, r * 1.5, r * 2.1], (g) => una(g, k, r), x),
    );
    ctx.restore();
  });
}
function una(g: Lienzo, k: number, r: number): void {
  const l: Linea = Array.from({ length: 14 }, (_, q) => [
    Math.cos((q / 14) * TAU) * r * (0.9 + 0.3 * hash(q, k, 215)),
    Math.sin((q / 14) * TAU) * r * 0.42,
  ]);
  roca(g, l, {
    fondo: r * 1.7,
    centro: [0, 0],
    semilla: k,
    anillos: [
      [0, 0],
      [0.45, 0.2],
      [1, 0.75],
    ],
    tinta: 5,
  });
  const borde = curva(l),
    verde = r > 15;
  g.lineWidth = 5;
  g.strokeStyle = TINTA;
  g.stroke(borde);
  g.fillStyle = verde ? '#a3cf90' : ROCA[1];
  g.fill(borde);
  if (!verde) {
    g.fillStyle = ROCA[0];
    g.beginPath();
    g.moveTo(...l[7]);
    g.lineTo(...l[9]);
    g.lineTo(...l[11]);
    g.lineTo(0, 0);
    g.fill();
    return;
  }
  g.save();
  g.clip(borde);
  g.strokeStyle = '#c9e8ad';
  g.lineWidth = 6;
  g.stroke(borde);
  g.restore();
  flecos(g, l, k, 0.5);
}
