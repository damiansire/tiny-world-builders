/* The plants, each one standing on (0, 0). `v` is one of its three looks. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import { dibujarJunco, dibujarNenufar } from '../../../drawings/plantas';
import type { Lienzo, NombreDePlanta } from './tipos';

type Bola = readonly [x: number, y: number, r: number];
interface Hojas {
  readonly sombra: string;
  readonly base: string;
  readonly claro: string;
  readonly luz: string;
}
const VERDE: Hojas = { sombra: '#2f7a62', base: '#4a9a72', claro: '#74bd8c', luz: '#a6dba6' },
  OSCURO: Hojas = { sombra: '#27685c', base: '#3c8a70', claro: '#5fae88', luz: '#8fd0a0' },
  ROSA: Hojas = { sombra: '#c9558c', base: '#ee86b4', claro: '#ffb1cf', luz: '#ffd9e6' },
  OLIVA: Hojas = { sombra: '#5b8a4c', base: '#7fae5c', claro: '#a4cb74', luz: '#cfe596' };

function tronco(
  ctx: Lienzo,
  ancho: number,
  alto: number,
  color = '#8a5a3c',
  luz = '#ab7750',
): void {
  ctx.beginPath();
  ctx.moveTo(-ancho * 1.7, 5);
  ctx.quadraticCurveTo(-ancho * 0.7, -2, -ancho * 0.75, -alto * 0.45);
  ctx.lineTo(-ancho * 0.7, -alto);
  ctx.lineTo(ancho * 0.7, -alto);
  ctx.lineTo(ancho * 0.75, -alto * 0.45);
  ctx.quadraticCurveTo(ancho * 0.8, -2, ancho * 1.8, 5);
  ctx.quadraticCurveTo(ancho * 0.5, 2, 0, 6);
  ctx.quadraticCurveTo(-ancho * 0.6, 2, -ancho * 1.7, 5);
  ctx.closePath();
  figura(ctx, color, 3);
  ctx.fillStyle = luz;
  ctx.beginPath();
  ctx.moveTo(-ancho * 0.6, 0);
  ctx.lineTo(-ancho * 0.5, -alto);
  ctx.lineTo(-ancho * 0.05, -alto);
  ctx.lineTo(-ancho * 0.15, 1);
  ctx.fill();
}

/** Clumps of leaves, from the back to the front: every edge is made of small bumps, and the light too. */
function follaje(ctx: Lienzo, bolas: readonly Bola[], hojas: Hojas, semilla: number): void {
  const ramo = (
    c: Path2D,
    [x, y, r]: Bola,
    n: number,
    [desde, hasta]: readonly [number, number],
    lejos: number,
    chico: number,
    k: number,
  ): void => {
    for (let q = 0; q < n; q++) {
      const suya = 0.3 + 0.4 * azar(semilla * 3 + k * 7 + q),
        a = desde + ((hasta - desde) * (q + suya)) / n,
        b = r * chico * (0.8 + 0.45 * azar(semilla * 5 + k * 11 + q * 3));
      const hx = x + Math.cos(a) * r * lejos,
        hy = y + Math.sin(a) * r * lejos;
      c.moveTo(hx + b, hy);
      c.arc(hx, hy, b, 0, TAU);
    }
  };
  const orden = [...bolas].sort((a, b) => a[1] - b[1]),
    todo = new Path2D();
  orden.forEach(([x, y, r], k) => {
    todo.moveTo(x + r * 0.86, y);
    todo.arc(x, y, r * 0.86, 0, TAU);
    ramo(todo, [x, y, r], 9, [0, TAU], 0.78, 0.34, k);
  });
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.stroke(todo);
  ctx.fillStyle = hojas.sombra;
  ctx.fill(todo);
  ctx.save();
  ctx.clip(todo);
  orden.forEach(([x, y, r], k) => {
    const una = (color: string, fn: (q: Path2D) => void): void => {
      const q = new Path2D();
      fn(q);
      ctx.fillStyle = color;
      ctx.fill(q);
    };
    una(hojas.sombra, (q) => {
      q.arc(x, y + r * 0.1, r * 0.86, 0, TAU);
      ramo(q, [x, y + r * 0.1, r], 9, [0, TAU], 0.78, 0.34, k);
    });
    una(hojas.base, (q) => {
      q.arc(x - r * 0.1, y - r * 0.12, r * 0.72, 0, TAU);
      ramo(q, [x - r * 0.1, y - r * 0.12, r], 8, [0.4, TAU], 0.66, 0.3, k + 20);
    });
    una(hojas.claro, (q) => {
      q.arc(x - r * 0.26, y - r * 0.32, r * 0.36, 0, TAU);
      ramo(q, [x - r * 0.2, y - r * 0.26, r], 6, [2.5, 5.9], 0.42, 0.24, k + 40);
    });
    una(hojas.luz, (q) =>
      ramo(q, [x - r * 0.2, y - r * 0.24, r], 4, [3.3, 5.1], 0.56, 0.12, k + 60),
    );
    una(hojas.claro, (q) => ramo(q, [x, y, r], 3, [0.1, 1.3], 0.42, 0.09, k + 80));
  });
  ctx.restore();
}
/** The same tree, with its clumps a little somewhere else. */
const mover = (bolas: readonly Bola[], v: number): Bola[] =>
  bolas.map(([x, y, r], k) => [
    x + (azar(v * 11 + k) - 0.5) * 10,
    y + (azar(v * 17 + k) - 0.5) * 9,
    r * (0.92 + azar(v * 23 + k) * 0.18),
  ]);

/** Three blades of grass. */
export function mata(ctx: Lienzo, h: number, color: string): void {
  ctx.fillStyle = color;
  for (const [x, dx, dy, a] of [
    [-5, -7, -h, 2.6],
    [0, 2, -h * 1.35, 2.8],
    [5, 8, -h, 2.6],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x - a, 3);
    ctx.quadraticCurveTo(x + dx * 0.2, 3 + dy * 0.6, x + dx, 3 + dy);
    ctx.quadraticCurveTo(x + dx * 0.4 + a, 3 + dy * 0.5, x + a, 3);
    ctx.fill();
  }
}
export function florcita(ctx: Lienzo, h: number, color: string): void {
  ctx.strokeStyle = '#3f8f6d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.quadraticCurveTo(3, -h / 2, 0, -h);
  ctx.stroke();
  for (let k = 0; k < 5; k++)
    bola(ctx, Math.cos((k / 5) * TAU) * 4.4, -h + Math.sin((k / 5) * TAU) * 4.4, 3.6, color);
  bola(ctx, 0, -h, 3, color === '#ffd46a' ? '#e07a2f' : '#ffb52e');
}

const PISOS_DEL_PINO = [
  [42, -16, 52, '#245e55', '#327866', '#4a9880'],
  [34, -46, 48, '#2a6a5c', '#39866f', '#58a88a'],
  [25, -76, 44, '#307564', '#439578', '#6dbb96'],
] as const;
function pino(ctx: Lienzo, nieve: boolean): void {
  tronco(ctx, 6, 30, '#7a4f38', '#99684a');
  for (const [a, y, alto, sombra, base, luz] of PISOS_DEL_PINO) {
    const f = new Path2D();
    f.moveTo(-a, y);
    for (let k = 0; k < 5; k++) {
      const x0 = -a + (2 * a * k) / 5,
        x1 = -a + (2 * a * (k + 1)) / 5,
        m = 1 - Math.abs(k - 2) / 4;
      f.quadraticCurveTo((x0 + x1) / 2, y + 12 * m + 4, x1, y + (k < 4 ? 5 * m : 0));
    }
    f.quadraticCurveTo(a * 0.35, y - alto * 0.45, 0, y - alto);
    f.quadraticCurveTo(-a * 0.35, y - alto * 0.45, -a, y);
    f.closePath();
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = TINTA;
    ctx.stroke(f);
    ctx.fillStyle = sombra;
    ctx.fill(f);
    ctx.save();
    ctx.clip(f);
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(-a - 4, y + 9);
    ctx.quadraticCurveTo(a * 0.1, y + 6, a * 0.32, y - 6);
    ctx.lineTo(4, y - alto - 4);
    ctx.lineTo(-a - 6, y - alto);
    ctx.fill();
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.moveTo(-a + 4, y - 2);
    ctx.quadraticCurveTo(-a * 0.35, y - 6, -a * 0.22, y - alto * 0.3);
    ctx.lineTo(0, y - alto - 2);
    ctx.lineTo(-a, y - alto);
    ctx.fill();
    if (nieve) {
      ctx.fillStyle = '#d8e2f4';
      ctx.beginPath();
      ctx.moveTo(-a * 0.62, y - alto * 0.34);
      for (let k = 0; k < 4; k++)
        ctx.quadraticCurveTo(
          -a * 0.62 + a * 0.31 * (k + 0.5),
          y - alto * 0.34 + (k % 2 ? 6 : 15),
          -a * 0.62 + a * 0.31 * (k + 1),
          y - alto * 0.36,
        );
      ctx.lineTo(0, y - alto - 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-a * 0.62, y - alto * 0.34);
      ctx.quadraticCurveTo(-a * 0.4, y - alto * 0.2, -a * 0.16, y - alto * 0.38);
      ctx.lineTo(0, y - alto - 6);
      ctx.lineTo(-a, y - alto);
      ctx.fill();
    }
    ctx.restore();
  }
}

type Tira = readonly [x: number, y: number, r: number, abajo: number];
/** One of the branches of the willow, that hang. */
function tira([x, y, radio, abajo]: Tira, s = 1): Path2D {
  const p = new Path2D(),
    c = x * 1.06,
    r = radio * s,
    medio = (y + abajo) / 2;
  p.moveTo(x - r, y);
  p.arc(x, y, r, Math.PI, 0);
  p.quadraticCurveTo(c + r * 1.15, medio, c + r * 0.3, abajo);
  p.quadraticCurveTo(c, abajo + 5, c - r * 0.3, abajo);
  p.quadraticCurveTo(c - r * 1.15, medio, x - r, y);
  return p;
}
function sauce(ctx: Lienzo, v: number): void {
  tronco(ctx, 9, 76, '#7d5a44', '#9c7558');
  const n = 17,
    tiras = Array.from({ length: n }, (_, k): Tira => {
      const u = k / (n - 1) - 0.5;
      return [
        u * 108,
        -122 + 180 * u * u,
        9 + 2 * azar(k),
        -14 - 34 * azar(v * 9 + k * 1.7) - (k % 3) * 7,
      ];
    });
  const cima = new Path2D();
  cima.ellipse(0, -104, 46, 26, 0, 0, TAU);
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  for (const t of tiras) ctx.stroke(tira(t));
  ctx.stroke(cima);
  ctx.fillStyle = '#5a9a5e';
  ctx.fill(cima);
  for (const t of tiras) ctx.fill(tira(t));
  ctx.fillStyle = '#7cb768';
  tiras.forEach((t, k) => {
    if (k % 2 === 0) ctx.fill(tira(t, 0.92));
  });
  ctx.fillStyle = '#9ccf7b';
  tiras.forEach(([x, y, r, abajo], k) => {
    if (k % 4 === 0 || (k % 2 === 0 && k < 8))
      ctx.fill(tira([x - 1.5, y - 1, r, abajo - 14], 0.62));
  });
  ctx.fillStyle = '#cdeb9f';
  tiras.forEach(([x, y, r, abajo], k) => {
    if (k % 4 === 2 && k < 12) ctx.fill(tira([x - 2, y, r, abajo - 34], 0.28));
  });
}

const ARBUSTO: readonly Bola[] = [
  [-17, -12, 14],
  [2, -20, 17],
  [19, -11, 13],
];
const FLORES = ['#ffffff', '#ff9fcf', '#ffd46a', '#c9b6ff'];

/** Its picture is w x h, and its foot is at (px, py) of it. */
export interface DibujoDePlanta {
  readonly w: number;
  readonly h: number;
  readonly px: number;
  readonly py: number;
  readonly pinta: (ctx: Lienzo, v: number) => void;
}
export const PLANTAS: Readonly<Record<NombreDePlanta, DibujoDePlanta>> = {
  roble: {
    w: 150,
    h: 170,
    px: 75,
    py: 156,
    pinta(ctx, v) {
      tronco(ctx, 9, 60);
      const bolas: Bola[] = [
        [-34, -74, 24],
        [-14, -106, 29],
        [22, -104, 27],
        [40, -72, 23],
        [4, -68, 30],
        [-6, -128, 17],
      ];
      follaje(ctx, mover(bolas, v), v === 2 ? OLIVA : OSCURO, v);
    },
  },
  manzano: {
    w: 140,
    h: 150,
    px: 70,
    py: 136,
    pinta(ctx, v) {
      tronco(ctx, 8, 52);
      const bolas: Bola[] = [
        [-26, -66, 23],
        [-6, -92, 27],
        [26, -72, 24],
        [3, -60, 24],
      ];
      follaje(ctx, mover(bolas, v), VERDE, v);
      for (const [x, y] of [
        [-28, -58],
        [-10, -94],
        [14, -82],
        [30, -62],
        [2, -56],
        [-6, -72],
      ]) {
        bola(ctx, x, y, 6.2, TINTA);
        bola(ctx, x, y, 4.8, '#e0364f');
        bola(ctx, x - 1.4, y - 1.6, 1.5, '#ff9aa4');
      }
    },
  },
  cerezo: {
    w: 160,
    h: 160,
    px: 80,
    py: 146,
    pinta(ctx, v) {
      tronco(ctx, 8, 58, '#70474a', '#8f6060');
      const bolas: Bola[] = [
        [-42, -72, 21],
        [-22, -98, 27],
        [14, -106, 28],
        [42, -80, 24],
        [10, -68, 27],
        [-14, -66, 22],
      ];
      follaje(ctx, mover(bolas, v), ROSA, v);
    },
  },
  arbusto: {
    w: 84,
    h: 56,
    px: 42,
    py: 46,
    pinta: (ctx, v) => follaje(ctx, mover(ARBUSTO, v), v ? VERDE : OLIVA, v + 4),
  },
  rosal: {
    w: 84,
    h: 56,
    px: 42,
    py: 46,
    pinta(ctx, v) {
      follaje(ctx, mover(ARBUSTO, v), OSCURO, v + 8);
      for (const [x, y] of [
        [-20, -16],
        [-6, -26],
        [8, -14],
        [20, -16],
        [-4, -8],
      ]) {
        bola(ctx, x, y, 5.4, TINTA);
        bola(ctx, x, y, 4.2, v === 1 ? '#fff1dc' : '#ff8fbe');
        bola(ctx, x - 1, y - 1, 1.6, v === 1 ? '#ffd46a' : '#ffd0e2');
      }
    },
  },
  pino: { w: 110, h: 170, px: 55, py: 158, pinta: (ctx) => pino(ctx, false) },
  pinoNevado: { w: 110, h: 170, px: 55, py: 158, pinta: (ctx) => pino(ctx, true) },
  sauce: { w: 150, h: 160, px: 75, py: 148, pinta: sauce },
  flor: {
    w: 84,
    h: 56,
    px: 42,
    py: 46,
    pinta(ctx, v) {
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.translate((k - 3.5) * 8 + azar(v * 5 + k) * 5, azar(k * 3 + v) * 9 - 5);
        ctx.scale(0.95, 0.95);
        mata(ctx, 13, k % 2 ? '#3f8f6d' : '#5fae84');
        if (k % 3 !== 1 || k === 4)
          florcita(ctx, 17 + azar(k + v * 7) * 13, FLORES[(v + (k > 4 ? 1 : 0)) % 4]);
        ctx.restore();
      }
    },
  },
  junco: {
    w: 70,
    h: 80,
    px: 35,
    py: 68,
    pinta(ctx) {
      ctx.scale(1.15, 1.15);
      mata(ctx, 26, '#3f8f6d');
      dibujarJunco(ctx);
      ctx.translate(9, 2);
      mata(ctx, 18, '#5fae84');
    },
  },
  nenufar: {
    w: 80,
    h: 40,
    px: 40,
    py: 26,
    pinta(ctx, v) {
      for (const [x, y, k] of [
        [-16, -6, 5],
        [12, 0, 4],
        [-6, 6, 9],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1.15, 1.25);
        dibujarNenufar(ctx, azar((k + v * 3) * 3.7) >= 0.3);
        ctx.restore();
      }
    },
  },
};
