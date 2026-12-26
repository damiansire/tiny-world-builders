/* What is in the sky and gives light, or shows from where it comes: the planet, the sun and the moon. */
import { TAU, bola } from '../../../drawings/pincel';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { css, mezclar } from './color';
import type { LuzDelDia } from './horas';

/** A planet of radius `R`, lit from where the sun is. */
export function pintarPlaneta(
  g: Lienzo,
  l: LuzDelDia,
  [px, py]: readonly [number, number],
  R: number,
  [sx, sy]: readonly [number, number],
): void {
  // Between the moon and the sun the light goes by in front of it: then no side has more than another.
  const lejos = Math.hypot(sx - px, sy - py),
    n = Math.max(lejos, R),
    ux = (sx - px) / n,
    uy = (sy - py) / n,
    [oscuro, medio, claro] = l.planeta;
  const aro = (desde: number, hasta: number): void => {
    g.save();
    g.translate(px, py);
    g.rotate(-0.24);
    g.lineCap = 'butt';
    for (const [r, grueso, color, a] of [
      [1.62, 0.1, l.aro[0], 0.75],
      [1.62, 0.045, l.aro[1], 0.9],
      [1.43, 0.03, l.aro[0], 0.6],
    ] as const) {
      g.beginPath();
      g.ellipse(0, 0, R * r, R * r * 0.2, 0, desde, hasta);
      g.lineWidth = R * grueso;
      g.strokeStyle = css(color, a);
      g.stroke();
    }
    g.restore();
  };
  aro(Math.PI, TAU);
  g.save();
  g.beginPath();
  g.arc(px, py, R, 0, TAU);
  g.fillStyle = css(claro);
  g.fill();
  g.clip();
  const cae = (lejos: number, r: number, color: string) =>
    bola(g, px - ux * R * lejos, py - uy * R * lejos, R * r, color);
  cae(0.1, 1, css(mezclar(claro, medio, 0.45)));
  cae(0.26, 1.04, css(medio));
  cae(0.52, 1.14, css(oscuro));
  g.globalCompositeOperation = 'soft-light';
  g.translate(px, py);
  g.rotate(-0.24);
  g.fillStyle = '#ffe2d8';
  for (const [y, alto, a] of [
    [-0.72, 0.12, 0.45],
    [-0.4, 0.17, 0.3],
    [0.02, 0.12, 0.45],
    [0.36, 0.2, 0.28],
    [0.76, 0.1, 0.4],
  ]) {
    g.globalAlpha = a;
    g.beginPath();
    g.moveTo(-R, y * R);
    for (let k = 0; k <= 10; k++)
      g.lineTo(-R + k * R * 0.2, y * R + Math.sin(k * 1.4 + y * 9) * R * 0.025);
    for (let k = 10; k >= 0; k--)
      g.lineTo(-R + k * R * 0.2, (y + alto) * R + Math.sin(k * 1.1 + y * 5) * R * 0.03);
    g.fill();
  }
  g.restore();
  const mira = Math.atan2(uy, ux);
  g.lineCap = 'round';
  for (const [ancho, a, abre] of [
    [0.05, 0.22, 1.25],
    [0.016, 0.95, 1.05],
  ]) {
    g.strokeStyle = css(l.filo, (l.filoA * a * lejos) / n);
    g.lineWidth = R * ancho;
    g.beginPath();
    g.arc(px, py, R, mira - abre, mira + abre);
    g.stroke();
  }
  aro(0, Math.PI);
}

/** The sun and the moon are painted in a square of this side, with their middle in the middle. */
export const LADO = 640;
function halo(g: Lienzo, r: number, paradas: readonly (readonly [number, string])[]): void {
  const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [u, color] of paradas) d.addColorStop(u, color);
  g.fillStyle = d;
  g.fillRect(-LADO / 2, -LADO / 2, LADO, LADO);
}
export function pintarSol(g: Lienzo, l: LuzDelDia): void {
  halo(g, 320, [
    [0, css(l.halo, 0.9)],
    [0.22, css(l.halo, 0.5)],
    [0.55, css(l.halo, 0.14)],
    [1, css(l.halo, 0)],
  ]);
  bola(g, 0, 0, 96, css(l.halo, 0.28));
  bola(g, 0, 0, 74, css(mezclar(l.halo, l.sol, 0.4), 0.55));
  bola(g, 0, 0, 54, css(l.sol));
  bola(g, 0, 0, 42, '#fffef2');
}
export function pintarLuna(g: Lienzo, l: LuzDelDia): void {
  halo(g, 260, [
    [0, css(l.sol, 0.42)],
    [0.3, css(l.halo, 0.3)],
    [1, css(l.halo, 0)],
  ]);
  bola(g, 0, 0, 78, css(l.sol, 0.14));
  bola(g, 0, 0, 52, '#fff4d6');
  g.save();
  g.beginPath();
  g.arc(0, 0, 52, 0, TAU);
  g.clip();
  g.fillStyle = '#e6d6c8';
  g.beginPath();
  g.arc(0, 0, 60, 0, TAU);
  g.arc(-13, -11, 55, 0, TAU, true);
  g.fill();
  for (const [x, y, r] of [
    [-20, -12, 9],
    [12, -24, 6],
    [6, 14, 12],
    [-16, 22, 6],
    [28, 0, 5],
  ]) {
    bola(g, x, y, r, '#e2d0c0');
    bola(g, x + 1.6, y + 1.8, r * 0.78, '#f4e6cc');
  }
  g.restore();
}
