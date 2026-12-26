/* What there is where the land meets the sea. Each one stands on (0, 0). */
import { azar } from './azar';
import { TAU, TINTA, bola, figura, poligono, type Lienzo } from './pincel';

export type NombreDeCosta = 'palmera' | 'cerezo' | 'coral' | 'concha' | 'roca' | 'nieve' | 'faro';
type Punto = readonly [x: number, y: number];
type Bola = readonly [x: number, y: number, r: number];

/** How much each one takes: left, top, right and bottom of where it stands. */
export const CAJA_DE_COSTA: Readonly<
  Record<NombreDeCosta, readonly [x0: number, y0: number, x1: number, y1: number]>
> = {
  palmera: [-92, -160, 92, 12],
  cerezo: [-56, -118, 56, 14],
  coral: [-28, -42, 30, 6],
  concha: [-14, -16, 14, 5],
  roca: [-32, -42, 34, 10],
  nieve: [-34, -16, 34, 10],
  faro: [-36, -152, 36, 12],
};
/** `v` picks one of its shapes or colors. */
export function dibujarCosta(ctx: Lienzo, que: NombreDeCosta, v = 0): void {
  ctx.save();
  DIBUJOS[que](ctx, v);
  ctx.restore();
}

const DIBUJOS: Readonly<Record<NombreDeCosta, (ctx: Lienzo, v: number) => void>> = {
  palmera(ctx, v) {
    const x = 26 * (v % 2 ? -1 : 1),
      y = -104 - v * 5;
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.bezierCurveTo(-4 + x * 0.1, -36, x - 12, -58, x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.bezierCurveTo(x + 3, -52, 9 + x * 0.2, -30, 9, 4);
    ctx.closePath();
    figura(ctx, '#b98a62');
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(90, 52, 48, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const s = k / 9,
        a = x * s * s * 0.95;
      ctx.moveTo(a - 10, -s * 96 - 3);
      ctx.quadraticCurveTo(a, -s * 96 + 4, a + 10, -s * 96 - 5);
    }
    ctx.stroke();
    ctx.restore();
    for (const [a, largo, color] of HOJAS_DE_PALMERA) hojaDePalmera(ctx, [x, y], a, largo, color);
    for (const [a, b] of [
      [-6, 4],
      [5, 6],
      [0, 11],
    ]) {
      ctx.beginPath();
      ctx.arc(x + a, y + b, 5.4, 0, TAU);
      figura(ctx, '#8a5a3c', 2);
    }
  },
  cerezo(ctx, v) {
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    ctx.quadraticCurveTo(-3, -22, -9, -44);
    ctx.lineTo(2, -40);
    ctx.lineTo(10, -50);
    ctx.lineTo(14, -46);
    ctx.quadraticCurveTo(5, -22, 10, 5);
    figura(ctx, '#7a5560');
    copa(ctx, COPA_DE_CEREZO, FLOR_DE_CEREZO[v % 3], LUZ_DE_CEREZO[v % 3]);
    for (let k = 0; k < 9; k++)
      bola(ctx, -34 + azar(k + v) * 70, -96 + azar(k * 3 + v) * 50, 2.2, '#fff1f0');
    ctx.fillStyle = '#ffc4d6';
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.ellipse(-30 + azar(k + 40 + v) * 62, 1 + azar(k + 9) * 6, 3, 1.6, k, 0, TAU);
      ctx.fill();
    }
  },
  /** Seen through the water. */
  coral(ctx, v) {
    ctx.strokeStyle = ['#e58fb0', '#f0a07e', '#b58fd6'][v % 3];
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.75;
    for (const [x, h, ancho] of [
      [-14, 20, 7],
      [0, 32, 8],
      [13, 17, 7],
    ]) {
      ctx.lineWidth = ancho;
      ctx.beginPath();
      ctx.moveTo(x * 0.5, 0);
      ctx.quadraticCurveTo(x * 0.6, -h * 0.6, x, -h);
      ctx.moveTo(x * 0.7, -h * 0.55);
      ctx.lineTo(x + 8, -h * 0.85);
      ctx.stroke();
    }
  },
  concha(ctx, v) {
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.bezierCurveTo(-13, -4, -9, -13, 0, -13);
    ctx.bezierCurveTo(9, -13, 13, -4, 0, 1);
    figura(ctx, ['#ff9d8a', '#fff1dc', '#f2a8c6'][v % 3], 2);
    ctx.strokeStyle = 'rgba(43, 27, 51, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const x of [-4, 0, 4]) {
      ctx.moveTo(0, 0);
      ctx.lineTo(x, -11);
    }
    ctx.stroke();
  },
  roca(ctx, v) {
    ctx.beginPath();
    ctx.moveTo(-26, 3);
    ctx.lineTo(-21, -13);
    ctx.lineTo(-6, -24 - v * 5);
    ctx.lineTo(9, -18);
    ctx.lineTo(23, -7);
    ctx.lineTo(28, 3);
    ctx.quadraticCurveTo(0, 9, -26, 3);
    figura(ctx, '#8d80a6');
    poligono(ctx, [
      [-21, -12],
      [-6, -23 - v * 5],
      [-1, -11],
      [-12, 1],
      [-25, 2],
    ]);
    ctx.fillStyle = '#b9aecb';
    ctx.fill();
    ctx.fillStyle = '#7fb98f';
    ctx.beginPath();
    ctx.ellipse(-2, -20 - v * 4, 9, 3.4, 0.2, 0, TAU);
    ctx.fill();
  },
  /** A small heap of it. */
  nieve(ctx, v) {
    const l = 22 + v * 5,
      alto = v * 2;
    ctx.beginPath();
    ctx.moveTo(-l, 3);
    ctx.bezierCurveTo(-l * 0.7, -9 - alto, l * 0.2, -13 - v, l, 3);
    ctx.quadraticCurveTo(0, 8, -l, 3);
    ctx.fillStyle = '#c9cfe6';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-l, 3);
    ctx.bezierCurveTo(-l * 0.7, -9 - alto, l * 0.1, -13 - v, l * 0.55, -1);
    ctx.quadraticCurveTo(-l * 0.2, 1, -l, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  },
  /** Its lamp is 119 units up. */
  faro(ctx) {
    const lado = (y: number) => 19 - (-y - 8) * 0.075;
    ctx.beginPath();
    ctx.moveTo(-30, 5);
    ctx.lineTo(-24, -9);
    ctx.lineTo(24, -9);
    ctx.lineTo(31, 5);
    ctx.quadraticCurveTo(0, 12, -30, 5);
    figura(ctx, '#a99bb8');
    const franja = (a: number, b: number, color: string, ancho?: number): void => {
      poligono(ctx, [
        [-lado(a), a],
        [-lado(b), b],
        [lado(b), b],
        [lado(a), a],
      ]);
      figura(ctx, color, ancho);
    };
    franja(-8, -104, '#fff1dc');
    franja(-30, -52, '#e2705c', 1.8);
    franja(-74, -92, '#e2705c', 1.8);
    poligono(ctx, [
      [5, -8],
      [4, -104],
      [lado(-104), -104],
      [lado(-8), -8],
    ]);
    ctx.fillStyle = 'rgba(43, 27, 90, 0.17)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6, -20);
    ctx.arc(0, -20, 6, Math.PI, 0);
    ctx.lineTo(6, -8);
    ctx.closePath();
    figura(ctx, '#4c3b5e', 2);
    ctx.beginPath();
    ctx.arc(0, -63, 4.2, 0, TAU);
    figura(ctx, '#ffd96a', 2);
    ctx.beginPath();
    ctx.roundRect(-17, -110, 34, 7, 2);
    figura(ctx, '#8a5a3c', 2.2);
    ctx.beginPath();
    ctx.rect(-9, -128, 18, 18);
    figura(ctx, '#ffd96a', 2.4);
    bola(ctx, -2, -120, 4.4, '#fff8dc');
    ctx.beginPath();
    ctx.moveTo(-13, -128);
    ctx.quadraticCurveTo(0, -150, 13, -128);
    ctx.closePath();
    figura(ctx, '#4fb39c', 2.4);
    bola(ctx, 0, -144, 3, '#ffd27a');
  },
};

const HOJAS_DE_PALMERA = [
  [-2.7, 50, '#3c8a69'],
  [-0.45, 50, '#3c8a69'],
  [-1.95, 44, '#4a9b75'],
  [-1.15, 44, '#4a9b75'],
  [2.95, 54, '#5fb086'],
  [0.2, 54, '#4f9f78'],
  [2.2, 38, '#7cc598'],
  [0.95, 38, '#5fb086'],
] as const;
/** From the top of the trunk toward `a`, with its edge cut in strips. */
function hojaDePalmera(ctx: Lienzo, [X, Y]: Punto, a: number, largo: number, color: string): void {
  const dx = Math.cos(a) * largo,
    dy = Math.sin(a) * largo * 0.62,
    fin: Punto = [X + dx, Y + dy + largo * 0.3],
    medio: Punto = [X + dx * 0.55, Y + dy - largo * 0.24],
    en = (t: number, k: 0 | 1) =>
      (1 - t) ** 2 * (k ? Y : X) + 2 * t * (1 - t) * medio[k] + t * t * fin[k];
  ctx.beginPath();
  ctx.moveTo(X, Y);
  ctx.quadraticCurveTo(medio[0], medio[1] - 6, ...fin);
  for (let k = 7; k >= 1; k--) {
    const t = k / 7,
      u = (k - 0.55) / 7;
    ctx.lineTo(en(t, 0) - Math.cos(a), en(t, 1) + 13 * Math.sin(t * 2.6 + 0.35));
    ctx.lineTo(en(u, 0), en(u, 1) + 3);
  }
  ctx.closePath();
  figura(ctx, color, 2.4);
}

const COPA_DE_CEREZO: readonly Bola[] = [
  [-25, -60, 21],
  [-8, -84, 25],
  [20, -73, 24],
  [30, -56, 16],
  [2, -58, 20],
];
const FLOR_DE_CEREZO = ['#ee8fb2', '#f3a3bd', '#e883ab'],
  LUZ_DE_CEREZO = ['#ffc4d6', '#ffd2dc', '#ffb9d0'];
/** A round crown: one outline around all of it, a shade at the right and light at the left. */
export function copa(ctx: Lienzo, bolas: readonly Bola[], color: string, luz: string): void {
  ctx.beginPath();
  for (const [x, y, r] of bolas) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(43, 27, 90, 0.16)';
  ctx.beginPath();
  for (const [x, y, r] of bolas) {
    ctx.moveTo(x + r * 1.2, y + r * 0.5);
    ctx.arc(x + r * 0.45, y + r * 0.55, r * 0.72, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
  for (const [x, y, r] of bolas) bola(ctx, x - r * 0.28, y - r * 0.3, r * 0.52, luz);
}
