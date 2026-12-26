/* What grows low: bushes, flowers, reeds, crops and lilies. And the table of everything that can grow. */
import { azar } from '../../../../drawings/azar';
import { poligono } from '../../../../drawings/pincel';
import type { Punto } from '../iso';
import { VERDES, arbol, cerezo, lila, manzano, pino, sauce } from './arboles';
import { copa } from './copa';
import { cultivo } from './cultivos';
import {
  FLORES,
  TAU,
  bola,
  cara,
  ovalo,
  palo,
  pintar,
  recortar,
  trazo,
  type Lienzo,
} from './trazos';

function arbusto(c: Lienzo, s: number): void {
  const f = azar(s * 5);
  copa(c, [[-13, -9, 11], [13, -8, 10.5], [0, -14, 14]], VERDES[Math.floor(azar(s) * 3)], s, { bultos: 6 }); // prettier-ignore
  if (f <= 0.25) return;
  for (let k = 0; k < 10; k++) {
    const a = azar(s + k * 9) * TAU,
      q = azar(s + k * 2),
      x = Math.cos(a) * q * 19,
      y = -11 + Math.sin(a) * q * 10;
    bola(c, x, y, 2.7, FLORES[Math.floor(f * 17 + (k % 2)) % 5], 0.8);
    bola(c, x, y, 1, '#fff6d8');
  }
}
/** Three blades of grass. */
export function mechon(
  c: Lienzo,
  x: number,
  y: number,
  h: number,
  s: number,
  color = '#4d9c62',
): void {
  c.fillStyle = color;
  for (const [dx, d] of [
    [-2.6, -2.4],
    [0, 0.4],
    [2.6, 2.8],
  ]) {
    // prettier-ignore
    const a = h * (dx ? 0.8 : 1.1) * (0.8 + 0.4 * azar(s + dx));
    c.beginPath();
    c.moveTo(x + dx - 1.2, y);
    c.quadraticCurveTo(x + dx, y - a * 0.6, x + dx + d, y - a);
    c.quadraticCurveTo(x + dx + 1.3, y - a * 0.5, x + dx + 1.2, y);
    c.fill();
  }
}
/** A flower with its stem, `h` tall. */
function tallo(c: Lienzo, x: number, y: number, h: number, color: string, s: number): void {
  const t = (azar(s) - 0.5) * 5,
    r = 3.4;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + t, y - h / 2, x + t, y - h);
  trazo(c, 1.9, '#3f8a5c');
  ovalo(c, x + t * 0.6 + 3, y - h * 0.4, 3.4, 1.6, '#5bab6b', -0.6);
  c.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU - 0.3,
      px = x + t + Math.cos(a) * r,
      py = y - h + Math.sin(a) * r * 0.82;
    c.moveTo(px + r * 0.8, py);
    c.arc(px, py, r * 0.8, 0, TAU);
  }
  trazo(c, 2);
  pintar(c, color);
  bola(c, x + t, y - h, r * 0.62, color === '#ffc64f' ? '#d97a2f' : '#ffd35c');
}
function flores(c: Lienzo, s: number): void {
  const color = Math.floor(azar(s) * 5);
  Array.from({ length: 7 }, (_, k): Punto => [
    (azar(s + k * 3.1) - 0.5) * 46,
    (azar(s + k * 5.7) - 0.5) * 22,
  ])
    .sort((a, b) => a[1] - b[1])
    .forEach(([x, y], k) => {
      mechon(c, x + 3, y + 1, 6, s + k);
      tallo(c, x, y, 9 + 7 * azar(s + k), FLORES[(color + (k % 3 ? 0 : 2)) % 5], s + k);
    });
}
function junco(c: Lienzo, s: number): void {
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 5 + azar(s + k) * 3,
      y = (azar(s + k * 3) - 0.5) * 9,
      h = 24 + 20 * azar(s + k * 5),
      t = (azar(s + k * 7) - 0.4) * 10;
    for (const [ancho, color] of [
      [3.6, '#2f6d56'],
      [1.9, '#69b478'],
    ] as const) {
      // prettier-ignore
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - h * 0.6, x + t, y - h);
      trazo(c, ancho, color);
    }
    if (k % 2) palo(c, [[x + t * 0.8, y - h * 0.84], [x + t, y - h]], 6.6, 4, '#a5683d'); // prettier-ignore
  }
}
export function piedra(c: Lienzo, s: number): void {
  const e = 0.8 + azar(s) * 0.4,
    borde: readonly Punto[] = [
      [-18, 1],
      [-14, -11],
      [-3, -18],
      [10, -14],
      [17, -3],
      [13, 5],
      [-9, 6],
    ];
  c.save();
  c.scale(e, e);
  poligono(c, borde);
  trazo(c, 4.2);
  cara(c, borde, '#b3aac4');
  recortar(
    c,
    () => poligono(c, borde),
    () => {
      cara(c, [[3, 8], [1, -6], [10, -16], [22, -4], [16, 10]], '#8b7fa6'); // prettier-ignore
      cara(c, [[-15, -11], [-3, -20], [10, -15], [1, -7]], '#d8d2e2'); // prettier-ignore
    },
  );
  ovalo(c, -8, -12, 6, 3, '#7fb77c', -0.6);
  mechon(c, 14, 7, 9, s);
  c.restore();
}
function girasol(c: Lienzo): void {
  for (const [x, y, h] of [
    [-9, 0, 34],
    [6, 4, 40],
  ]) {
    // prettier-ignore
    palo(c, [[x, y], [x + 1, y - h]], 4.4, 2.4, '#5bab6b'); // prettier-ignore
    for (const l of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + l * 6, y - h * 0.4, 6, 2.8, l * -0.4, 0, TAU);
      trazo(c, 2);
      pintar(c, '#62b06f');
    }
    c.beginPath();
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU,
        px = x + 1 + Math.cos(a) * 9,
        py = y - h + Math.sin(a) * 9;
      c.moveTo(px + 3.4, py);
      c.arc(px, py, 3.4, 0, TAU);
    }
    trazo(c, 2.6);
    pintar(c, '#ffc64f');
    bola(c, x + 1, y - h, 6.4, '#8a5232', 0.8);
    bola(c, x - 0.6, y - h - 1.6, 2, '#b87747');
  }
}
function nenufar(c: Lienzo, s: number): void {
  for (const [x, y, r] of [
    [-10, -4, 11],
    [11, 3, 9],
    [-2, 8, 6.4],
  ]) {
    // prettier-ignore
    c.beginPath();
    c.ellipse(x, y, r, r * 0.5, 0, 0.35, TAU - 0.15);
    c.lineTo(x, y);
    c.closePath();
    trazo(c, 2.4, '#2c6f62');
    pintar(c, '#5fb07c');
    ovalo(c, x - r * 0.24, y - r * 0.12, r * 0.5, r * 0.2, '#93d18f', -0.2);
  }
  if (azar(s) <= 0.35) return;
  for (const [a, color] of [
    [-0.9, '#ff9fcb'],
    [0.9, '#f487ba'],
    [-0.35, '#ffc3de'],
    [0.35, '#ffb3d5'],
  ] as const) {
    c.beginPath();
    c.ellipse(-9 + Math.sin(a) * 4.4, -8 - Math.cos(a) * 2.4, 2.7, 5, a, 0, TAU);
    trazo(c, 1.8);
    pintar(c, color);
  }
  bola(c, -9, -6.4, 2, '#ffd35c');
}
export function cristal(c: Lienzo): void {
  for (const [x, y, h, w] of [
    [-8, 0, 20, 5],
    [7, 3, 15, 4.6],
    [0, 4, 28, 6.4],
  ]) {
    // prettier-ignore
    const hombro = y - h * 0.72,
      izq: Punto = [x - w, hombro],
      der: Punto = [x + w, hombro],
      punta: Punto = [x, y - h],
      medio: Punto = [x + w * 0.1, y - h * 0.6],
      borde: readonly Punto[] = [[x - w, y], izq, punta, der, [x + w, y], [x, y + 3]];
    poligono(c, borde);
    trazo(c, 3.8);
    cara(c, borde, '#f637a8');
    cara(c, [[x, y + 3], [x + w, y], der, medio], '#c2056f');
    cara(c, [izq, punta, der, medio], '#ff9ad3');
  }
}

interface Porte {
  dibujar(c: Lienzo, semilla: number): void;
  /** How tall it is and how far its shade goes to each side, to cast it. */
  readonly alto: number;
  readonly ancho: number;
  /** How much it leans with the wind. */
  readonly viento?: number;
}
export const PLANTAS = {
  arbol: { dibujar: arbol, alto: 92, ancho: 26, viento: 1 },
  manzano: { dibujar: manzano, alto: 88, ancho: 25, viento: 1 },
  cerezo: { dibujar: cerezo, alto: 94, ancho: 28, viento: 1 },
  lila: { dibujar: lila, alto: 94, ancho: 28, viento: 1 },
  pino: { dibujar: pino, alto: 104, ancho: 20, viento: 1 },
  sauce: { dibujar: sauce, alto: 104, ancho: 34, viento: 1 },
  arbusto: { dibujar: arbusto, alto: 22, ancho: 19 },
  flores: { dibujar: flores, alto: 8, ancho: 12, viento: 1.8 },
  junco: { dibujar: junco, alto: 24, ancho: 13, viento: 1.8 },
  piedra: { dibujar: piedra, alto: 14, ancho: 15 },
  cultivo: { dibujar: cultivo, alto: 6, ancho: 16 },
  girasol: { dibujar: girasol, alto: 36, ancho: 12, viento: 1.8 },
  nenufar: { dibujar: nenufar, alto: 0, ancho: 0 },
  cristal: { dibujar: cristal, alto: 22, ancho: 10 },
} satisfies Record<string, Porte>;
export type NombreDePlanta = keyof typeof PLANTAS;
export const porteDe = (tipo: NombreDePlanta): Porte => PLANTAS[tipo];
/** The others are lower than a door. */
export const esArbol = (tipo: NombreDePlanta): boolean => PLANTAS[tipo].alto > 60;
