/* The roofs. `abierto` is how far they have unfolded. */
import { TAU, figura } from '../../../drawings/pincel';
import type { EnCaja } from './dibujo-casa';
import { cara, relleno } from './dibujo-cosas';
import type { Estilo, Lienzo } from './tipos';

interface Techo {
  readonly ancho: number;
  /** Half of its width. */
  readonly h: number;
  readonly d: number;
  /** Where the walls end. */
  readonly W: number;
  readonly lado: number;
  readonly abierto: number;
}
type P = readonly [number, number];
const entre = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const TECHOS: Readonly<Record<Estilo, (ctx: Lienzo, q: EnCaja, t: Techo) => void>> = {
  gema,
  hongo,
  taller,
};

/** Cut like a gem: four sides and a flat top. */
function gema(ctx: Lienzo, q: EnCaja, { ancho, h, d, W, lado, abierto }: Techo): void {
  const o = 13,
    alto = W + (44 + ancho * 0.17) * abierto,
    m = ancho * 0.24,
    e = [q(-h - o, -o, W), q(h + o, -o, W), q(h + o, d + o, W), q(-h - o, d + o, W)],
    t = [q(-m, d * 0.34, alto), q(m, d * 0.34, alto), q(m, d * 0.72, alto), q(-m, d * 0.72, alto)],
    baja = ([x, y]: P): P => [x, y + 5];
  cara(ctx, '#8f0d52', 2.6, e[2], e[3], t[3], t[2]);
  cara(ctx, '#d4026a', 2.6, e[0], e[3], t[3], t[0]);
  cara(ctx, '#ff8fcb', 2.6, ...t);
  cara(ctx, '#7d0a4b', 2.6, e[1], e[2], baja(e[2]), baja(e[1]));
  cara(ctx, '#ffd3e8', 2.6, e[0], e[1], baja(e[1]), baja(e[0]));
  const [claro, oscuro] = lado > 0 ? ['#c20562', '#a00352'] : ['#ff5cb4', '#f0167f'];
  cara(ctx, claro, 2.6, e[1], e[2], t[2], t[1]);
  relleno(ctx, oscuro, entre(e[1], e[2], 0.5), e[2], t[2]);
  cara(ctx, '#f637a8', 2.6, e[0], e[1], t[1], t[0]);
  // The facets of its front.
  const a = entre(e[0], e[1], 0.24),
    b = entre(e[0], e[1], 0.74);
  relleno(ctx, '#e0107a', e[0], a, t[0]);
  relleno(ctx, '#ff63bd', t[0], a, entre(e[0], e[1], 0.4), entre(t[0], t[1], 0.45));
  relleno(ctx, '#e90464', t[1], b, e[1]);
  ctx.strokeStyle = 'rgba(255, 235, 245, .8)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...t[0]);
  ctx.lineTo(...t[1]);
  ctx.lineTo(...e[1]);
  ctx.stroke();
}

/** Where each spot is, in parts of the roof, and its radius. */
const LUNARES = [
  [-0.56, 0.2, 12],
  [-0.12, 0.52, 14],
  [0.42, 0.26, 12],
  [0.74, 0, 8],
  [-0.16, 0, 10],
  [-0.8, -0.04, 7],
  [0.24, 0.72, 7],
] as const;
function hongo(ctx: Lienzo, q: EnCaja, { ancho, d, W, abierto }: Techo): void {
  const [x, y] = q(0, d / 2, W),
    rx = ancho * 0.5 + 38,
    ry = rx * 0.4,
    alto = (76 + ancho * 0.24) * abierto,
    cima = y - alto * 0.88;
  const forma = (dy = 0): void => {
    const s = y + dy;
    ctx.beginPath();
    ctx.moveTo(x - rx, s);
    ctx.bezierCurveTo(x - rx, s - alto * 1.18, x + rx, s - alto * 1.18, x + rx, s);
    ctx.ellipse(x, s, rx, ry, 0, 0, Math.PI);
    ctx.closePath();
  };
  forma(5);
  figura(ctx, '#ffe3cf');
  forma();
  figura(ctx, '#d9603f');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ea845f';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.36, y - alto * 0.42, rx * 0.62, alto * 0.42, -0.35, 0, TAU);
  ctx.fill();
  // Its folds, like those of a paper umbrella.
  ctx.strokeStyle = 'rgba(110, 30, 40, .3)';
  ctx.lineWidth = 1.8;
  for (const m of [-0.62, -0.22, 0.22, 0.62]) {
    const [bx, by] = [x + rx * m, y + ry * Math.sqrt(1 - m * m)];
    ctx.beginPath();
    ctx.moveTo(x, cima);
    ctx.quadraticCurveTo(x + rx * m * 1.15, y - alto * 0.55, bx, by);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(66, 20, 80, .16)';
  ctx.beginPath();
  ctx.moveTo(x, cima);
  ctx.quadraticCurveTo(x + rx * 0.25, y - alto * 0.55, x + rx * 0.22, y + ry);
  ctx.lineTo(x + rx * 1.2, y + ry);
  ctx.lineTo(x + rx * 1.2, cima - 9);
  ctx.closePath();
  ctx.fill();
  for (const [m, n, r] of LUNARES)
    for (const [corre, color] of [
      [0, 'rgba(66, 20, 50, .22)'],
      [1, '#fff1dc'],
    ] as const) {
      const [cx, cy] = [x + rx * m - 1.2 * corre, y - alto * n - 1.6 * corre];
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.74, 0, 0, TAU);
      ctx.fillStyle = color;
      ctx.fill();
    }
  ctx.restore();
}

/** Flat, with a skylight, so that the roof is a place too, and an awning on the two sides that are seen. */
function taller(ctx: Lienzo, q: EnCaja, { ancho, h, d, W, lado, abierto }: Techo): void {
  const y = W + 9,
    a = h + 5,
    b = d + 5;
  cara(ctx, '#bfded4', 2.4, q(-a, -5, y), q(a, -5, y), q(a, b, y), q(-a, b, y));
  const [u, v] = [h - 6, d - 6];
  relleno(ctx, '#dff1ea', q(-u, 5, y), q(u, 5, y), q(u, v, y), q(-u, v, y));
  const [i, j, k, l] = [h * 0.12, h * 0.62, d * 0.28, d * 0.72];
  cara(ctx, '#ffd96a', 2, q(i, k, y), q(j, k, y), q(j, l, y), q(i, l, y));

  const sale = 24 * abierto,
    cae = 27 * abierto,
    tiras = Math.max(5, Math.round(ancho / 21) | 1),
    alSol: Tiras = ['#4fb39c', '#fdf6ea'],
    enSombra: Tiras = ['#37897c', '#d9cfd6'];
  toldo(ctx, [-5, b], 3, lado > 0 ? enSombra : alSol, (v, f) => q(a + sale * f, v, y - cae * f));
  toldo(ctx, [-a, a], tiras, alSol, (u, f) => q(u, -5 - sale * f, y - cae * f));
}
type Tiras = readonly [string, string];
/** An awning of n strips. `en` is a place of it: how far along, and how far out. */
function toldo(
  ctx: Lienzo,
  [desde, hasta]: P,
  n: number,
  colores: Tiras,
  en: (u: number, f: number) => P,
): void {
  for (let k = 0; k < n; k++) {
    const u = desde + ((hasta - desde) * k) / n,
      v = desde + ((hasta - desde) * (k + 1)) / n,
      c = en(v, 1),
      d = en(u, 1);
    ctx.beginPath();
    ctx.moveTo(...en(u, 0));
    ctx.lineTo(...en(v, 0));
    ctx.lineTo(...c);
    ctx.quadraticCurveTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 13, ...d);
    ctx.closePath();
    figura(ctx, colores[k % 2], 2.2);
  }
}
