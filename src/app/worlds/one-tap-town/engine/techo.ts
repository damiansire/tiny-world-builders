/*
 * What all the roofs share. Each piece draws only its own part of a roof that goes on in the next one. For the
 * two parts to meet, a point that both have must be at the same height for both: it only depends on who shares it.
 */
import { LADOS, ver } from './mapa';
import { punto, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { cara, giro, normal, sombrea, tintar, type Linea } from './trazos';

/** A point of a roof: where it is, and where it is seen. */
export interface Nudo {
  readonly x: number;
  readonly y: number;
  readonly h: number;
  readonly p: Punto;
}
export const nudo = (x: number, y: number, h: number): Nudo => ({ x, y, h, p: ver(x, y, h) });
export const entreNudos = (a: Nudo, b: Nudo, t: number): Nudo =>
  nudo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.h + (b.h - a.h) * t);

/** Each corner of a piece, in the measures of `punto`. */
export const ESQUINAS: readonly Punto[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
/** The sides where the roof does not come down: it goes on there, or it dies against a taller wall. */
export const abiertos = (d: Dibujo): readonly boolean[] => d.techo.map((t) => t === 1 || t === 2);

/** Nine patches: the middle one is flat, the ones around come down to where nobody goes on. */
export function malla(c: Celda, d: Dibujo, s: number, alto: number, h0: number): Nudo[][] {
  const lado = abiertos(d),
    cortes = [0, s, 1 - s, 1],
    borde = 0.015;
  const altoEn = (enU: number, enV: number): number => {
    if (enU >= 0 && enV >= 0) {
      const k = ESQUINAS.findIndex(
        ([u, v]) => u === (enU === 1 ? 1 : 0) && v === (enV === 2 ? 1 : 0),
      );
      return d.rincones[k] ? alto : 0;
    }
    const k = Math.max(enU, enV);
    return k < 0 || lado[k] ? alto : 0;
  };
  return cortes.map((v, j) =>
    cortes.map((u, i) => {
      // The side of the piece where this point is, or -1.
      const enU = i === 0 ? 3 : i === 3 ? 1 : -1,
        enV = j === 0 ? 0 : j === 3 ? 2 : -1,
        h = altoEn(enU, enV),
        uu = enU >= 0 && !lado[enU] ? (i ? 1 - borde : borde) : u,
        vv = enV >= 0 && !lado[enV] ? (j ? 1 - borde : borde) : v;
      let [x, y] = punto(c, uu, vv);
      // In the elbow between two taller walls the corner stays behind them.
      if (enU >= 0 && enV >= 0 && !h && lado[enU] && lado[enV])
        if (d.techo[enU] === 2 || d.techo[enV] === 2) {
          x += (c.x - x) * 0.3;
          y += (c.y - y) * 0.3;
        }
      return nudo(x, y, h0 + h);
    }),
  );
}

/** The strip under the edge of the roof, on the sides that look at us. */
export function alero(ctx: Lienzo, c: Celda, d: Dibujo, h0: number, color: string): void {
  const lado = abiertos(d),
    alto = 6,
    b = 0.015;
  const en = ([u, v]: Punto): Punto =>
    punto(
      c,
      u ? (lado[1] ? 1 : 1 - b) : lado[3] ? 0 : b,
      v ? (lado[2] ? 1 : 1 - b) : lado[0] ? 0 : b,
    );
  for (const k of [...c.frentes].reverse()) {
    if (lado[k]) continue;
    const p = en(ESQUINAS[k]),
      q = en(ESQUINAS[(k + 1) % 4]),
      antes = lado[(k + 3) % 4],
      sigue = lado[(k + 1) % 4],
      [P0, P1] = [ver(...p, h0), ver(...p, h0 - alto)],
      [Q0, Q1] = [ver(...q, h0), ver(...q, h0 - alto)];
    const lineas: Linea[] = [[P1, Q1, antes || sigue]];
    if (!antes) lineas.push([P0, P1]);
    if (!sigue) lineas.push([Q0, Q1]);
    tintar(ctx, lineas, 4.4);
    cara(ctx, [P0, Q0, Q1, P1], sombrea(color, normal(p, q)[0], 0.35));
  }
}

type Eje = readonly [number, number, number];
const LUZ = unitario([-0.5, 0.42, 0.76]);
function unitario(v: Eje): Eje {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
/** How much light a face gets: 1 when it looks straight at it. */
export function brillo(p: Nudo, q: Nudo, r: Nudo): number {
  const a = [q.x - p.x, q.y - p.y, q.h - p.h],
    b = [r.x - p.x, r.y - p.y, r.h - p.h],
    n = unitario([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  return (n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2]) * Math.sign(n[2] || 1);
}
export const deFrente = (a: Nudo, b: Nudo, c: Nudo): boolean => giro(a.p, b.p, c.p) > 0.4;

/** If a point is on some side where the roof goes on. */
export function enLoAbierto(c: Celda, lado: readonly boolean[], hasta = 0.6) {
  return ({ x, y }: Nudo): number =>
    LADOS.reduce((en: number, k) => {
      const a = c.q[k],
        b = c.q[(k + 1) % 4],
        lejos = Math.abs(giro(a, b, [x, y])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      return lado[k] && lejos < hasta ? en | (1 << k) : en;
    }, 0);
}
