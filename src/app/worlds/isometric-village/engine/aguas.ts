/* The water that moves: the sparks of the river, the falls at the edge, and the jets of the fountains. */
import { computed } from '@angular/core';
import { azar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import { NIVEL_DEL_AGUA, P, U, type Punto } from './iso';
import { adentro, xDe, yDe } from './mapa';
import type { Mundo } from './mundo';
import type { Recuadro } from './suelo';
import type { Borde, Lienzo } from './tipos';
import { linea, trazo } from './dibujo/trazos';

/** How far a fall is seen going down. */
const CAIDA = 250;
interface Cascada {
  readonly semilla: number;
  /** Where the water leaves the grass, from left to right. */
  readonly borde: readonly Punto[];
}
/** The river ends in a square, but the planet goes on a bit more: the water runs until the real edge. */
function cascadaDe({ x, y, a, b }: Borde): Cascada {
  const borde = Array.from({ length: 7 }, (_, k): Punto => {
    let px = a ? x + 1 : x + k / 6,
      py = b ? y + 1 : y + k / 6;
    for (let q = 0; q < 80 && adentro(px, py); q++) {
      px += a * 0.05;
      py += b * 0.05;
    }
    return P(px * U, py * U);
  });
  return { semilla: y + x * 0.37, borde: borde.sort((p, q) => p[0] - q[0]) };
}

export function crearAguas(mundo: Mundo) {
  const cascadas = computed(() => mundo.cascadas().map(cascadaDe));
  /** Where a spark can be, and when it shines. */
  const chispas = computed(() =>
    [...mundo.agua()].flatMap((c) => {
      const x = xDe(c),
        y = yDe(c),
        q = azar(x * 4.1 + y * 6.7);
      return q < 0.62
        ? [{ en: P((x + 0.2 + q) * U, (y + 0.7 - q * 0.6) * U, NIVEL_DEL_AGUA), q: q * 20 }]
        : [];
    }),
  );
  return {
    /** All in one line: the river can be long. */
    brillos(c: Lienzo, t: number, { x0, x1, y0, y1 }: Recuadro): void {
      c.beginPath();
      for (const { en, q } of chispas()) {
        const u = (t * 0.32 + q) % 1,
          x = en[0] + u * 7,
          y = en[1] + u * 5,
          a = 9 * Math.sin(u * Math.PI);
        if (u > 0.96 || x < x0 - a || x > x1 + a || y < y0 || y > y1 + 4) continue;
        c.moveTo(x - a, y);
        c.quadraticCurveTo(x, y - 3.4, x + a, y);
      }
      trazo(c, 2.2, 'rgba(250,255,253,.8)');
    },
    caer(c: Lienzo, t: number, { x0, x1, y0, y1 }: Recuadro): void {
      for (const f of cascadas()) {
        const [x, y] = f.borde[3];
        if (x > x0 - 90 && x < x1 + 90 && y > y0 - CAIDA - 90 && y < y1 + 40) cascada(c, f, t);
      }
    },
  };
}

const COLUMNA = ['#8fe0ea', '#3fa6c9', '#d8f7f7'],
  ESPUMA = ['#ffffff', '#c8f2f4', '#8fe0ea'];
function cascada(c: Lienzo, { borde, semilla: s }: Cascada, t: number): void {
  const x0 = borde[0][0],
    ancho = borde[6][0] - x0;
  /** How low the edge is, from 0 on the left to 1 on the right. */
  const altura = (u: number): number => {
    const k = Math.min(5, Math.floor(u * 6));
    return borde[k][1] + (borde[k + 1][1] - borde[k][1]) * (u * 6 - k);
  };
  c.beginPath();
  for (const [x, y] of borde) c.lineTo(x, y - 5);
  for (let k = 6; k >= 0; k--)
    c.lineTo(borde[k][0], borde[k][1] + CAIDA - 26 + 15 * Math.sin(k * 1.9 + t * 6 + s * 2));
  c.closePath();
  c.fillStyle = '#5bbfd8';
  c.fill();
  c.save();
  c.clip();
  c.lineCap = 'round';
  for (let k = 0; k < 9; k++) {
    const u = (k + 0.2 + 0.6 * azar(k * 3 + s)) / 9,
      x = x0 + ancho * u,
      y = altura(u),
      largo = 26 + 50 * azar(k * 7 + s);
    c.setLineDash([largo, 40 + 60 * azar(k + s * 3), largo * 0.5, 34]);
    c.lineDashOffset = -t * (170 + 60 * azar(k)) - k * 53;
    c.beginPath();
    c.moveTo(x, y - 8);
    c.quadraticCurveTo(x + 2 * Math.sin(k), y + CAIDA / 2, x, y + CAIDA);
    c.lineWidth = 2.5 + 5 * azar(k * 5 + s);
    c.strokeStyle = COLUMNA[k % 3];
    c.stroke();
  }
  c.restore();
  const filo = borde.map(([x, y]): Punto => [x, y - 3]);
  linea(c, filo, 9, '#a9ebef');
  linea(c, filo, 3.4, '#ffffff');
  for (let k = 0; k < 16; k++) {
    const u = (t * 0.45 + azar(k * 1.7 + s)) % 1,
      q = azar(k * 3.3 + s * 1.9),
      x = x0 + ancho * (q * 1.24 - 0.12) + (q - 0.5) * 50 * u,
      y = altura(q) + CAIDA - 46 + u * 52;
    c.globalAlpha = 0.95 * (1 - u) * Math.min(1, u * 6);
    bola(c, x, y, 6 + 9 * azar(k * 9) * (1 - u * 0.4), ESPUMA[k % 3]);
  }
  c.globalAlpha = 1;
}

/** The jets of a fountain that stands at (x, y). */
export function chorros(c: Lienzo, x: number, y: number, t: number): void {
  c.save();
  c.setLineDash([5, 5]);
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.3,
      dx = Math.cos(a) * 30,
      dy = Math.sin(a) * 15;
    c.moveTo(x + Math.cos(a) * 17, y - 48 + Math.sin(a) * 8);
    c.quadraticCurveTo(x + dx * 1.02, y - 50 + dy, x + dx, y - 20 + dy);
  }
  c.lineDashOffset = -t * 34;
  trazo(c, 2.4, '#dff8f8');
  c.restore();
}
