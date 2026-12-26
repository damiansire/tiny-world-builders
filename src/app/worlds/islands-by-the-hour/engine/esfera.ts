/* The face of the clock: the sky of the hour, with the sun or the moon on its way. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../drawings/pincel';
import { FACE, onArc } from '../../../kit/world';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { MARCAS, lugarDe } from './arco';
import { css, por, type Color } from './color';
import type { Mundo } from './mundo';

const CREMA = '#fff6e6',
  HALO = 'rgba(255, 243, 196, .28)',
  // The hills are darker than the night that is near.
  LOMAS: Color = [204, 204, 204];
const ESTRELLAS = [
  [52, 50],
  [84, 28],
  [118, 16],
  [150, 34],
  [186, 40],
  [205, 64],
  [100, 48],
  [134, 56],
  [40, 72],
] as const;

export function pintarEsfera(g: Lienzo, mundo: Mundo): void {
  const h = mundo.hora(),
    l = mundo.luz(),
    cielo = g.createLinearGradient(0, 6, 0, 88);
  [0, 0.4, 0.75, 1].forEach((u, k) => cielo.addColorStop(u, css(l.cielo[k])));
  g.fillStyle = cielo;
  g.fillRect(0, 0, FACE.w, FACE.h);
  g.globalAlpha = l.estrellas;
  ESTRELLAS.forEach(([x, y], k) => bola(g, x, y, k % 3 ? 1 : 1.6, CREMA));
  camino(g, h);

  // After midnight the moon goes down on one side and the sun comes up on the other.
  const v = (h - 24) / 6,
    tarde = h > 24,
    sube = tarde ? limitar(v * 2 - 1, 0, 1) : 1,
    noche = limitar((h - 20.5) / 0.8, 0, 1),
    [x, y] = onArc(lugarDe(Math.min(24, h))),
    [x0, y0] = onArc(0);
  if (tarde) sol(g, x0, y0 + 34 * (1 - sube), sube, css(l.sol));
  else sol(g, x, y + noche * 26, 1 - noche, css(l.sol));
  luna(g, x, y + (tarde ? limitar(v * 2.2, 0, 1) * 40 : 0), noche);

  g.globalAlpha = 1;
  g.fillStyle = css(por(l.cerca, LOMAS));
  g.fill(new Path2D('M0 100V84Q22 74 46 81T94 82Q124 74 150 82T206 80Q226 77 244 84V100Z'));
}
/** It is small: its ink is over its color, so that it is not lost. */
function forma(g: Lienzo, p: Path2D, color: string, ancho = 2.4): void {
  g.fillStyle = color;
  g.fill(p);
  g.strokeStyle = TINTA;
  g.lineWidth = ancho;
  g.lineJoin = 'miter';
  g.stroke(p);
}
/** The way of the sun, with a dot on each hour that is worth seeing. */
function camino(g: Lienzo, h: number): void {
  g.globalAlpha = 0.6;
  g.strokeStyle = CREMA;
  g.lineWidth = 2.4;
  g.lineCap = 'round';
  g.setLineDash([1, 7]);
  g.beginPath();
  for (let k = 0; k <= 40; k++) g.lineTo(...onArc(k / 40));
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
  for (const m of MARCAS) {
    if (Math.abs(m - h) < 0.35) continue;
    const p = new Path2D();
    p.arc(...onArc(lugarDe(m)), 4.2, 0, TAU);
    forma(g, p, CREMA, 2);
  }
}
function sol(g: Lienzo, x: number, y: number, a: number, color: string): void {
  if (!a) return;
  g.save();
  g.translate(x, y);
  g.globalAlpha = a;
  bola(g, 0, 0, 21, HALO);
  const puntas = new Path2D(),
    disco = new Path2D();
  for (let k = 0; k < 16; k++) {
    const q = (k / 16) * TAU,
      r = k % 2 ? 12 : 18;
    puntas.lineTo(Math.cos(q) * r, Math.sin(q) * r);
  }
  puntas.closePath();
  forma(g, puntas, '#ffb84a');
  disco.arc(0, 0, 10.5, 0, TAU);
  forma(g, disco, color);
  g.restore();
}
function luna(g: Lienzo, x: number, y: number, a: number): void {
  if (!a) return;
  g.save();
  g.translate(x, y);
  g.globalAlpha = a;
  bola(g, 0, 0, 20, HALO);
  forma(g, new Path2D('M4 -13A13.5 13.5 0 1 0 12 7A11 11 0 0 1 4 -13Z'), '#fff0c8');
  g.restore();
}
