/* Plants, small enough to be used by any world. Each one stands on (0, 0). */
import { azar } from './azar';
import { TAU, TINTA, bola, figura, type Lienzo } from './pincel';

export type NombreDePlanta =
  'pasto' | 'flor' | 'arbusto' | 'manzano' | 'pino' | 'sauce' | 'junco' | 'nenufar' | 'piedra';

const VERDE = '#3f8f6d';
const PETALOS = ['#ffffff', '#ffd46a', '#ff9fcf', '#c9b6ff'] as const;
type Bola = readonly [x: number, y: number, r: number];

/** Number `i` of its kind: the same one always looks the same. */
export function dibujarPlanta(ctx: Lienzo, planta: NombreDePlanta, i: number): void {
  ctx.save();
  DIBUJOS[planta](ctx, azar(i * 3.7), i);
  ctx.restore();
}

/** `suya` goes from 0 to 1 and is always the same for the same plant. */
const DIBUJOS: Readonly<Record<NombreDePlanta, (ctx: Lienzo, suya: number, i: number) => void>> = {
  pasto(ctx, suya) {
    const h = 13 + suya * 13;
    ctx.fillStyle = suya > 0.5 ? VERDE : '#5fae84';
    hoja(ctx, -5, -7, -h, 2.4);
    hoja(ctx, 0, 2, -h * 1.35, 2.6);
    hoja(ctx, 5, 8, -h, 2.4);
  },
  flor(ctx, suya, i) {
    const h = 18 + suya * 16,
      color = i % PETALOS.length;
    ctx.strokeStyle = VERDE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(3, -h / 2, 0, -h);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      bola(ctx, Math.cos(a) * 4.4, -h + Math.sin(a) * 4.4, 3.5, PETALOS[color]);
    }
    bola(ctx, 0, -h, 3, color === 1 ? '#e07a2f' : '#ffb52e');
  },
  arbusto(ctx) {
    copa(ctx, [
      [-12, -10, 11],
      [2, -16, 14],
      [15, -9, 10],
    ]);
  },
  manzano(ctx) {
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.quadraticCurveTo(-3, -24, -5, -48);
    ctx.lineTo(6, -48);
    ctx.quadraticCurveTo(5, -24, 9, 5);
    figura(ctx, '#8a5a3c');
    copa(ctx, [
      [-22, -62, 21],
      [-4, -84, 25],
      [22, -66, 22],
      [2, -58, 20],
    ]);
    for (const [x, y] of MANZANAS) bola(ctx, x, y, 4.6, '#e0364f');
  },
  pino(ctx, suya) {
    const e = 0.75 + suya * 0.5;
    ctx.scale(e, e);
    ctx.beginPath();
    ctx.rect(-4, -16, 8, 20);
    figura(ctx, '#7a4f38');
    for (const [ancho, y, alto, color] of RAMAS_DEL_PINO) {
      ctx.beginPath();
      ctx.moveTo(-ancho, y);
      ctx.quadraticCurveTo(0, y + 7, ancho, y);
      ctx.lineTo(0, y - alto);
      ctx.closePath();
      figura(ctx, color);
    }
  },
  sauce(ctx) {
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    ctx.quadraticCurveTo(-1, -30, -4, -62);
    ctx.lineTo(6, -62);
    ctx.quadraticCurveTo(6, -30, 10, 5);
    figura(ctx, '#7d5a44');
    ctx.beginPath();
    ctx.moveTo(-40, -30);
    ctx.bezierCurveTo(-46, -92, -18, -104, 0, -102);
    ctx.bezierCurveTo(24, -104, 46, -90, 40, -28);
    for (let k = 0; k < 6; k++) {
      const x = 40 - (k + 1) * 13.3;
      ctx.quadraticCurveTo(x + 9, -52 - (k % 2) * 8, x, k < 5 ? -34 + ((k * 7) % 15) : -30);
    }
    ctx.closePath();
    figura(ctx, '#8fbf6a');
    ctx.strokeStyle = '#6fa353';
    ctx.lineWidth = 2;
    for (const x of [-24, -8, 10, 26]) {
      ctx.beginPath();
      ctx.moveTo(x * 0.6, -88);
      ctx.quadraticCurveTo(x * 1.05, -70, x * 1.1, -50);
      ctx.stroke();
    }
  },
  junco: dibujarJunco,
  nenufar: (ctx, suya) => dibujarNenufar(ctx, suya >= 0.3),
  piedra(ctx) {
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.lineTo(-12, -10);
    ctx.lineTo(1, -16);
    ctx.lineTo(13, -8);
    ctx.lineTo(16, 4);
    ctx.closePath();
    figura(ctx, '#a9a3b5');
    ctx.fillStyle = '#c9c4d3';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(1, -14);
    ctx.lineTo(3, -5);
    ctx.fill();
  },
};

const MANZANAS = [
  [-24, -56],
  [-8, -88],
  [14, -78],
  [26, -58],
  [2, -60],
] as const;
const RAMAS_DEL_PINO = [
  [30, -12, 40, '#2f7360'],
  [24, -36, 36, '#37836b'],
  [17, -58, 32, '#459577'],
] as const;
const CANAS = [
  [-7, 34],
  [1, 46],
  [9, 30],
] as const;

export function dibujarJunco(ctx: Lienzo): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [x, h] of CANAS) {
    ctx.strokeStyle = VERDE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.quadraticCurveTo(x, -h / 2, x * 1.5, -h);
    ctx.stroke();
    ctx.strokeStyle = '#7a4a2e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x * 1.42, -h * 0.72);
    ctx.lineTo(x * 1.5, -h * 0.96);
    ctx.stroke();
  }
  ctx.restore();
}

export function dibujarNenufar(ctx: Lienzo, conFlor: boolean): void {
  ctx.fillStyle = '#4fa27a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 4, 0, 0.3, TAU - 0.1);
  ctx.lineTo(0, 0);
  ctx.fill();
  if (!conFlor) return;
  ctx.fillStyle = '#ff9fcf';
  for (const x of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.ellipse(x, -5, 2.6, 5, x * 0.09, 0, TAU);
    ctx.fill();
  }
}

function hoja(ctx: Lienzo, x: number, dx: number, dy: number, ancho: number): void {
  ctx.beginPath();
  ctx.moveTo(x - ancho, 3);
  ctx.quadraticCurveTo(x + dx * 0.2, 3 + dy * 0.6, x + dx, 3 + dy);
  ctx.quadraticCurveTo(x + dx * 0.4 + ancho, 3 + dy * 0.5, x + ancho, 3);
  ctx.fill();
}

/** One outline around all of it, and the light on the side it comes from. */
function copa(ctx: Lienzo, bolas: readonly Bola[]): void {
  ctx.beginPath();
  for (const [x, y, r] of bolas) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = '#4f9f78';
  ctx.fill();
  for (const [x, y, r] of bolas) bola(ctx, x - r * 0.28, y - r * 0.3, r * 0.52, '#79c096');
}
