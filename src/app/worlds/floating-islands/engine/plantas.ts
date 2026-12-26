/* What grows. Each plant stands on (0, 0); `s` is its seed: no two trees are the same. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import { hash } from './suelo';
import type { Lienzo, NombreDePlanta, Rect } from './tipos';
import { trazo } from './volumen';

const VERDES = ['#3f8a6a', '#5cab7c', '#86ca92', '#b4e3a4'],
  ROSAS = ['#cf6a9c', '#ec94b8', '#ffbdd3', '#ffe2ea'],
  AMBAR = ['#c9772f', '#e89a3f', '#fdc163', '#ffe19a'];
/** Leaves in round heaps: one ink around all, and each heap lighter towards the sun. */
function copa(
  ctx: Lienzo,
  bolas: readonly (readonly number[])[],
  tonos: readonly string[],
  s: number,
): void {
  const masa = (
    e: number,
    dx: number,
    dy: number,
    filtro: (k: number) => boolean = () => true,
  ): void => {
    ctx.beginPath();
    bolas.forEach(([x, y, r], k) => {
      if (!filtro(k)) return;
      const R = r * e,
        cx = x + dx * r,
        cy = y + dy * r,
        n = Math.max(6, Math.round(R / 3.1));
      ctx.moveTo(cx + R * 0.9, cy);
      ctx.arc(cx, cy, R * 0.9, 0, TAU);
      for (let q = 0; q < n; q++) {
        const g = ((q + hash(k, s, 80)) / n) * TAU,
          m = R * (0.24 + 0.1 * hash(k, q, 81));
        ctx.moveTo(cx + Math.cos(g) * R * 0.84 + m, cy + Math.sin(g) * R * 0.84);
        ctx.arc(cx + Math.cos(g) * R * 0.84, cy + Math.sin(g) * R * 0.84, m, 0, TAU);
      }
    });
  };
  ctx.lineJoin = 'round';
  masa(1, 0, 0);
  ctx.lineWidth = 5.4;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = tonos[0];
  ctx.fill();
  masa(0.84, -0.09, -0.12);
  ctx.fillStyle = tonos[1];
  ctx.fill();
  masa(0.56, -0.24, -0.3);
  ctx.fillStyle = tonos[2];
  ctx.fill();
  masa(0.26, -0.36, -0.46, (k) => hash(k, s, 82) > 0.25);
  ctx.fillStyle = tonos[3];
  ctx.fill();
}
function tronco(ctx: Lienzo, alto: number, a: number, b: number, color = '#8a5a3c'): void {
  ctx.beginPath();
  ctx.moveTo(-b - 4, 5);
  ctx.quadraticCurveTo(-a - 1, -4, -a, -alto);
  ctx.lineTo(a, -alto);
  ctx.quadraticCurveTo(a + 1, -4, b + 5, 4);
  ctx.quadraticCurveTo(0, 10, -b - 4, 5);
  ctx.closePath();
  figura(ctx, color);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(60, 25, 50, .28)';
  ctx.fillRect(a * 0.15, -alto, 30, alto + 12);
  ctx.restore();
}
const arbol =
  (tonos: readonly string[], fruta?: string) =>
  (ctx: Lienzo, s: number): void => {
    const e = 0.9 + hash(s, 1, 83) * 0.35;
    ctx.scale(e, e);
    tronco(ctx, 56, 6, 8);
    const b = [
      [-30, -66, 22],
      [28, -68, 23],
      [0, -62, 22],
      [-22, -92, 24],
      [22, -96, 23],
      [0, -112, 22],
      [2, -86, 25],
    ].map(([x, y, r], k) => [
      x + (hash(s, k, 84) - 0.5) * 9,
      y + (hash(s, k, 85) - 0.5) * 9,
      r + (hash(s, k, 86) - 0.5) * 5,
    ]);
    copa(ctx, b, tonos, s);
    if (fruta)
      for (let k = 0; k < 7; k++) {
        const x = (hash(s, k, 87) - 0.5) * 82,
          y = -58 - hash(s, k, 88) * 62;
        if (Math.hypot(x / 48, (y + 86) / 42) > 1) continue;
        bola(ctx, x, y, 5.8, TINTA);
        bola(ctx, x, y, 4.6, fruta);
        bola(ctx, x - 1.4, y - 1.6, 1.3, '#fff');
      }
  };
function pino(ctx: Lienzo, s: number): void {
  const e = 0.82 + hash(s, 1, 83) * 0.42;
  ctx.scale(e, e);
  tronco(ctx, 26, 5, 6, '#7a4f38');
  for (const [w, y, h, a, b, c] of [
    [38, -18, 52, '#256255', '#2f7a66', '#4d9b7c'],
    [32, -48, 48, '#2a6c5c', '#36876e', '#5bab87'],
    [25, -76, 44, '#30786a', '#3f9679', '#70bd93'],
    [17, -102, 38, '#378372', '#4aa584', '#8ad0a2'],
  ] as const) {
    const falda = () => {
      ctx.beginPath();
      ctx.moveTo(0, y - h);
      ctx.quadraticCurveTo(-w * 0.35, y - h * 0.35, -w, y);
      const n = 6;
      for (let k = 0; k < n; k++) {
        const x = -w + ((k + 1) * 2 * w) / n,
          m = -w + ((k + 0.5) * 2 * w) / n,
          q = (u: number) => y + 9 * Math.sqrt(Math.max(0, 1 - (u / w) ** 2));
        ctx.quadraticCurveTo(m, q(m) + 7, x, q(x));
      }
      ctx.quadraticCurveTo(w * 0.35, y - h * 0.35, 0, y - h);
      ctx.closePath();
    };
    falda();
    figura(ctx, b);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(2, y - h);
    ctx.quadraticCurveTo(w * 0.2, y - 10, w * 0.12, y + 18);
    ctx.lineTo(w + 6, y + 18);
    ctx.lineTo(w, y - h);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-2, y - h);
    ctx.quadraticCurveTo(-w * 0.4, y - h * 0.3, -w, y);
    ctx.quadraticCurveTo(-w * 0.6, y + 4, -w * 0.5, y - 1);
    ctx.quadraticCurveTo(-w * 0.2, y - h * 0.4, -2, y - h);
    ctx.fill();
    ctx.restore();
  }
}
function sauce(ctx: Lienzo, s: number): void {
  const e = 0.95 + hash(s, 1, 83) * 0.25;
  ctx.scale(e, e);
  tronco(ctx, 74, 6, 10, '#7d5a44');
  const capa = (
    n: number,
    w: number,
    y: number,
    largo: number,
    color: string,
    ancho: number,
    k0: number,
  ): void => {
    ctx.beginPath();
    ctx.moveTo(-w, y + largo * 0.5);
    ctx.bezierCurveTo(-w - 4, y - 46, -w * 0.5, y - 62, 0, y - 62);
    ctx.bezierCurveTo(w * 0.5, y - 62, w + 4, y - 46, w, y + largo * 0.5);
    for (let k = 0; k < n; k++) {
      const x = w - ((k + 1) * 2 * w) / n,
        m = x + w / n;
      ctx.quadraticCurveTo(
        m + 5,
        y + largo * (0.75 + 0.4 * hash(k, s, k0)),
        m - 1,
        y + largo * (0.8 + 0.4 * hash(k, s, k0)),
      );
      ctx.quadraticCurveTo(
        m - 3,
        y + largo * 0.2,
        x,
        k < n - 1 ? y + largo * 0.12 : y + largo * 0.5,
      );
    }
    ctx.closePath();
    if (ancho) figura(ctx, color, ancho);
    else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  };
  capa(8, 50, -66, 48, '#6d9f55', 2.8, 91);
  capa(6, 40, -72, 34, '#8fc06c', 0, 92);
  ctx.save();
  ctx.translate(-12, 9);
  capa(4, 22, -84, 18, '#b4d987', 0, 93);
  ctx.restore();
}
function arbusto(ctx: Lienzo, s: number): void {
  const e = 0.85 + hash(s, 1, 83) * 0.5;
  ctx.scale(e, e);
  copa(
    ctx,
    [
      [-17, -11, 13],
      [17, -11, 12],
      [0, -18, 16],
      [1, -8, 13],
    ],
    VERDES,
    s,
  );
  const c = [null, '#ffffff', '#ff8fbd', '#ffd25e'][s % 4];
  if (c)
    for (let k = 0; k < 7; k++) {
      const x = -20 + k * 6.6,
        y = -10 - 15 * Math.sin(((k + 0.6) / 7.2) * Math.PI) + (k % 2) * 7;
      bola(ctx, x, y, 3.6, c);
      bola(ctx, x, y, 1.4, '#e98a3a');
    }
}
function flores(ctx: Lienzo, s: number): void {
  const c = ['#ff8fbd', '#ffd25e', '#ffffff', '#c9a8f2', '#ff8f7a'][s % 5];
  for (let k = 0; k < 5; k++) {
    const x = -16 + k * 8 + (hash(s, k, 94) - 0.5) * 5,
      y = (k % 2) * 5,
      h = 17 + hash(s, k, 95) * 14;
    trazo(ctx, '#3f8f6d', 2.6, () => {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 3, y - h / 2, x, y - h);
    });
    ctx.fillStyle = '#5fae84';
    ctx.beginPath();
    ctx.ellipse(x + 4, y - h * 0.4, 5, 2.3, -0.6, 0, TAU);
    ctx.fill();
    for (let a = 0; a < 5; a++)
      bola(ctx, x + Math.cos(a * 1.257) * 4.6, y - h + Math.sin(a * 1.257) * 4.2, 3.7, c);
    bola(ctx, x, y - h, 3, c === '#ffd25e' ? '#e07a2f' : '#ffb52e');
  }
}
function helecho(ctx: Lienzo, s: number): void {
  for (let k = 0; k < 9; k++) {
    const g = -Math.PI * (0.08 + 0.84 * (k / 8)),
      l = 24 + hash(s, k, 96) * 16,
      x = Math.cos(g) * l,
      y = Math.sin(g) * l * 0.75;
    ctx.fillStyle = ['#3f8a6a', '#5cab7c', '#86ca92'][k % 3];
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.quadraticCurveTo(x * 0.5 - 3, y * 1.25, x, y * 0.72);
    ctx.quadraticCurveTo(x * 0.55 + 4, y * 0.75, 2, 0);
    ctx.fill();
  }
  for (const [x, y] of [
    [-8, -20],
    [9, -23],
    [1, -31],
  ]) {
    bola(ctx, x, y, 4.4, '#ffd37a');
    bola(ctx, x, y, 1.8, '#d9603f');
  }
}
const CANAS = [
  [-7, 34],
  [1, 46],
  [9, 30],
];
function junco(ctx: Lienzo, s: number): void {
  ctx.transform(1, 0, Math.sin(s) * 0.12, 1, 0, 0);
  for (const [x, h] of CANAS) {
    trazo(ctx, '#3f8f6d', 2.6, () => {
      ctx.moveTo(x, 6);
      ctx.quadraticCurveTo(x, -h / 2, x * 1.5, -h);
    });
    trazo(ctx, '#7a4a2e', 6, () => {
      ctx.moveTo(x * 1.42, -h * 0.72);
      ctx.lineTo(x * 1.5, -h * 0.96);
    });
  }
}
function nenufar(ctx: Lienzo, s: number): void {
  ctx.scale(1.35, 1.35);
  ctx.translate(0, Math.sin(s) * 1.2);
  ctx.fillStyle = '#4fa27a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 4, 0, 0.3, TAU - 0.1);
  ctx.lineTo(0, 0);
  ctx.fill();
  if (azar(s * 3.7) < 0.3) return;
  ctx.fillStyle = '#ff9fcf';
  for (const x of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.ellipse(x, -5, 2.6, 5, x * 0.09, 0, TAU);
    ctx.fill();
  }
}

/** How it is drawn, the box of its picture, and its shadow on the ground. */
interface DibujoDePlanta {
  readonly d: (ctx: Lienzo, s: number) => void;
  readonly caja: Rect;
  readonly sombra: readonly [rx: number, ry: number] | null;
}
export const PLANTAS: Record<NombreDePlanta, DibujoDePlanta> = {
  manzano: { d: arbol(VERDES, '#e0364f'), sombra: [52, 19], caja: [-80, -180, 80, 24] },
  cerezo: { d: arbol(ROSAS), sombra: [52, 19], caja: [-80, -180, 80, 24] },
  ambar: { d: arbol(AMBAR), sombra: [52, 19], caja: [-80, -180, 80, 24] },
  pino: { d: pino, sombra: [40, 14], caja: [-60, -190, 60, 24] },
  sauce: { d: sauce, sombra: [54, 19], caja: [-80, -180, 80, 24] },
  arbusto: { d: arbusto, sombra: [31, 11], caja: [-50, -60, 50, 18] },
  flores: { d: flores, sombra: [20, 6], caja: [-34, -46, 34, 14] },
  helecho: { d: helecho, sombra: [24, 8], caja: [-46, -50, 46, 12] },
  junco: { d: junco, sombra: [13, 5], caja: [-24, -58, 28, 14] },
  nenufar: { d: nenufar, sombra: null, caja: [-26, -22, 26, 12] },
};
