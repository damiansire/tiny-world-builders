/* The meadow: patches of other greens, and the small things that grow where nothing else is. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { NIEVE } from './escalones';
import { P, R2, U, type Punto } from './iso';
import { CELDAS, celda, puntoDelBorde, xDe, yDe } from './mapa';
import type { Lienzo } from './tipos';
import { mechon, piedra } from './dibujo/plantas';
import { bola, ovalo } from './dibujo/trazos';

type SeVe = (x: number, y: number, margen: number) => boolean;
const PETALOS = ['#fff6e4', '#ffd35c', '#ff9fcb', '#d9b8f6'] as const;

const MANCHAS = Array.from({ length: 74 }, (_, k) => {
  const [x, y] = puntoDelBorde(azar(k * 2.7) * TAU, Math.sqrt(azar(k * 9.1)) * 0.98);
  return {
    k,
    en: P(x * U, y * U),
    r: 34 + azar(k * 4.3) * 74,
    color: ['#bde4a0', '#97ca89', '#c9eaa8', '#9ecf92'][k % 4],
  };
});
export function pintarManchas(c: Lienzo, seVe: SeVe): void {
  for (const { k, en, r, color } of MANCHAS) {
    if (!seVe(...en, r * 2)) continue;
    c.beginPath();
    for (let j = 0; j < 4; j++) {
      const a = azar(k + j * 3) * TAU,
        d = r * 0.55,
        x = en[0] + Math.cos(a) * d * R2,
        y = en[1] + (Math.sin(a) * d) / R2,
        q = r * (0.5 + 0.35 * azar(k * 3 + j));
      c.moveTo(x + q * R2, y);
      c.ellipse(x, y, q * R2, q / R2, 0, 0, TAU);
    }
    c.fillStyle = color;
    c.fill();
  }
}

/** Between the last square and the edge there is a strip where nobody builds. */
const ORILLA = Array.from({ length: 330 }, (_, k) => {
  const [x, y] = puntoDelBorde(azar(k * 1.37 + 0.2) * TAU, 0.86 + 0.13 * azar(k * 3.9));
  return { k, en: P(x * U, y * U), fuera: !CELDAS.has(celda(Math.floor(x), Math.floor(y))) };
}).filter((o) => o.fuera);
export function pintarOrilla(c: Lienzo, seVe: SeVe): void {
  for (const { k, en } of ORILLA) {
    const [x, y] = en;
    if (!seVe(x, y, 20)) continue;
    if (k % 9 === 0) {
      c.save();
      c.translate(x, y);
      c.scale(0.5, 0.5);
      piedra(c, k);
      c.restore();
    } else if (k % 5 === 1) {
      for (const [a, b] of [
        [0, 0],
        [7, 2.4],
        [-5, 4],
      ])
        // prettier-ignore
        ovalo(c, x + a, y + b, 2.4, 1.9, ['#fff6e4', '#ff9fcb', '#ffd35c'][k % 3]);
    } else mechon(c, x, y, 7 + 5 * azar(k), k, '#7cb877');
  }
}

/** Grass, small flowers and stones in a square with nothing on it. Snow, up there. */
export function pintarDetalle(c: Lienzo, s: number, z: number, nivel: number): void {
  const x = xDe(s),
    y = yDe(s),
    q = azar(x * 7.3 + y * 3.9),
    cuantos = q < 0.25 ? 1 : q < 0.7 ? 2 : 4;
  for (let k = 0; k < cuantos; k++) {
    const u = azar(x * 1.9 + y * 8.3 + k * 3.7),
      v = azar(x * 6.1 + y * 2.3 + k * 8.9),
      en = P((x + 0.1 + 0.8 * u) * U, (y + 0.1 + 0.8 * v) * U, z),
      que = azar(u * 77 + v * 31);
    if (nivel >= NIEVE) ovalo(c, ...en, 9, 3, '#e3def6');
    else if (que < 0.62) mechon(c, ...en, 5.6 + 5 * u, k + x, que < 0.3 ? '#7cb877' : '#8fca82');
    else if (que < 0.88) florecitas(c, en, colorDeZona(x, y));
    else {
      ovalo(c, en[0], en[1] + 1, 4.4, 2.6, '#8f9f8c');
      ovalo(c, en[0] - 0.4, en[1], 4, 2.2, '#d6d3dc');
    }
  }
}
/** The flowers that are close have the same color. */
const colorDeZona = (x: number, y: number): string =>
  PETALOS[Math.floor(azar(Math.floor(x / 3) * 3.3 + Math.floor(y / 3) * 7.1) * PETALOS.length)];
function florecitas(c: Lienzo, [x, y]: Punto, color: string): void {
  for (const [a, b] of [
    [0, 0],
    [7, 2.4],
    [-5, 4],
    [3, -4],
  ]) {
    // prettier-ignore
    ovalo(c, x + a, y + b, 2.3, 1.8, color);
    bola(c, x + a, y + b, 0.8, color === '#ffd35c' ? '#e58a2f' : '#ffc64f');
  }
}
