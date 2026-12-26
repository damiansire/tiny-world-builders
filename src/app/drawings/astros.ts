/* What hangs in the sky: a moon, two planets and the clouds. Each one around (0, 0). */
import { azar } from './azar';
import { TAU, bola, type Lienzo } from './pincel';

export type NombreDeAstro = 'luna' | 'gigante' | 'chica' | 'nube';
export const CAJA_DE_ASTRO: Readonly<
  Record<NombreDeAstro, readonly [x0: number, y0: number, x1: number, y1: number]>
> = {
  luna: [-112, -112, 112, 112],
  gigante: [-150, -90, 150, 90],
  chica: [-40, -40, 40, 40],
  nube: [-124, -86, 124, 26],
};
/** Of the clouds there are three shapes. */
export function dibujarAstro(ctx: Lienzo, que: NombreDeAstro, v = 0): void {
  ctx.save();
  ctx.lineCap = 'round';
  DIBUJOS[que](ctx, v);
  ctx.restore();
}

type Bola = readonly [x: number, y: number, r: number];
const CRATERES: readonly Bola[] = [
  [-38, -30, 17],
  [18, -52, 10],
  [34, 4, 22],
  [-22, 32, 12],
  [-62, 10, 8],
  [8, -10, 7],
  [58, -34, 9],
  [10, 60, 15],
  [-48, 58, 9],
];
const NUBES: readonly (readonly Bola[])[] = [
  [
    [-70, -8, 24],
    [-36, -24, 32],
    [6, -34, 38],
    [46, -20, 30],
    [78, -6, 20],
  ],
  [
    [-48, -8, 20],
    [-14, -22, 28],
    [24, -16, 26],
    [54, -6, 16],
  ],
  [
    [-92, -6, 18],
    [-60, -18, 26],
    [-20, -26, 30],
    [18, -40, 36],
    [58, -26, 32],
    [92, -8, 22],
  ],
];
/** What is left of a disc when another one covers it. */
function menguante(ctx: Lienzo, [x, y, r]: Bola, [a, b, s]: Bola, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(a, b, s, 0, TAU, true);
  ctx.fill('evenodd');
}

const DIBUJOS: Readonly<Record<NombreDeAstro, (ctx: Lienzo, v: number) => void>> = {
  luna(ctx) {
    bola(ctx, 0, 0, 108, 'rgba(255, 241, 207, 0.13)');
    bola(ctx, 0, 0, 96, '#fff3d6');
    ctx.clip();
    menguante(ctx, [0, 0, 97], [-24, -18, 104], '#f5d9a8');
    for (const [x, y, r] of CRATERES) {
      bola(ctx, x, y, r, '#efcf9c');
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x + 1.4, y + 1.6, r, 0.1, 1.9);
      ctx.stroke();
      menguante(ctx, [x, y, r], [x + r * 0.28, y + r * 0.24, r * 0.93], '#e3bd88');
    }
    ctx.strokeStyle = 'rgba(190, 140, 110, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 22; k++) {
      const y = -80 + k * 8,
        x = Math.sqrt(Math.max(0, 96 * 96 - y * y));
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - 12, y + 2, x - 18 - azar(k) * 34, y + 1);
    }
    ctx.stroke();
  },
  /** With a ring that goes around it. */
  gigante(ctx) {
    ctx.rotate(-0.26);
    ctx.lineCap = 'butt';
    const anillo = (a: number, b: number): void => {
      ctx.beginPath();
      ctx.ellipse(0, 0, 122, 26, 0, a, b);
      for (const [ancho, color] of [
        [17, '#6a4a86'],
        [12, '#ffd9b0'],
        [3, '#e79aa5'],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = ancho;
        ctx.stroke();
      }
    };
    anillo(Math.PI, TAU);
    bola(ctx, 0, 0, 62, '#b79ae0');
    ctx.save();
    ctx.clip();
    for (const [y, h, color] of [
      [-44, 12, '#c9b2ec'],
      [-20, 9, '#e7b3d2'],
      [4, 15, '#9c7fce'],
      [32, 8, '#e7b3d2'],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, y, 80, h, 0, 0, TAU);
      ctx.fill();
    }
    menguante(ctx, [0, 0, 64], [-20, -12, 66], 'rgba(43, 27, 90, 0.32)');
    ctx.restore();
    anillo(0, Math.PI);
  },
  chica(ctx) {
    bola(ctx, 0, 0, 34, '#8fd8cd');
    ctx.clip();
    menguante(ctx, [0, 0, 35], [-10, -7, 36], '#5bb0b4');
    for (const [x, y, r] of [
      [-10, -8, 6],
      [8, 10, 5],
      [-14, 14, 4],
    ])
      bola(ctx, x, y, r, '#74c4c0');
  },
  nube(ctx, v) {
    const q = NUBES[v % NUBES.length],
      x0 = q[0][0] - q[0][2],
      x1 = q[q.length - 1][0] + q[q.length - 1][2];
    const forma = (dy: number, r: number): void => {
      ctx.beginPath();
      for (const [x, y, s] of q) {
        ctx.moveTo(x + s * r, y + dy);
        ctx.arc(x, y + dy, s * r, 0, TAU);
      }
    };
    ctx.save();
    // Flat under it.
    ctx.beginPath();
    ctx.rect(-130, -90, 260, 98);
    ctx.clip();
    forma(0, 1);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#6a4a86';
    ctx.stroke();
    ctx.fillStyle = '#c99ac0';
    ctx.fill();
    ctx.clip();
    forma(-9, 0.98);
    ctx.fillStyle = '#efbcc4';
    ctx.fill();
    forma(-20, 0.92);
    ctx.fillStyle = '#ffe3cf';
    ctx.fill();
    ctx.strokeStyle = 'rgba(106, 74, 134, 0.5)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {
      const x = x0 + ((x1 - x0) * (k + 0.5)) / 7,
        y = -10 + azar(k + v) * 12;
      ctx.beginPath();
      ctx.moveTo(x - 20, y);
      ctx.quadraticCurveTo(x, y + 5, x + 22, y - 1);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#6a4a86';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 4, 7);
    ctx.quadraticCurveTo(0, 13, x1 - 4, 7);
    ctx.stroke();
  },
};
