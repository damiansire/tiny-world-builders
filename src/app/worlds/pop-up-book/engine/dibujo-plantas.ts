/* The plants, as cut-outs that stand on (0, 0). `v` is one of the five looks of each kind. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura, poligono } from '../../../drawings/pincel';
import { dibujarPlanta, type NombreDePlanta as DeSiempre } from '../../../drawings/plantas';
import type { Cartulina } from './papel';
import type { Lienzo, NombreDePlanta, Rect } from './tipos';

type Bola = readonly [x: number, y: number, r: number];
type Tono = readonly [oscuro: string, medio: string, claro: string];

const TONOS = {
  manzano: ['#3f8f6d', '#5fb285', '#93d3a0'],
  arbol: ['#3a8781', '#57a99d', '#8fd2c0'],
  cerezo: ['#d8719f', '#f29cbf', '#ffcade'],
  otono: ['#cf8038', '#efab52', '#ffd48c'],
  arbusto: ['#4a9a6c', '#6cbb80', '#a3d99a'],
} as const satisfies Readonly<Record<string, Tono>>;
const COPAS: readonly (readonly Bola[])[] = [
  [
    [-24, -60, 22],
    [-4, -87, 27],
    [25, -65, 23],
    [2, -55, 22],
  ],
  [
    [-19, -56, 21],
    [18, -59, 23],
    [0, -84, 25],
    [-5, -107, 18],
  ],
  [
    [-36, -58, 20],
    [-15, -78, 24],
    [15, -80, 25],
    [38, -60, 19],
    [0, -55, 23],
  ],
];
const MATAS: readonly (readonly Bola[])[] = [
  [
    [-12, -10, 12],
    [10, -13, 15],
  ],
  [
    [-16, -11, 13],
    [2, -18, 16],
    [18, -10, 12],
  ],
];

/** Three sheets of card one over the other, each a little smaller. */
function copa(ctx: Lienzo, bolas: readonly Bola[], [oscuro, medio, claro]: Tono): void {
  const traza = (m: number, dx: number, dy: number): void => {
    ctx.beginPath();
    for (const [x, y, r] of bolas)
      if (r + m > 2) {
        ctx.moveTo(x + dx + r + m, y + dy);
        ctx.arc(x + dx, y + dy, r + m, 0, TAU);
      }
  };
  traza(0, 0, 0);
  figura(ctx, oscuro, 5);
  ctx.save();
  ctx.clip();
  for (const [m, dx, dy, color] of [
    [-5, -3, -5, medio],
    [-13, -7, -10, claro],
  ] as const) {
    traza(m, dx + 3, dy + 4);
    ctx.fillStyle = 'rgba(34, 21, 63, .2)';
    ctx.fill();
    traza(m, dx, dy);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 250, 230, .55)';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}
/** The flaps that glue a piece to the page. */
export function lenguetas(ctx: Lienzo, ...xs: readonly number[]): void {
  for (const x of xs) {
    poligono(ctx, [
      [x - 9, 1],
      [x + 9, 1],
      [x + 6, 9],
      [x - 6, 9],
    ]);
    figura(ctx, '#f2e3c6', 1.6);
  }
}

function tronco(ctx: Lienzo): void {
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.quadraticCurveTo(-3, -22, -5, -50);
  ctx.lineTo(6, -50);
  ctx.quadraticCurveTo(5, -22, 10, 4);
  ctx.closePath();
  figura(ctx, '#8a5a3c');
  ctx.fillStyle = '#a8704a';
  ctx.fillRect(-4, -46, 4, 48);
}
function manzana(ctx: Lienzo, x: number, y: number): void {
  bola(ctx, x, y, 5.4, TINTA);
  bola(ctx, x, y, 4.2, '#e8455c');
}
function florDeCerezo(ctx: Lienzo, x: number, y: number): void {
  for (let q = 0; q < 5; q++)
    bola(ctx, x + Math.cos(q * 1.257) * 2.6, y + Math.sin(q * 1.257) * 2.6, 2, '#fff3f8');
}
const arbol =
  (tono: (v: number) => Tono, cuelga?: typeof manzana) =>
  (ctx: Lienzo, v: number): void => {
    const bolas = COPAS[v % 3];
    lenguetas(ctx, 0);
    tronco(ctx);
    copa(ctx, bolas, tono(v));
    for (let k = 0; cuelga && k < 7; k++) {
      const [x, y, r] = bolas[k % bolas.length],
        g = azar(k * 3 + v) * TAU,
        d = r * (0.35 + 0.4 * azar(k + v * 5));
      cuelga(ctx, x + Math.cos(g) * d, y + Math.sin(g) * d);
    }
  };
const conPestana =
  (que: DeSiempre) =>
  (ctx: Lienzo, v: number): void => {
    lenguetas(ctx, 0);
    dibujarPlanta(ctx, que, v * 3 + 2);
  };
const suelta =
  (que: DeSiempre) =>
  (ctx: Lienzo, v: number): void =>
    dibujarPlanta(ctx, que, v * 3 + 2);

interface DibujoDePlanta {
  readonly caja: Rect;
  readonly pinta: (ctx: Lienzo, v: number) => void;
  readonly papel: Cartulina;
}
const DOBLADA: Cartulina = { pliegue: 0.13 },
  /** With a wide edge, what is thin would be only edge. */
  FINA: Cartulina = { borde: 1.1, grosor: 1.4 };
const ARBOL: Rect = [-62, -130, 124, 144];

export const PLANTAS: Readonly<Record<NombreDePlanta, DibujoDePlanta>> = {
  manzano: { caja: ARBOL, papel: DOBLADA, pinta: arbol(() => TONOS.manzano, manzana) },
  arbol: { caja: ARBOL, papel: DOBLADA, pinta: arbol((v) => TONOS[v === 4 ? 'otono' : 'arbol']) },
  cerezo: { caja: ARBOL, papel: DOBLADA, pinta: arbol(() => TONOS.cerezo, florDeCerezo) },
  pino: { caja: [-46, -122, 92, 136], papel: DOBLADA, pinta: conPestana('pino') },
  sauce: { caja: [-52, -108, 104, 120], papel: DOBLADA, pinta: conPestana('sauce') },
  junco: { caja: [-18, -52, 40, 64], papel: FINA, pinta: suelta('junco') },
  nenufar: { caja: [-18, -14, 36, 22], papel: FINA, pinta: suelta('nenufar') },
  piedra: { caja: [-20, -20, 40, 28], papel: DOBLADA, pinta: suelta('piedra') },
  arbusto: {
    caja: [-34, -40, 68, 50],
    papel: DOBLADA,
    pinta(ctx, v) {
      lenguetas(ctx, -10, 12);
      copa(ctx, MATAS[v % 2], TONOS.arbusto);
    },
  },
  flores: {
    caja: [-46, -48, 92, 60],
    papel: FINA,
    pinta(ctx, v) {
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.translate(-34 + k * 13.5, azar(k + v) * 6 - 3);
        dibujarPlanta(ctx, k % 3 === 1 ? 'pasto' : 'flor', v * 7 + k);
        ctx.restore();
      }
    },
  },
};
