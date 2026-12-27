/*
 * The night, on the page that stands behind: a few layers of card. Each one slides a little when the camera
 * moves, and that is all its depth.
 */
import { azar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import { ALTO_DEL_CIELO as T, OJO, tam } from './camara';
import { estrella } from './dibujo-cosas';
import { capa, type Capa } from './hoja';
import { LOMAS, OSCURO, type Dibujo } from './lomas';
import { PAGINA, PAGINA_H } from './pagina';
import type { TallerDePapel } from './papel';
import type { Lienzo, Rect } from './tipos';

export interface CapaDelCielo extends Capa {
  /** How much of the way of the camera it goes. */
  readonly corre: number;
}

const { ancho: W, fondo: D } = PAGINA,
  A = W / 2,
  S = tam(D),
  B = PAGINA_H,
  /** The window of the night, inside of the frame of the page. In its own units, and in the ones of `P0`. */
  VENTANA: Rect = [36 - A, 36 - T, W - 72, T - B - 36];
export const MARCO: Rect = [
  VENTANA[0] * S,
  (OJO + VENTANA[1]) * S - OJO,
  VENTANA[2] * S,
  VENTANA[3] * S,
];
const CREMA = '#fffaf0';

/** One function for each layer, so that a frame can paint only one. */
export const CAPAS = (): readonly ((e: number, papel: TallerDePapel) => CapaDelCielo)[] =>
  [NOCHE, LUNA, NUBES, ...LOMAS].map(({ corre, sale, pinta }) => (e, { conGrano }) => ({
    corre,
    ...capa(
      [-(A + sale) * S, (OJO - T) * S - OJO - 40, (A + sale) * 2 * S, (T - B) * S + 46],
      e,
      (g) => {
        g.translate(0, OJO * S - OJO);
        g.scale(S, S);
        pinta(g);
        conGrano(g);
      },
    ),
  }));

// --- The page, with the night on it -------------------------------------------------------------------
const BANDAS = [
  ['#25225f', 455],
  ['#322b72', 350],
  ['#453684', 252],
  ['#5e4696', 162],
  ['#7d5aa8', 86],
] as const;
const NOCHE: Dibujo = {
  corre: 0,
  sale: 40,
  pinta(g) {
    const tapa = (m: number, r: number, color: string): void => {
      g.beginPath();
      g.roundRect(-A - m, -T - m, W + 2 * m, T - B + m + 6, [r, r, 0, 0]);
      g.fillStyle = color;
      g.fill();
    };
    tapa(32, 40, '#1c1030');
    tapa(29, 38, '#6d3563');
    tapa(22, 34, '#8d4a7d');
    tapa(20, 33, '#6d3563');
    for (let k = 5; k > 0; k--) {
      g.save();
      g.translate(k * 1.2, -k * 2.4);
      tapa(0, 26, k % 2 ? '#e6d6b6' : '#f4e8cf');
      g.restore();
    }
    tapa(0, 26, '#f8edd6');
    g.strokeStyle = 'rgba(150, 104, 58, .55)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(22 - A, 22 - T, W - 44, T - B, [18, 18, 0, 0]);
    g.stroke();
    g.save();
    g.beginPath();
    g.roundRect(...VENTANA, [12, 12, 0, 0]);
    g.fillStyle = '#1b1a4e';
    g.fill();
    g.clip();
    BANDAS.forEach(([color, alto], n) => banda(g, color, alto, n));
    for (let k = 0; k < 150; k++)
      bola(
        g,
        (azar(k * 1.3) - 0.5) * W,
        -90 - azar(k * 2.3) * 410,
        1.4 + azar(k) * 2,
        k % 4 ? '#fff6e4' : '#ffd98a',
      );
    for (let k = 0; k < 16; k++) {
      const x = (azar(k * 5.3 + 1) - 0.5) * W * 0.94,
        y = -180 - azar(k * 3.3) * 310,
        r = 7 + azar(k) * 7;
      estrella(g, x + 2.5, y + 3, r + 1, 'rgba(14, 10, 44, .4)');
      estrella(g, x, y, r, k % 3 ? '#fff6e4' : '#ffd98a');
    }
    g.restore();
  },
};
/** A strip of night, cut by hand and glued over the last one. */
function banda(g: Lienzo, color: string, alto: number, n: number): void {
  const borde = (dy: number): void => {
    g.beginPath();
    g.moveTo(-1600, 80);
    for (let x = -1600; x <= 1600; x += 40)
      g.lineTo(
        x,
        dy - alto + Math.sin(x * 0.0034 + n * 1.9) * 26 + Math.sin(x * 0.0091 + n * 4) * 11,
      );
    g.lineTo(1600, 80);
    g.closePath();
  };
  g.fillStyle = OSCURO;
  for (const dy of [-9, -4]) {
    borde(dy);
    g.fill();
  }
  borde(0);
  g.strokeStyle = 'rgba(255, 246, 228, .28)';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = color;
  g.fill();
}

const LUNA: Dibujo = {
  corre: 0.05,
  sale: 0,
  pinta(g) {
    const [x, y] = [-400, -335];
    for (const [r, color] of [
      [160, '#3d3580'],
      [131, '#54458f'],
      [106, '#7a65a8'],
    ] as const) {
      bola(g, x + 5, y + 6, r, OSCURO);
      bola(g, x, y, r + 1.6, 'rgba(255, 246, 228, .3)');
      bola(g, x, y, r, color);
    }
    bola(g, x + 7, y + 9, 86, 'rgba(14, 10, 44, .4)');
    bola(g, x, y, 88, CREMA);
    bola(g, x, y, 84, '#ffeec6');
    for (const [dx, dy, r] of [
      [-30, -22, 17],
      [24, 8, 23],
      [-18, 38, 12],
      [36, -40, 9],
    ]) {
      bola(g, x + dx, y + dy, r, '#eed39c');
      bola(g, x + dx + 2, y + dy + 2.5, r - 2.5, '#f7e0b0');
    }
  },
};

// --- What hangs from a thread -------------------------------------------------------------------------
function hilo(g: Lienzo, x: number, y: number): void {
  g.strokeStyle = 'rgba(255, 246, 228, .5)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(x, 36 - T);
  g.lineTo(x, y);
  g.stroke();
}
const COPOS = [
  [-52, 0, 20],
  [-24, -13, 27],
  [12, -17, 31],
  [46, -4, 23],
] as const;
function nube(g: Lienzo, x: number, y: number, k: number, color: string): void {
  const forma = (m: number, cx: number, cy: number, relleno: string): void => {
    g.beginPath();
    for (const [bx, by, r] of COPOS) {
      g.moveTo(cx + (bx + r) * k + m, cy + by * k);
      g.arc(cx + bx * k, cy + by * k, r * k + m, 0, TAU);
    }
    g.rect(cx - 60 * k, cy, 116 * k, 19 * k + m);
    g.fillStyle = relleno;
    g.fill();
  };
  hilo(g, x, y - 30 * k);
  forma(0, x + 5, y + 7, 'rgba(14, 10, 44, .3)');
  forma(2.5, x, y, CREMA);
  forma(0, x, y, color);
}
const NUBES: Dibujo = {
  corre: 0.02,
  sale: 0,
  pinta(g) {
    nube(g, -960, -380, 1.15, '#cfc3ea');
    nube(g, 80, -425, 0.9, '#bcaede');
    nube(g, 1050, -290, 1.25, '#cfc3ea');
    nube(g, -90, -270, 0.7, '#dcd2f0');
    planetaConAnillo(g, 680, -350);
    for (const [x, y, r] of [
      [-720, -420, 17],
      [-620, -470, 11],
      [300, -370, 15],
      [890, -440, 13],
      [-1130, -260, 12],
      [450, -460, 10],
    ]) {
      hilo(g, x, y);
      estrella(g, x + 3, y + 4, r + 3, 'rgba(14, 10, 44, .35)');
      estrella(g, x, y, r + 4, CREMA);
      estrella(g, x, y, r, '#ffcf6b');
    }
  },
};
function planetaConAnillo(g: Lienzo, x: number, y: number): void {
  hilo(g, x, y - 70);
  bola(g, x + 7, y + 9, 66, 'rgba(14, 10, 44, .35)');
  bola(g, x, y, 68, CREMA);
  bola(g, x, y, 64, '#ee9a5d');
  g.save();
  g.beginPath();
  g.arc(x, y, 64, 0, TAU);
  g.clip();
  g.fillStyle = '#f7b978';
  for (const [dy, alto] of [
    [-46, 17],
    [-8, 14],
    [30, 20],
  ]) {
    g.beginPath();
    g.ellipse(x, y + dy, 80, alto, -0.22, 0, TAU);
    g.fill();
  }
  g.restore();
  for (const [ancho, color] of [
    [20, CREMA],
    [14, '#8fd0c0'],
  ] as const) {
    g.lineWidth = ancho;
    g.strokeStyle = color;
    g.beginPath();
    g.ellipse(x, y, 112, 26, -0.22, -0.32, Math.PI + 0.32);
    g.stroke();
  }
}
