/* The steps of the land: the cut, the grass that hangs over it, the light on its edge and the sand at the shore. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Lazo } from './contorno';
import type { Caja } from './suelo';
import { altura, ver } from './mapa';
import type { Lienzo, Punto } from './tipos';
import { cara, mezcla, sombrea } from './trazos';

/** For each level: the color of its top, and of its cut. */
export const ARRIBA = ['', '#a9c8a4', '#b4cf9d', '#c0d59a', '#cddaa6', '#f6f3f8'],
  CORTE = ['', '#c99f74', '#c99f74', '#b9a4b4', '#b3a3bf', '#b3a3bf'];
export const NIEVE = 5;
/** The shade is always this color: two of them are painted together, or their edge would be seen. */
export const SOMBRA = 'rgba(58, 50, 118, 0.27)';
/** Where the shadow of something that high ends: to the right and a little to the back. */
export const cae = (alto: number): Punto => [alto * 0.72, -alto * 0.13];

/** Adds the outlines to the path that is open, moved by (dx, dy). */
export function trazar(ctx: Lienzo, lazos: readonly Lazo[], h: number, dx = 0, dy = 0): void {
  for (const l of lazos) {
    l.forEach((p, k) => {
      const q = ver(p.x + dx, p.y + dy, h);
      if (k) ctx.lineTo(...q);
      else ctx.moveTo(...q);
    });
    ctx.closePath();
  }
}
export function enElPiso(ctx: Lienzo, lazos: readonly Lazo[], h: number): void {
  ctx.beginPath();
  trazar(ctx, lazos, h);
}
export function sombraDeTierra(ctx: Lienzo, lazos: readonly Lazo[], h: number, alto: number): void {
  const [dx, dy] = cae(alto);
  ctx.beginPath();
  for (const t of [0.25, 0.5, 0.75, 1]) trazar(ctx, lazos, h, dx * t, dy * t);
  ctx.fillStyle = SOMBRA;
  ctx.fill();
}

type Orilla = readonly [p: Lazo[number], q: Lazo[number]];
/** Each side of the outline with the next one. */
const lados = (l: Lazo): Orilla[] => l.map((p, k) => [p, l[(k + 1) % l.length]]);

/** Can that side be seen in the box? `baja`: how far below it goes on. */
function toca({ x, y, w, h }: Caja, [p, q]: Orilla, alto: number, baja: number): boolean {
  if (Math.min(p.x, q.x) > x + w + 14 || Math.max(p.x, q.x) < x - 14) return false;
  const a = ver(p.x, p.y, alto)[1],
    b = ver(q.x, q.y, alto)[1];
  return Math.min(a, b) < y + h + 14 && Math.max(a, b) + baja > y - 14;
}

/**
 * A point of that side every so many units, with its number. They come from where the side is, and are not counted
 * along the outline: a change in one place would move the ones of the other side of the town.
 */
function cada(paso: number, [p, q]: Orilla, corre = 0): [i: number, x: number, y: number][] {
  const out: [number, number, number][] = [];
  for (let i = Math.floor((p.x - corre) / paso); i * paso + corre > q.x; i--) {
    const x = i * paso + corre;
    out.push([i, x, p.y + ((q.y - p.y) * (p.x - x)) / (p.x - q.x)]);
  }
  return out;
}

/** The land of level `n`, from the ground below: only the sides that look at us. */
export function acantilado(ctx: Lienzo, lazos: readonly Lazo[], n: number, caja: Caja): void {
  const h = altura(n),
    abajo = altura(n - 1),
    vistos = lazos
      .flatMap(lados)
      .filter((o) => o[0].x - o[1].x > 0.02 && toca(caja, o, h, h - abajo));
  enElPiso(ctx, lazos, h);
  for (const [p, q] of vistos) {
    ctx.moveTo(...ver(p.x, p.y, h));
    ctx.lineTo(...ver(p.x, p.y, abajo));
    ctx.lineTo(...ver(q.x, q.y, abajo));
    ctx.lineTo(...ver(q.x, q.y, h));
  }
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  const franja = (h1: number, h0: number, color: string): void => {
    for (const [p, q] of vistos) {
      const nx = (q.y - p.y) / (Math.hypot(q.x - p.x, q.y - p.y) || 1),
        tono = sombrea(color, nx, 0.55);
      cara(
        ctx,
        [ver(p.x, p.y, h1), ver(p.x, p.y, h0), ver(q.x, q.y, h0), ver(q.x, q.y, h1)],
        tono,
        tono,
        1,
      );
    }
  };
  franja(h, abajo, CORTE[n]);
  if (n === 1) return;
  franja(h - 19, h - 23, mezcla(CORTE[n], '#7a4f58', 0.3));
  franja(abajo + 5, abajo, mezcla(CORTE[n], '#7a4f58', 0.36));
  for (const [i, x, y] of vistos.flatMap((o) => cada(26, o))) {
    const k = azar(i * 3.7 + n),
      [sx, sy] = ver(x, y, h - 13 - k * 13);
    ctx.fillStyle = mezcla(CORTE[n], k < 0.5 ? '#fff1dc' : '#6a4a6c', 0.32);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 4 + k * 4, 2.6 + k * 2, 0, 0, TAU);
    ctx.fill();
  }
}

/** The light on the edge that looks at us. */
export function filoDeLuz(ctx: Lienzo, lazos: readonly Lazo[], n: number): void {
  const h = altura(n);
  ctx.beginPath();
  for (const l of lazos) {
    let sigue = false;
    for (const [p, q] of lados(l)) {
      const deFrente = q.x < p.x + 0.5;
      if (deFrente && !sigue) ctx.moveTo(...ver(p.x, p.y, h));
      if (deFrente) ctx.lineTo(...ver(q.x, q.y, h));
      sigue = deFrente;
    }
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = n === NIEVE ? '#ffffff' : mezcla(ARRIBA[n], '#f4f6c4', 0.62);
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The grass hangs over the cut: a dark row, and a light one over it. */
export function flecos(ctx: Lienzo, lazos: readonly Lazo[], n: number, caja: Caja): void {
  const tono = (cuanto: number) => (n === NIEVE ? '#ffffff' : mezcla(ARRIBA[n], '#3f8f6d', cuanto));
  // It is measured on the screen: on a side that goes nearly straight up there is no fringe.
  const cuelgan = lazos
    .flatMap(lados)
    .filter(
      (o) =>
        o[0].x - o[1].x > 0.3 * Math.hypot(o[0].x - o[1].x, o[1].y - o[0].y) &&
        toca(caja, o, altura(n), 17),
    );
  for (const [color, corre, largo] of [
    [tono(0.5), 0, 1],
    [tono(0.18), 4, 0.55],
  ] as const) {
    ctx.beginPath();
    for (const [i, x, y] of cuelgan.flatMap((o) => cada(9.5, o, corre))) {
      const a = azar(i * 5.3 + n + corre),
        [sx, sy] = ver(x, y, altura(n));
      mechon(ctx, sx, sy, 4.5 + a * 3.5, (n === 1 ? 5 + a * 6 : 6 + a * 11) * largo);
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
}
function mechon(ctx: Lienzo, x: number, y: number, w: number, baja: number): void {
  ctx.moveTo(x - w, y - 1);
  ctx.quadraticCurveTo(x - w * 0.6, y + baja, x, y + baja);
  ctx.quadraticCurveTo(x + w * 0.6, y + baja, x + w, y - 1);
  ctx.closePath();
}

/** Sand along the water, and none where the planet ends. */
export function arena(ctx: Lienzo, lazos: readonly Lazo[], h: number): void {
  ctx.beginPath();
  for (const l of lazos) {
    let sigue = false;
    for (const [p, q] of lados(l)) {
      if (!p.alVacio) {
        if (!sigue) ctx.moveTo(...ver(p.x, p.y, h));
        ctx.lineTo(...ver(q.x, q.y, h));
      }
      sigue = !p.alVacio;
    }
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [ancho, color] of [
    [40, '#d9c68f'],
    [31, '#eedfb3'],
  ] as const) {
    ctx.lineWidth = ancho;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}
