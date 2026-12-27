/* Around the book there is only space, with some things that hang from it. */
import { azar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import { estrella } from './dibujo-cosas';
import { blando } from './hoja';
import { lienzo } from './papel';
import type { Lienzo, Rect } from './tipos';

export interface Colgante {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly h: number;
  readonly caja: Rect;
  readonly dibujar: (g: Lienzo) => void;
}
/** What is painted inside of a ball stays inside. */
function pelota(g: Lienzo, r: number, color: string, adentro: () => void): void {
  bola(g, 0, 0, r, color);
  g.save();
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.clip();
  adentro();
  g.restore();
}
export const COLGANTES: readonly Colgante[] = [
  {
    id: 'saturno',
    x: -1640,
    z: 800,
    h: 560,
    caja: [-160, -92, 320, 184],
    dibujar(g) {
      pelota(g, 84, '#c9b6ea', () => {
        g.fillStyle = '#e0d3f5';
        for (const y of [-52, 2, 50]) {
          g.beginPath();
          g.ellipse(0, y, 100, 15, -0.2, 0, TAU);
          g.fill();
        }
      });
      g.lineWidth = 17;
      g.strokeStyle = '#f2ab41';
      g.beginPath();
      g.ellipse(0, 0, 144, 32, -0.2, -0.36, Math.PI + 0.36);
      g.stroke();
    },
  },
  {
    id: 'lunita',
    x: 1640,
    z: 900,
    h: 430,
    caja: [-62, -62, 124, 124],
    dibujar(g) {
      bola(g, 0, 0, 58, '#f29cbf');
      bola(g, -18, -14, 13, '#ffc6dc');
      bola(g, 20, 12, 17, '#ffc6dc');
      bola(g, -12, 28, 8, '#ffc6dc');
    },
  },
  {
    id: 'estrellota',
    x: 1560,
    z: 450,
    h: 190,
    caja: [-66, -66, 132, 132],
    dibujar(g) {
      estrella(g, 0, 0, 62, '#f2ab41');
      estrella(g, -3, -5, 34, '#ffd98a');
    },
  },
  {
    id: 'planetin',
    x: -1580,
    z: 370,
    h: 180,
    caja: [-54, -54, 108, 108],
    dibujar(g) {
      pelota(g, 50, '#8fd0c0', () => {
        bola(g, -20, -20, 22, '#c4ecdf');
        bola(g, 30, 14, 24, '#c4ecdf');
        bola(g, -14, 38, 16, '#c4ecdf');
      });
    },
  },
];

/** The stars, for a scene of that size. */
export function pintarEspacio(ancho: number, alto: number, dpr: number): HTMLCanvasElement {
  const c = lienzo(ancho * dpr, alto * dpr),
    g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  g.fillStyle = '#12123a';
  g.fillRect(0, 0, ancho, alto);
  for (let k = 0; k < 7; k++) {
    const x = azar(k * 3) * ancho,
      y = azar(k * 5 + 2) * alto,
      r = 180 + azar(k) * 300;
    const forma = Array.from({ length: 12 }, (_, q) => {
      const a = (q / 12) * TAU,
        d = r * (0.8 + 0.3 * Math.sin(a * 2 + k));
      return [x + Math.cos(a) * d * 1.7, y + Math.sin(a) * d * 0.7] as const;
    });
    blando(g, forma);
    g.fillStyle = k % 2 ? '#1a1848' : '#171643';
    g.fill();
  }
  const cuantas = Math.round((ancho * alto) / 5200);
  for (let k = 0; k < cuantas; k++)
    bola(
      g,
      azar(k * 1.7) * ancho,
      azar(k * 2.9 + 3) * alto,
      0.7 + azar(k) ** 3 * 2.2,
      k % 7 ? '#fff6e4' : '#ffd98a',
    );
  return c;
}
