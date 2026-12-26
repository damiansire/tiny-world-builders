/* Space, behind the planet. It is painted once, on its own canvas, and only slides a little with the view. */
import { azar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Lienzo } from './tipos';
import { luz, ovalo, pintar, sombra, trazo } from './dibujo/trazos';
import { destello } from './dibujo/techos';

/** It is this much bigger than the stage, to have where to slide. */
const SOBRA = 1.12,
  DESLIZA = 0.05;
const BANDAS = ['#171744', '#1d1b50', '#25205d', '#2f266a', '#3a2d77', '#463583'];
/** Where they are, from 0 to 1, how big, and their color. */
const NEBULOSAS = [
  [0.16, 0.3, 230, '#33296f'],
  [0.27, 0.22, 150, '#3b2f7a'],
  [0.83, 0.68, 260, '#54408f'],
  [0.92, 0.58, 170, '#604a9b'],
] as const;
const ESTRELLAS = ['#ffffff', '#ffe9c4', '#d6ccff', '#bfe4ff'];

export function crearCielo({ cam, alcance }: Camara, lienzo: HTMLCanvasElement) {
  lienzo.style.pointerEvents = 'none';
  /** How much of what the view moves, it moves. */
  let desliza = DESLIZA,
    puesto = '';
  return {
    pintar(): void {
      const w = Math.ceil(cam.W * SOBRA),
        h = Math.ceil(cam.H * SOBRA),
        d = Math.min(cam.dpr, 1.5),
        c = lienzo.getContext('2d')!;
      lienzo.width = w * d;
      lienzo.height = h * d;
      Object.assign(lienzo.style, {
        inset: 'auto',
        width: `${w}px`,
        height: `${h}px`,
        left: `${(cam.W - w) / 2}px`,
        top: `${(cam.H - h) / 2}px`,
      });
      // On a small stage the view goes much farther than what is left over: there it slides less. One pixel always
      // stays outside, because the edge of a canvas that moves is half transparent.
      const [ax, ay] = alcance();
      desliza = Math.min(
        DESLIZA,
        ((w - cam.W) / 2 - 1) / Math.max(1, ax),
        ((h - cam.H) / 2 - 1) / Math.max(1, ay),
      );
      c.scale(d, d);
      dibujarCielo(c, w, h, Math.max(0.62, Math.min(w, h * 1.7) / 1900));
    },
    /** In every frame, whoever moved the view. */
    mover(): void {
      const x = (-cam.x * cam.z * desliza).toFixed(1),
        y = (-cam.y * cam.z * desliza).toFixed(1),
        donde = `translate(${x}px, ${y}px)`;
      if (donde === puesto) return;
      lienzo.style.transform = puesto = donde;
    },
  };
}

/** `e` is how big things are for the size of this sky. */
function dibujarCielo(c: Lienzo, w: number, h: number, e: number): void {
  c.fillStyle = BANDAS[0];
  c.fillRect(0, 0, w, h);
  BANDAS.slice(1).forEach((color, k) => {
    const y = (h * (k + 1)) / BANDAS.length;
    c.beginPath();
    c.moveTo(0, h);
    c.lineTo(0, y + 40);
    c.bezierCurveTo(w * 0.3, y - 60 * e, w * 0.6, y + 90 * e, w, y - 30 * e);
    c.lineTo(w, h);
    pintar(c, color);
  });
  c.globalAlpha = 0.5;
  for (const [x, y, r, color] of NEBULOSAS) nebulosa(c, x * w, y * h, r * e, color);
  const cuantas = Math.round((w * h) / 5200);
  for (let k = 0; k < cuantas; k++) {
    const q = azar(k * 5.7);
    c.globalAlpha = 0.35 + 0.6 * azar(k * 3.3);
    bola(c, azar(k * 1.3) * w, azar(k * 2.9) * h, q > 0.94 ? 2.5 : q > 0.7 ? 1.6 : 0.95, ESTRELLAS[k % 4]); // prettier-ignore
  }
  c.globalAlpha = 1;
  c.fillStyle = '#fff3d6';
  for (let k = 0; k < 12; k++) {
    const r = 5 + azar(k) * 6;
    destello(c, azar(k * 7.1 + 2) * w, azar(k * 4.1 + 5) * h, r, r);
  }
  aro(c, w * 0.9, h * 0.2, 74 * e, Math.PI);
  planeta(c, w * 0.9, h * 0.2, 74 * e, '#e58aa9');
  aro(c, w * 0.9, h * 0.2, 74 * e, 0);
  planeta(c, w * 0.085, h * 0.74, 44 * e, '#74c2b4');
  planeta(c, w * 0.2, h * 0.13, 17 * e, '#d9c5ef');
}
function nebulosa(c: Lienzo, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU,
      px = x + Math.cos(a) * r * 0.9;
    c.moveTo(px + r * 0.55, y + Math.sin(a) * r * 0.32);
    c.ellipse(px, y + Math.sin(a) * r * 0.32, r * 0.55, r * 0.3, 0, 0, TAU);
  }
  c.moveTo(x + r, y);
  c.ellipse(x, y, r, r * 0.4, 0, 0, TAU);
  pintar(c, color);
}
/** Half of a ring, from the angle `de`: the far half goes behind the planet. */
function aro(c: Lienzo, x: number, y: number, r: number, de: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(-0.32);
  for (const [rx, ry, ancho, color] of [
    [1.75, 0.42, r * 0.24 + 5, undefined],
    [1.75, 0.42, r * 0.24, '#f2c98a'],
    [1.68, 0.39, r * 0.05, '#fff0cf'],
  ] as const) {
    c.beginPath();
    c.ellipse(0, 0, r * rx, r * ry, 0, de, de + Math.PI);
    trazo(c, ancho, color);
  }
  c.restore();
}
function planeta(c: Lienzo, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  trazo(c, 5);
  pintar(c, color);
  c.save();
  c.clip();
  bola(c, x - r * 0.24, y - r * 0.2, r * 0.9, luz(color, 0.3));
  bola(c, x - r * 0.46, y - r * 0.42, r * 0.44, luz(color, 0.5));
  for (const [a, b, q] of [
    [0.3, 0.1, 0.17],
    [-0.2, 0.42, 0.13],
    [0.05, -0.36, 0.1],
    [0.52, -0.28, 0.09],
    [-0.5, 0.02, 0.08],
  ])
    // prettier-ignore
    ovalo(c, x + a * r, y + b * r, q * r, q * r * 0.8, sombra(color, 0.16));
  c.restore();
}
