/* The sky: stars, dust, two other planets, and the sun on the side that the light comes from. Painted once. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, type Lienzo } from '../../../drawings/pincel';
import { ancha } from './camara';

/** [x, y, half of its width, half of its height, turn, how much it shows]. */
const POLVO = [
  [0.12, 0.3, 0.42, 0.05, -0.3, 0.1],
  [0.2, 0.36, 0.3, 0.03, -0.3, 0.12],
  [0.86, 0.2, 0.36, 0.045, -0.22, 0.1],
  [0.8, 0.26, 0.24, 0.026, -0.22, 0.12],
] as const;
const ESTRELLAS = ['#ffffff', '#ffe9c4', '#cfd8ff'];

export function pintarCielo(
  c: Lienzo,
  { W, H, dpr }: { readonly W: number; readonly H: number; readonly dpr: number },
): void {
  const g = c.createLinearGradient(0, 0, 0, H),
    // The size of what is far away: a wide screen does not make it bigger.
    u = Math.max(H, W * 0.42);
  g.addColorStop(0, '#12143f');
  g.addColorStop(0.6, '#2a2460');
  g.addColorStop(1, '#4a3a80');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (const [x, y, w, h, giro, o] of POLVO) {
    c.fillStyle = `rgba(150, 128, 214, ${o})`;
    c.beginPath();
    c.ellipse(W * x, H * y, u * w, u * h, giro, 0, TAU);
    c.fill();
  }
  const n = Math.round((W * H) / (5200 * dpr * dpr));
  for (let k = 0; k < n; k++) {
    const x = azar(k * 2.1) * W,
      y = azar(k * 3.7 + 9) ** 1.15 * H,
      r = (0.5 + azar(k + 0.5) ** 5 * 2.1) * dpr;
    c.globalAlpha = 0.35 + azar(k + 0.8) * 0.6;
    if (r > 1.7 * dpr) destello(c, x, y, r * 2.6, ESTRELLAS[k % 3]);
    else bola(c, x, y, r, ESTRELLAS[k % 3]);
  }
  c.globalAlpha = 1;

  if (ancha({ W, H })) {
    sol(c, W * 0.085, H * 0.14, u * 0.062);
    planeta(c, W * 0.93, H * 0.34, u * 0.06, ['#e58fae', '#f7b9c9'], true);
    planeta(c, W * 0.845, H * 0.09, u * 0.014, ['#e0a35c', '#f6cb8a'], false);
  } else {
    sol(c, W * 0.13, H * 0.075, H * 0.034);
    planeta(c, W * 0.84, H * 0.075, H * 0.028, ['#e58fae', '#f7b9c9'], true);
  }
}
/** A star with four points. */
function destello(c: Lienzo, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  c.moveTo(x, y - r);
  for (const [px, py] of [
    [r, 0],
    [0, r],
    [-r, 0],
    [0, -r],
  ])
    c.quadraticCurveTo(x, y, x + px, y + py);
  c.fillStyle = color;
  c.fill();
}
function sol(c: Lienzo, x: number, y: number, r: number): void {
  for (const [q, color] of [
    [2.3, 'rgba(255, 214, 140, 0.1)'],
    [1.6, 'rgba(255, 214, 140, 0.16)'],
    [1, '#ffe2a0'],
    [0.72, '#fff3cf'],
  ] as const)
    bola(c, x, y, r * q, color);
}
function planeta(
  c: Lienzo,
  x: number,
  y: number,
  r: number,
  [base, claro]: readonly [string, string],
  conAnillo: boolean,
): void {
  /** Half of its ring: the one behind goes first. */
  const anillo = (desde: number, hasta: number): void => {
    if (!conAnillo) return;
    c.beginPath();
    c.ellipse(x, y, r * 1.85, r * 0.45, -0.35, desde, hasta);
    for (const [ancho, color] of [
      [0.24, TINTA],
      [0.15, '#ffd9a0'],
    ] as const) {
      c.lineWidth = r * ancho;
      c.strokeStyle = color;
      c.stroke();
    }
  };
  anillo(Math.PI, TAU);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.lineWidth = r * 0.09;
  c.strokeStyle = TINTA;
  c.stroke();
  c.fillStyle = base;
  c.fill();
  c.clip();
  bola(c, x - r * 0.3, y - r * 0.32, r * 0.86, claro);
  c.fillStyle = base;
  for (const [a, b, q] of [
    [-0.35, -0.2, 0.17],
    [0.1, 0.25, 0.12],
    [-0.1, -0.6, 0.1],
  ]) {
    c.beginPath();
    c.ellipse(x + a * r, y + b * r, q * r * 1.4, q * r, 0, 0, TAU);
    c.fill();
  }
  c.restore();
  anillo(0, Math.PI);
}
