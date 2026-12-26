/* The small things that make a wall belong to somebody: flowers, ivy, a lantern, pots, barrels and crates. */
import { azar } from '../../../../drawings/azar';
import { P, type Punto } from '../iso';
import { copa, type Lobulo } from './copa';
import {
  CREMA,
  FLORES,
  TAU,
  VERDE_AGUA,
  bola,
  cara,
  linea,
  pintar,
  placa,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { cilindro, type Pared } from './volumen';

interface OpcionesDeMata {
  readonly ancho: number;
  readonly alto: number;
  readonly semilla: number;
  readonly flores?: readonly string[];
  /** How much the wall that it grows against goes down. */
  readonly pendiente?: number;
}
/** Plants in a row: what grows in a window box, or against a wall. */
export function mata(
  c: Lienzo,
  [x, y]: Punto,
  { ancho, alto, semilla: s, flores = [FLORES[0]], pendiente = 0 }: OpcionesDeMata,
): void {
  const n = Math.max(2, Math.round(ancho / 6));
  copa(
    c,
    Array.from({ length: n }, (_, k): Lobulo => {
      const u = ((k + 0.5) / n - 0.5) * ancho;
      return [
        x + u,
        y + u * pendiente - alto * (0.4 + 0.3 * azar(s + k)),
        alto * (0.42 + 0.16 * azar(s + k * 3)),
      ];
    }),
    ['#3c8a63', '#5fb07c', '#93d18f', '#c9eaa4'],
    s,
    { tinta: 1.3, bultos: 5 },
  );
  for (let k = 0; k < n * 1.6; k++) {
    const u = (azar(s + k * 7.7) - 0.5) * ancho,
      fx = x + u * 1.05,
      fy = y + u * pendiente - alto * (0.25 + 0.75 * azar(s + k * 2.9));
    bola(c, fx, fy, 2.3, flores[k % flores.length], 0.7);
    bola(c, fx - 0.5, fy - 0.5, 0.9, '#fff6d8');
  }
}

/** Ivy that climbs a wall from its foot. */
export function hiedra(
  c: Lienzo,
  f: Pared,
  u: number,
  { ancho, alto, semilla: s, flores }: OpcionesDeMata,
): void {
  const hojas = Array.from({ length: Math.ceil((alto * ancho) / 26) }, (_, k) => {
    const v = azar(s + k * 1.7),
      h = v * v * 0.4 + v * 0.6,
      w = ancho * (1 - h * 0.55);
    return {
      h,
      en: f.p(u + (azar(s + k * 4.1) - 0.5) * w + Math.sin(h * 7 + s) * 4, h * alto, 1.5),
      r: 2.6 + 2.2 * azar(s + k * 9.3),
    };
  }).sort((a, b) => a.h - b.h);
  c.beginPath();
  for (const { en, r } of hojas) {
    c.moveTo(en[0] + r, en[1]);
    c.arc(...en, r, 0, TAU);
  }
  trazo(c, 2.6);
  hojas.forEach(({ en, r }, k) => bola(c, ...en, r, f.tono(k % 3 ? '#4f9f6f' : '#3f8a62', 0.2)));
  hojas.forEach(({ en: [x, y], r }, k) => {
    if (k % 2) bola(c, x - 0.9, y - 1, r * 0.5, f.tono('#8fcf8c', 0.16));
  });
  hojas.forEach(({ en }, k) => {
    if (flores && k % 6 === 2) bola(c, ...en, 2.1, flores[0], 0.7);
  });
}

/** A lantern on a bracket: it is always lit. */
export function farol(c: Lienzo, f: Pared, u: number, z: number): void {
  const [x, y] = f.p(u, z, 7),
    hierro = '#5b4152';
  linea(c, [f.p(u, z + 5, 0), f.p(u, z + 5, 7)], 2.4);
  bola(c, x, y + 2, 7.5, 'rgba(255,217,106,.28)');
  placa(c, [x - 3.2, y - 2, 6.4, 8.4], 1.2, '#ffe48f', { tinta: 0.9 });
  placa(c, [x - 4.2, y - 4, 8.4, 2.6], 1, hierro, { tinta: 0.4 });
  placa(c, [x - 3.6, y + 6, 7.2, 1.8], 0.8, hierro, { tinta: 0.4 });
}

/** The awning of a shop, with its scalloped edge. */
export function toldo(
  c: Lienzo,
  f: Pared,
  [u0, u1]: readonly [number, number],
  { z, sale, cae }: { readonly z: number; readonly sale: number; readonly cae: number },
): void {
  const n = Math.max(4, Math.round((u1 - u0) / 9)),
    w = (u1 - u0) / n,
    arriba = (k: number): Punto => f.p(u0 + k * w, z, 0),
    abajo = (k: number): Punto => f.p(u0 + k * w, z - cae, sale);
  /** The wave that hangs between two points of the edge. */
  const onda = (k: number): void => {
    const p = abajo(k),
      q = abajo(k + 1);
    c.bezierCurveTo(p[0], p[1] + 9, q[0], q[1] + 9, ...q);
  };
  c.beginPath();
  c.moveTo(...arriba(0));
  c.lineTo(...abajo(0));
  for (let k = 0; k < n; k++) onda(k);
  c.lineTo(...arriba(n));
  c.closePath();
  trazo(c, 4);
  for (let k = 0; k < n; k++) {
    const color = f.tono(k % 2 ? '#fdf6ea' : VERDE_AGUA, 0.16);
    cara(c, [arriba(k), arriba(k + 1), abajo(k + 1), abajo(k)], color);
    c.beginPath();
    c.moveTo(...abajo(k));
    onda(k);
    c.closePath();
    pintar(c, sombra(color, 0.16));
    linea(c, [arriba(k + 1), abajo(k + 1)], 0.9, sombra(color, 0.35));
  }
  linea(c, [abajo(0), abajo(n)], 1.1, 'rgba(255,255,255,.65)');
}

/** A crate full of something, against a wall. */
export function cajon(
  c: Lienzo,
  f: Pared,
  u: number,
  {
    ancho: w,
    alto: h,
    fruta,
  }: { readonly ancho: number; readonly alto: number; readonly fruta: string },
): void {
  const d = 9;
  f.caja(c, [u - w / 2, u + w / 2, 0, h, d, d + w * 0.8], '#d6a468', { tinta: 1.3 });
  for (const z of [0.36, 0.68])
    linea(
      c,
      [f.p(u - w / 2, h * z, d + w * 0.8), f.p(u + w / 2, h * z, d + w * 0.8)],
      1,
      '#94643c',
    );
  for (let k = 0; k < 6; k++) {
    const [x, y] = f.p(u + ((k % 3) - 1) * w * 0.27, h, d + w * (k < 3 ? 0.22 : 0.56));
    bola(c, x, y - 1.6, w * 0.17, fruta, 0.9);
    bola(c, x - 1, y - 2.8, w * 0.06, '#fff4df');
  }
}
export function barril(c: Lienzo, en: Punto, e = 1): void {
  cilindro(c, en, [7 * e, 7 * e], [0, 19 * e], '#bd8350', {
    tinta: 1.5,
    panza: 2.4 * e,
    tapa: '#8b5b3a',
    dentro({ ax, ay, by, R }) {
      for (const z of [0.24, 0.76]) {
        c.beginPath();
        c.ellipse(ax, ay + (by - ay) * z, R, R * 0.5, 0, 0, Math.PI);
        trazo(c, 2.4, '#6b5a72');
      }
    },
  });
}
export function maceta(c: Lienzo, en: Punto, semilla: number, color = '#d9714f'): void {
  cilindro(c, en, [4.2, 5.6], [0, 9], color, { tinta: 1.3, tapa: '#6b4336' });
  const [x, y] = P(...en, 10);
  mata(c, [x, y + 1], { ancho: 15, alto: 12, semilla, flores: FLORES });
}
/** The sign of the workshop: a cog that hangs from the wall. */
export function engranaje(c: Lienzo, f: Pared, u: number, z: number): void {
  const punta = f.p(u, z, 15),
    [x, y] = [punta[0], punta[1] + 11];
  linea(c, [f.p(u, z, 0), punta], 2.4);
  linea(c, [punta, [x, y - 8]], 1.4);
  c.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU,
      r = k % 2 ? 8.6 : 6.4;
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
  trazo(c, 2.6);
  pintar(c, '#f2b84f');
  bola(c, x, y, 2.6, CREMA, 0.8);
}
