/* The strokes that every drawing of the town shares: ink, faces in the light or in the shade, and blocks. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import { ver } from './mapa';
import type { Lienzo, Punto } from './tipos';

/** From color `a` to color `b`, both as `#rrggbb`. So is what it gives: it can be mixed again. */
export function mezcla(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16),
    y = parseInt(b.slice(1), 16);
  const canal = (s: number): number => {
    const p = (x >> s) & 255;
    return Math.round(p + (((y >> s) & 255) - p) * t) << s;
  };
  return `#${((1 << 24) | canal(16) | canal(8) | canal(0)).toString(16).slice(1)}`;
}
/** The light comes from the left and from the front: what looks right (`nx`) is in the shade, which is lilac. */
export const sombrea = (color: string, nx: number, cuanto = 0.5): string =>
  mezcla(color, '#7a5c9c', limitar((nx + 0.3) / 1.3, 0, 1) * cuanto);

/** Where the wall from `p` to `q` looks. */
export function normal(p: Punto, q: Punto): Punto {
  const x = q[1] - p[1],
    y = p[0] - q[0],
    l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
/** How much `c` is at one side of the line from `a` to `b`. More than 0: that face looks at us. */
export const giro = (a: Punto, b: Punto, c: Punto): number =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Twice the area of a closed line, positive when it turns as the pieces do. */
const area = (q: readonly Punto[]): number =>
  q.reduce((s, p, i) => {
    const z = q[(i + 1) % q.length];
    return s + p[0] * z[1] - z[0] * p[1];
  }, 0);
/** Everything turns the same way: together in one path, what overlaps leaves no holes. */
export const alDerecho = (q: readonly Punto[]): readonly Punto[] =>
  area(q) < 0 ? [...q].reverse() : q;
export const entre = (a: Punto, b: Punto, t: number): Punto => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

export function cinta(
  ctx: Lienzo,
  puntos: readonly Punto[],
  ancho = 2.2,
  color: string = TINTA,
): void {
  ctx.beginPath();
  for (const p of puntos) ctx.lineTo(...p);
  ctx.lineWidth = ancho;
  ctx.strokeStyle = color;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke();
}
/** A face. The line of its own color closes the hair of light between two of them. */
export function cara(
  ctx: Lienzo,
  puntos: readonly Punto[],
  color: string,
  borde: string | null = color,
  ancho = 0.9,
): void {
  ctx.beginPath();
  for (const p of puntos) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (!borde) return;
  ctx.lineWidth = ancho;
  ctx.strokeStyle = borde;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
/** A line of ink. `corta`: it goes on in the next piece. */
export type Linea = readonly [de: Punto, a: Punto, corta?: boolean];
/** Ink that stops flat where the next piece goes on: a round end would leave a mark on it. */
export function tintar(ctx: Lienzo, lineas: readonly Linea[], ancho: number): void {
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = ancho;
  ctx.lineJoin = 'round';
  for (const plana of [true, false]) {
    ctx.beginPath();
    for (const [p, q, corta] of lineas)
      if (!!corta === plana) {
        ctx.moveTo(...p);
        ctx.lineTo(...q);
      }
    ctx.lineCap = plana ? 'butt' : 'round';
    ctx.stroke();
  }
}

/** A block that stands on the ground, from height `h0` to `h1`: its top and the walls that look at us. */
export function prisma(
  ctx: Lienzo,
  planta: readonly Punto[],
  [h0, h1]: readonly [number, number],
  [arriba, pared]: readonly [string, string],
  tinta = 2,
): void {
  const n = planta.length,
    alto = planta.map((p) => ver(...p, h1)),
    bajo = planta.map((p) => ver(...p, h0)),
    vistos = planta.map((_, k) => k).filter((k) => planta[k][0] - planta[(k + 1) % n][0] > 0.01);
  if (tinta) {
    ctx.beginPath();
    for (const p of alto) ctx.lineTo(...p);
    ctx.closePath();
    for (const k of vistos) {
      const j = (k + 1) % n;
      ctx.moveTo(...alto[k]);
      for (const p of [bajo[k], bajo[j], alto[j]]) ctx.lineTo(...p);
    }
    ctx.lineWidth = tinta * 2;
    ctx.strokeStyle = TINTA;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  for (const k of vistos) {
    const j = (k + 1) % n,
      tono = sombrea(pared, normal(planta[k], planta[j])[0]);
    cara(ctx, [alto[k], bajo[k], bajo[j], alto[j]], tono);
  }
  if (tinta)
    for (const k of vistos) {
      if (vistos.includes((k + n - 1) % n)) cinta(ctx, [alto[k], bajo[k]], tinta * 0.6);
      cinta(ctx, [alto[k], alto[(k + 1) % n]], tinta * 0.6);
    }
  cara(ctx, alto, arriba);
}
export const cuadrado = (x: number, y: number, a: number, b = a): Punto[] => [
  [x - a, y - b],
  [x + a, y - b],
  [x + a, y + b],
  [x - a, y + b],
];
export const redondo = (x: number, y: number, r: number, n = 14): Punto[] =>
  Array.from({ length: n }, (_, k) => [
    x + Math.cos((k / n) * TAU) * r,
    y + Math.sin((k / n) * TAU) * r,
  ]);
