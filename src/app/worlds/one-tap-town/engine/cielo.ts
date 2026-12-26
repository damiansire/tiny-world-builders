/* The sky behind the planet: painted once for each size of the screen. And the clouds, that go around it. */
import { azar, limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../drawings/pincel';
import { A } from './mapa';
import type { Lienzo } from './tipos';

export function pintarCielo(g: Lienzo, W: number, H: number, z: number): void {
  const fondo = g.createLinearGradient(0, 0, 0, H);
  fondo.addColorStop(0, '#141440');
  fondo.addColorStop(0.55, '#2b2560');
  fondo.addColorStop(1, '#4b377c');
  g.fillStyle = fondo;
  g.fillRect(0, 0, W, H);
  // Flat rings of light behind the planet.
  for (const [r, color] of [
    [1.35, 'rgba(122,104,190,0.13)'],
    [1.19, 'rgba(150,126,214,0.15)'],
    [1.09, 'rgba(184,158,232,0.17)'],
  ] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(W / 2, H / 2 + 42 * z, A * r * z, A * 0.52 * r * z, 0, 0, TAU);
    g.fill();
  }
  estrellas(g, W, H);
  const angosta = W < 700,
    s = limitar(Math.min(W / 1663, H / 740), 0.55, 1.7);
  luna(g, W * (angosta ? 0.82 : 0.905), H * (angosta ? 0.1 : 0.2), 46 * s);
  anillado(g, W * (angosta ? 0.12 : 0.075), H * (angosta ? 0.12 : 0.24), 30 * s);
  bola(g, W * 0.96, H * 0.66, 17 * s, TINTA);
  bola(g, W * 0.96, H * 0.66, 14.5 * s, '#55b7a3');
  bola(g, W * 0.96 - 3 * s, H * 0.66 - 4 * s, 8 * s, '#8fe0cf');
}
function estrellas(g: Lienzo, W: number, H: number): void {
  const cuantas = Math.round((W * H) / 5200);
  for (let k = 0; k < cuantas; k++) {
    g.globalAlpha = 0.35 + 0.6 * azar(k * 7.7);
    bola(
      g,
      azar(k * 1.7 + 3) * W,
      azar(k * 2.9 + 8) * H,
      0.6 + azar(k * 5.1) ** 4 * 2.1,
      k % 7 ? '#fff6e6' : '#ffd9ee',
    );
  }
  g.globalAlpha = 1;
  g.fillStyle = '#fff1c9';
  for (let k = 0; k < Math.max(4, W / 260); k++) {
    const x = azar(k * 13.1 + 1) * W,
      y = azar(k * 4.3 + 5) * H * 0.8,
      r = 4 + azar(k * 3) * 5;
    g.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU,
        z = j % 2 ? r * 0.28 : r;
      g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z);
    }
    g.fill();
  }
}
const CRATERES = [[-0.3, -0.35, 0.2], [0.25, 0.1, 0.26], [-0.35, 0.4, 0.14], [0.35, -0.5, 0.12]]; // prettier-ignore
function luna(g: Lienzo, x: number, y: number, r: number): void {
  bola(g, x, y, r + 2.5, TINTA);
  bola(g, x, y, r, '#d8c7a6');
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  bola(g, x - r * 0.22, y - r * 0.2, r * 0.95, '#f6ead0');
  for (const [a, b, c] of CRATERES) {
    bola(g, x + a * r, y + b * r, c * r, '#d8c7a6');
    bola(g, x + (a + 0.03) * r, y + (b + 0.04) * r, c * r * 0.8, '#e6d6b4');
  }
  g.restore();
}
/** A planet with a ring: half of it goes behind. */
function anillado(g: Lienzo, x: number, y: number, r: number): void {
  const aro = (a: number, b: number): void => {
    g.beginPath();
    g.ellipse(x, y, r * 1.9, r * 0.5, -0.3, a, b);
    g.lineWidth = r * 0.34;
    g.strokeStyle = TINTA;
    g.stroke();
    g.lineWidth = r * 0.2;
    g.strokeStyle = '#ffd27a';
    g.stroke();
  };
  aro(Math.PI, TAU);
  bola(g, x, y, r + 2.2, TINTA);
  bola(g, x, y, r, '#c4487f');
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  bola(g, x - r * 0.25, y - r * 0.25, r * 0.92, '#ee7fb0');
  g.fillStyle = '#ffadcd';
  g.beginPath();
  g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.7, r * 0.16, -0.3, 0, TAU);
  g.fill();
  g.restore();
  aro(0, Math.PI);
}

interface Nube {
  readonly x: number;
  readonly y: number;
  readonly e: number;
  /** How fast it goes, and which way it begins. */
  readonly v: number;
  /** In front of the planet, or behind. */
  readonly delante: boolean;
}
const NUBES: readonly Nube[] = [
  { x: -1010, y: 330, e: 1.2, v: 9, delante: false },
  { x: 820, y: 410, e: 1.5, v: -7, delante: true },
  { x: -420, y: 640, e: 1.7, v: 6, delante: true },
  { x: 420, y: 560, e: 1.1, v: -10, delante: true },
  { x: 1080, y: -60, e: 0.9, v: 7, delante: false },
  { x: -1120, y: -120, e: 0.8, v: -6, delante: false },
];
const BOLAS = [[-62, 0, 20], [-34, -14, 27], [2, -22, 32], [38, -10, 25], [64, 2, 17]]; // prettier-ignore
export function dibujarNubes(ctx: Lienzo, delante: boolean, t: number): void {
  NUBES.forEach((n, k) => {
    if (n.delante !== delante) return;
    const forma = (dy: number, color: string): void => {
      ctx.beginPath();
      for (const [x, y, r] of BOLAS) {
        ctx.moveTo(x + r, y + dy);
        ctx.arc(x, y + dy, r, 0, TAU);
      }
      ctx.rect(-62, dy - 4, 126, 22);
      ctx.fillStyle = color;
      ctx.fill();
    };
    ctx.save();
    ctx.translate(n.x + Math.sin(t * 0.02 * n.v + k) * 60, n.y);
    ctx.scale(n.e, n.e);
    ctx.globalAlpha = 0.9;
    forma(5, '#a795d6');
    forma(0, '#d8ccf2');
    ctx.beginPath();
    ctx.rect(-90, -60, 180, 48);
    ctx.clip();
    forma(-3, '#f1eafc');
    ctx.restore();
  });
}
