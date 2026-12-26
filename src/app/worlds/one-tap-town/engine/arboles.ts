/* The trees of the town, each one standing on (0, 0). `v` is its number: the same one always looks the same. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import type { Lienzo } from './tipos';
import { cinta } from './trazos';

/** From the shade to the light. */
export type Tonos = readonly [string, string, string, string];
export const VERDES: readonly Tonos[] = [
  ['#36785f', '#4f9f78', '#79c096', '#abdca4'],
  ['#2d6f69', '#43968a', '#6fb9a6', '#a4dcc2'],
  ['#54883f', '#7cb35a', '#a8d077', '#d3e99c'],
];
export const ROSA: Tonos = ['#c9518c', '#ee7fb0', '#ffadcd', '#ffd9e6'],
  AMBAR: Tonos = ['#c57a35', '#eaa548', '#ffc96f', '#ffe5a3'];
type Bola = readonly [x: number, y: number, r: number];
export type Planta = (ctx: Lienzo, v: number) => void;

/** The head of a tree: one outline around all of it, and three lights. */
export function copa(ctx: Lienzo, bolas: readonly Bola[], tonos: Tonos, tinta = 2.5): void {
  const forma = (): void => {
    ctx.beginPath();
    for (const [x, y, r] of bolas) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  };
  const [sombra, base, luz, brillo] = tonos;
  forma();
  ctx.lineWidth = tinta * 2;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = sombra;
  ctx.fill();
  ctx.save();
  forma();
  ctx.clip();
  for (const [x, y, r] of bolas) bola(ctx, x - r * 0.16, y - r * 0.2, r * 0.88, base);
  for (const [x, y, r] of bolas) bola(ctx, x - r * 0.3, y - r * 0.36, r * 0.6, luz);
  for (const [x, y, r] of bolas) if (r > 9) bola(ctx, x - r * 0.42, y - r * 0.5, r * 0.27, brillo);
  // Some leaves, in the big ones.
  ctx.beginPath();
  bolas.forEach(([x, y, r], k) => {
    if (r < 14) return;
    for (const j of [0, 1]) {
      const a = azar(k * 7 + j * 3 + r) * TAU,
        d = r * (0.25 + 0.45 * azar(k * 5 + j)),
        px = x + Math.cos(a) * d,
        py = y + Math.sin(a) * d;
      ctx.moveTo(px - 3, py);
      ctx.quadraticCurveTo(px, py + 3.5, px + 3.5, py);
    }
  });
  ctx.strokeStyle = sombra;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function tronco(ctx: Lienzo, h: number, w: number): void {
  ctx.beginPath();
  ctx.moveTo(-w * 1.5, 3);
  ctx.quadraticCurveTo(-w * 0.7, -h * 0.4, -w * 0.8, -h);
  ctx.lineTo(w * 0.8, -h);
  ctx.quadraticCurveTo(w * 0.7, -h * 0.4, w * 1.6, 3);
  ctx.quadraticCurveTo(0, 7, -w * 1.5, 3);
  figura(ctx, '#8a5a3c', 2.3);
  ctx.fillStyle = 'rgba(255, 214, 160, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-w * 1.1, 1);
  ctx.quadraticCurveTo(-w * 0.4, -h * 0.4, -w * 0.55, -h);
  ctx.lineTo(-w * 0.1, -h);
  ctx.quadraticCurveTo(0, -h * 0.4, -w * 0.4, 1);
  ctx.fill();
}

function redondo(ctx: Lienzo, v: number, tonos: Tonos, fruta?: string): void {
  const a = (k: number) => azar(v * 17 + k),
    h = 34 + a(1) * 12;
  tronco(ctx, h + 8, 5.5);
  copa(
    ctx,
    [
      [-22 - a(2) * 5, -h - 14, 18 + a(3) * 4],
      [21 + a(4) * 5, -h - 16, 18 + a(5) * 4],
      [0, -h - 8, 18],
      [-10, -h - 36 - a(6) * 6, 21 + a(7) * 3],
      [13, -h - 38 - a(8) * 5, 18 + a(9) * 4],
    ],
    tonos,
  );
  if (!fruta) return;
  for (const [x, y] of FRUTAS) {
    bola(ctx, x, y - h, 4.6, TINTA);
    bola(ctx, x, y - h, 3.5, fruta);
    bola(ctx, x - 1, y - h - 1.2, 1.1, '#fff1dc');
  }
}
const FRUTAS = [[-24, -8], [-6, -44], [14, -30], [25, -12], [-12, -22], [3, -6]] as const; // prettier-ignore

const alamo: Planta = (ctx, v) => {
  const h = 74 + azar(v) * 22;
  tronco(ctx, 26, 4.2);
  copa(ctx, [[0, -26, 15], [-3, -h * 0.5, 18], [3, -h * 0.72, 15], [0, -h, 10]], VERDES[v % 2]); // prettier-ignore
};

/** The one of the courtyards: its head goes over the roofs, and it has lanterns. */
const grande: Planta = (ctx) => {
  tronco(ctx, 92, 7.5);
  for (const s of [-1, 1]) {
    const rama = [[0, -66], [s * 24, -96]] as const; // prettier-ignore
    cinta(ctx, rama, 10);
    cinta(ctx, rama, 5.5, '#8a5a3c');
  }
  copa(
    ctx,
    [[-36, -102, 24], [36, -104, 24], [0, -96, 22], [-20, -130, 26], [20, -132, 25], [0, -150, 19]], // prettier-ignore
    ROSA,
    2.7,
  );
  for (const [x, y] of [
    [-44, -82],
    [-14, -78],
    [18, -80],
    [46, -84],
  ]) {
    cinta(ctx, [[x, y], [x, y + 9]], 1.4); // prettier-ignore
    ctx.beginPath();
    ctx.roundRect(x - 4, y + 8, 8, 10, 3);
    figura(ctx, '#ffd96a', 1.6);
  }
};

/** Half its width, its foot, its height, and its color in the shade and in the light. */
const PISOS_DEL_PINO = [
  [31, -10, 38, '#265f55', '#37836b'],
  [26, -32, 36, '#2f7360', '#459577'],
  [20, -54, 33, '#37836b', '#5db18a'],
  [13, -76, 26, '#459577', '#83c99c'],
] as const;
const pino: Planta = (ctx, v) => {
  const e = 0.86 + azar(v * 3) * 0.34;
  ctx.scale(e, e);
  ctx.beginPath();
  ctx.rect(-4.5, -16, 9, 19);
  figura(ctx, '#7a4f38', 2.3);
  for (const [w, y, h, color, luz] of PISOS_DEL_PINO) {
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(-w * 0.6, y + 5, -w * 0.34, y + 1);
    ctx.quadraticCurveTo(0, y + 9, w * 0.34, y + 1);
    ctx.quadraticCurveTo(w * 0.6, y + 5, w, y);
    ctx.quadraticCurveTo(w * 0.3, y - h * 0.5, 0, y - h);
    ctx.quadraticCurveTo(-w * 0.3, y - h * 0.5, -w, y);
    ctx.closePath();
    figura(ctx, color, 2.4);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.moveTo(-w - 2, y + 4);
    ctx.lineTo(-w * 0.05, y + 3);
    ctx.quadraticCurveTo(-w * 0.25, y - h * 0.4, 0, y - h - 2);
    ctx.lineTo(-w, y - h);
    ctx.fill();
    ctx.restore();
  }
};
const nevado: Planta = (ctx, v) => {
  pino(ctx, v);
  ctx.fillStyle = '#fdfbff';
  for (const [w, y, h] of [
    [24, -32, 13],
    [18, -55, 12],
    [12, -77, 24],
  ]) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.8, y);
    ctx.quadraticCurveTo(-w * 0.2, y + 5, w * 0.6, y);
    ctx.quadraticCurveTo(w * 0.2, y - h * 0.6, 0, y - h);
    ctx.closePath();
    ctx.fill();
  }
};

const sauce: Planta = (ctx, v) => {
  const a = (k: number) => azar(v * 19 + k),
    [sombra, base, luz, brillo] = VERDES[2],
    ramas = Array.from({ length: 9 }, (_, k): readonly [x: number, w: number, y: number] => {
      const u = (k - 4) / 4;
      return [u * 37, 6.5 + a(k) * 1.6, -26 + Math.abs(u) * 9 + (a(k + 20) - 0.5) * 18];
    });
  const rama = (x: number, w: number, y: number): void => {
    const arriba = -84 + (x / 37) ** 2 * 26;
    ctx.moveTo(x * 0.86 - w, arriba);
    ctx.quadraticCurveTo(x * 1.06 - w, y - 26, x - w * 0.6, y - 4);
    ctx.quadraticCurveTo(x, y + 5, x + w * 0.6, y - 4);
    ctx.quadraticCurveTo(x * 1.06 + w, y - 26, x * 0.86 + w, arriba);
    ctx.closePath();
  };
  const cabeza = (): void => {
    ctx.moveTo(38, -62);
    ctx.ellipse(0, -64, 38, 32, 0, 0, TAU);
    ctx.moveTo(-40, -64);
    ctx.lineTo(-41, -40);
    ctx.quadraticCurveTo(0, -26, 41, -40);
    ctx.lineTo(40, -64);
    ctx.closePath();
  };
  const mancha = (x: number, y: number, rx: number, ry: number, gira = 0): void => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, gira, 0, TAU);
    ctx.fill();
  };
  tronco(ctx, 58, 5.5);
  // Each part on its own: together, the ones that turn the other way would leave holes.
  const partes = [
    cabeza,
    ...ramas.map(
      ([x, w, y]) =>
        () =>
          rama(x, w, y),
    ),
  ];
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  for (const hacer of ['stroke', 'fill'] as const) {
    ctx.fillStyle = sombra;
    for (const parte of partes) {
      ctx.beginPath();
      parte();
      ctx[hacer]();
    }
  }
  ctx.fillStyle = base;
  mancha(-4, -70, 36, 28);
  ctx.beginPath();
  for (const [x, w, y] of ramas) rama(x - 2, w * 0.68, y - 5);
  ctx.fill();
  ctx.fillStyle = luz;
  mancha(-9, -76, 25, 17, -0.2);
  ctx.beginPath();
  ramas.slice(0, 6).forEach(([x, w, y], k) => rama(x - 3, w * 0.36, y - 14 - (k % 2) * 9));
  ctx.fill();
  bola(ctx, -17, -83, 5.5, brillo);
};

export const ARBOLES = {
  manzano: (ctx, v) => redondo(ctx, v, VERDES[v % 3], '#e0364f'),
  redondo: (ctx, v) => redondo(ctx, v, VERDES[(v + 1) % 3]),
  cerezo: (ctx, v) => redondo(ctx, v + 40, ROSA),
  ambar: (ctx, v) => redondo(ctx, v + 60, AMBAR),
  alamo,
  grande,
  pino,
  nevado,
  sauce,
} satisfies Readonly<Record<string, Planta>>;
