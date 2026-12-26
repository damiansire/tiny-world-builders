/* Trees: a crown in three greens with the sun on the left, all standing on (0, 0). */
import { azar } from '../../../../drawings/azar';
import type { Punto } from '../iso';
import { copa, type Lobulo, type Verdes } from './copa';
import {
  TAU,
  TINTA,
  bola,
  linea,
  luz,
  mezcla,
  palo,
  pintar,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';

export const VERDES: readonly Verdes[] = [
  ['#3c8a5e', '#62b06f', '#9ad583', '#d3eea0'],
  ['#2f7f68', '#4fa585', '#83cf9f', '#c4efb8'],
  ['#5d9a4a', '#88c25c', '#bfe07a', '#eef6a8'],
];
const ROSA: Verdes = ['#c65a92', '#ec8fbd', '#ffbfdc', '#ffe6f0'],
  LILA: Verdes = ['#a86cc4', '#cb98e2', '#e6c4f4', '#f8e8ff'];

/** It leans a little, each one to its own side. */
function tronco(c: Lienzo, alto: number, w: number, s: number, color = '#9a6844'): void {
  const t = (azar(s) - 0.5) * 6;
  const forma = (): void => {
    c.beginPath();
    c.moveTo(-w * 1.5, 1);
    c.quadraticCurveTo(-w * 0.7, -4, -w * 0.62 + t * 0.4, -alto * 0.55);
    c.lineTo(-w * 0.6 + t, -alto);
    c.lineTo(w * 0.6 + t, -alto);
    c.lineTo(w * 0.66 + t * 0.4, -alto * 0.55);
    c.quadraticCurveTo(w * 0.8, -4, w * 1.6, 2);
    c.quadraticCurveTo(w * 0.5, 0.4, 0, 4);
    c.quadraticCurveTo(-w * 0.5, 0.6, -w * 1.5, 1);
    c.closePath();
  };
  forma();
  trazo(c, 4.2);
  pintar(c, color);
  recortar(c, forma, () => {
    c.fillStyle = sombra(color, 0.3);
    c.fillRect(w * 0.06 + t * 0.5, -alto - 4, w * 2, alto + 10);
    c.fillStyle = luz(color, 0.3);
    c.fillRect(-w * 0.7 + t * 0.4, -alto, w * 0.32, alto);
  });
  const grieta: readonly Punto[] = [
    [t * 0.3, -alto * 0.3],
    [t * 0.3 + 1, -alto * 0.5],
  ];
  linea(c, grieta, 1.1, sombra(color, 0.5));
}
/** The lobes of a round crown, `R` wide on each side, with its middle at the height `y`. */
function redonda(s: number, y: number, R: number): readonly Lobulo[] {
  const arriba = Array.from({ length: 5 }, (_, k): Lobulo => {
    const a = Math.PI + ((k + 0.5) / 5) * Math.PI + (azar(s + k) - 0.5) * 0.3;
    return [Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.56, R * (0.46 + 0.1 * azar(s + k * 3))];
  });
  return [
    [R * 0.5, y + R * 0.2, R * 0.54],
    [-R * 0.55, y + R * 0.16, R * 0.56],
    ...arriba,
    [-R * 0.02, y + R * 0.12, R * 0.62],
  ];
}

export function arbol(c: Lienzo, s: number): void {
  tronco(c, 44, 7, s);
  palo(c, [[2, -30], [13, -44]], 5, 2.4, '#8a5a3c'); // prettier-ignore
  copa(c, redonda(s, -68, 33 + azar(s * 3) * 6), VERDES[azar(s) > 0.55 ? 2 : 0], s);
}
export function manzano(c: Lienzo, s: number): void {
  const R = 32;
  tronco(c, 40, 7, s);
  copa(c, redonda(s, -64, R), VERDES[1], s);
  for (let k = 0; k < 8; k++) {
    const a = azar(s + k * 7) * TAU,
      q = R * (0.35 + 0.5 * azar(s + k * 3)),
      x = Math.cos(a) * q,
      y = -64 + Math.sin(a) * q * 0.9;
    bola(c, x, y, 4.3, '#ef4b5c', 1.1);
    bola(c, x - 1.3, y - 1.4, 1.3, '#ffd0c4');
    linea(c, [[x, y - 4], [x + 1.6, y - 6.6]], 1.2, '#5c3b2c'); // prettier-ignore
  }
}
function florido(c: Lienzo, s: number, petalos: Verdes): void {
  const R = 35 + azar(s) * 5;
  tronco(c, 42, 6.5, s, '#8a5f58');
  palo(c, [[0, -28], [-15, -46]], 5, 2.4, '#7a524d'); // prettier-ignore
  copa(c, redonda(s, -68, R), petalos, s, { bultos: 9 });
  for (let k = 0; k < 26; k++) {
    const a = azar(s + k * 7) * TAU,
      q = R * Math.sqrt(azar(s + k * 3)) * 0.95;
    bola(c, Math.cos(a) * q, -68 + Math.sin(a) * q * 0.86, 1.9, k % 3 ? petalos[3] : '#fff6d8');
  }
  // Petals that fell.
  for (const [x, y] of [[-19, 1], [16, 5], [24, -1], [-8, 7], [5, 9]]) bola(c, x, y, 1.7, petalos[2]); // prettier-ignore
}
export const cerezo = (c: Lienzo, s: number): void => florido(c, s, ROSA);
export const lila = (c: Lienzo, s: number): void => florido(c, s, LILA);

/** Its skirts, from the ground up: how wide, where, how tall, and its color. */
const FALDAS = [
  [27, -12, 34, '#2c7162'],
  [22.5, -34, 32, '#33806b'],
  [17.5, -55, 30, '#3d9175'],
  [12, -74, 26, '#48a180'],
] as const;
export function pino(c: Lienzo, s: number): void {
  const e = 0.86 + azar(s) * 0.34;
  c.save();
  c.scale(e, e);
  tronco(c, 20, 5, s, '#8a5f45');
  FALDAS.forEach(([w, y, h, color], k) => {
    const forma = (): void => {
      const n = 5;
      c.beginPath();
      c.moveTo(0, y - h);
      c.quadraticCurveTo(-w * 0.42, y - h * 0.46, -w, y - 1);
      for (let j = 0; j < n; j++) {
        const x1 = -w + (2 * w * (j + 1)) / n,
          onda = y + 6 * Math.sin((Math.PI * (j + 1)) / n);
        c.quadraticCurveTo(x1 - w / n, onda + 7, x1, j === n - 1 ? y - 1 : onda);
      }
      c.quadraticCurveTo(w * 0.42, y - h * 0.46, 0, y - h);
      c.closePath();
    };
    forma();
    trazo(c, 4.4);
    pintar(c, color);
    recortar(c, forma, () => {
      c.beginPath();
      c.moveTo(2, y - h);
      c.quadraticCurveTo(w * 0.1, y - h * 0.4, w * 0.3, y + 16);
      c.lineTo(w * 1.2, y + 16);
      c.lineTo(w, y - h);
      pintar(c, sombra(color, 0.26));
      c.beginPath();
      c.moveTo(-1, y - h);
      c.quadraticCurveTo(-w * 0.4, y - h * 0.46, -w, y);
      c.lineTo(-w * 0.56, y + 6);
      c.quadraticCurveTo(-w * 0.2, y - h * 0.5, -1, y - h);
      pintar(c, luz(color, 0.24));
      for (let j = 0; j < 4; j++) {
        const x = (azar(s + j + k * 5) - 0.6) * w,
          yy = y - h * (0.14 + 0.36 * azar(s + j * 3 + k));
        linea(c, [[x, yy], [x - 2, yy + 5]], 1.2, luz(color, 0.42)); // prettier-ignore
      }
    });
  });
  c.restore();
}

export function sauce(c: Lienzo, s: number): void {
  const p = VERDES[2];
  tronco(c, 56, 7, s, '#8d6a50');
  cortina(c, s, { n: 10, y: -82, ancho: 37, cae: 50, hoja: 5.4 }, [p[0], p[1]]);
  cortina(c, s, { n: 9, y: -88, ancho: 30, cae: 40, hoja: 5.2 }, [p[1], p[2]]);
  copa(c, [[-25, -84, 16], [25, -83, 16], [-13, -95, 17], [13, -95, 16], [0, -86, 19]], p, s, { bultos: 8 }); // prettier-ignore
}
/** A curtain of leaves, with one outline for the whole row. */
function cortina(
  c: Lienzo,
  s: number,
  fila: { readonly n: number; y: number; ancho: number; cae: number; hoja: number },
  [color, brillo]: readonly [string, string],
): void {
  const { n, hoja: w } = fila,
    oscuro = VERDES[2][0];
  const tiras = Array.from({ length: n }, (_, k) => {
    const u = (k / (n - 1)) * 2 - 1;
    return {
      u,
      x: u * fila.ancho,
      y: fila.y + 15 * u * u,
      h: fila.cae * (0.74 + 0.46 * azar(s + k * 3 + n)) + 9 * Math.abs(u),
    };
  });
  const gota = (x: number, y: number, h: number, q: number): void => {
    c.moveTo(x - q, y);
    c.quadraticCurveTo(x - q * 1.05, y + h * 0.7, x + (x > 0 ? 1.4 : -1.4), y + h);
    c.quadraticCurveTo(x + q * 1.05, y + h * 0.7, x + q, y);
    c.closePath();
  };
  c.beginPath();
  for (const { x, y, h } of tiras) gota(x, y, h, w);
  trazo(c, 3.8);
  for (const { u, x, y, h } of tiras) {
    c.beginPath();
    gota(x, y, h, w);
    pintar(c, mezcla(color, oscuro, u > 0.2 ? 0.5 * u + 0.1 : 0));
    trazo(c, 0.9, mezcla(oscuro, TINTA, 0.12));
    c.beginPath();
    gota(x - w * 0.35, y, h * 0.8, w * 0.36);
    pintar(c, mezcla(brillo, color, u > 0.2 ? 0.7 : 0.1));
  }
}
