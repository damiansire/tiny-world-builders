/* The grass: what grows in each free cell, and thicker along the edges of what is built. */
import { computed } from '@angular/core';
import { azar } from '../../../drawings/azar';
import { TAU, bola, figura } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { DE_OBRA } from './derivar';
import { florcita, mata } from './dibujo-plantas';
import { ALZA, N, columna, fila, vecina } from './mapa';
import type { Mundo } from './mundo';
import type { Plano } from './plano';
import { W, esquina, type Rejilla } from './rejilla';
import { HONDO, RUIDO, type Pieza, type Relieve } from './relieve';
import { fotografiar } from '../../../drawings/foto';
import type { Lienzo } from './tipos';

/** The side of a tuft, and its pixels for each unit. */
const L = 44,
  E = 2;
const enCadaLugar =
  (lugares: readonly (readonly [x: number, y: number])[], f: (x: Lienzo, k: number) => void) =>
  (c: Lienzo): void =>
    lugares.forEach(([x, y], k) => {
      c.save();
      c.translate(x, y);
      f(c, k);
      c.restore();
    });
const flores = (color: string, x: number, altos: readonly [number, number]) => (c: Lienzo) => {
  mata(c, 9, '#5f9f78');
  florcita(c, altos[0], color);
  c.translate(x, 0);
  florcita(c, altos[1], color);
};
const piedra = (c: Lienzo, x: number, y: number, rx: number, ry: number, color: string): void => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  figura(c, color, 2.2);
};
const MATA = { corta: 0, otra: 1, alta: 2, ancha: 3, flores: 4, motas: 8, piedra: 9, piedras: 10 },
  HONGOS = 11;
/** Every tuft that there is, in the order of `MATA`. */
const MATAS: readonly ((c: Lienzo) => void)[] = [
  enCadaLugar(
    [
      [-10, -3],
      [9, -1],
      [-1, 3],
    ],
    (c, k) => mata(c, [9, 11, 9][k], ['#7bb688', '#74b083', '#86bf8a'][k]),
  ),
  enCadaLugar(
    [
      [8, -4],
      [-7, 1],
    ],
    (c, k) => mata(c, [9, 12][k], ['#7bb688', '#86bf8a'][k]),
  ),
  enCadaLugar(
    [
      [-6, 1],
      [5, 0],
    ],
    (c, k) => mata(c, [17, 21][k], ['#4c8f70', '#5fa47c'][k]),
  ),
  enCadaLugar(
    [
      [0, 0],
      [7, 2],
    ],
    (c, k) => mata(c, [24, 16][k], ['#4c8f70', '#83c089'][k]),
  ),
  flores('#ffffff', -10, [15, 10]),
  flores('#ffd46a', 9, [16, 11]),
  flores('#ff9fcf', -9, [14, 18]),
  flores('#c9b6ff', 10, [17, 12]),
  (c) => {
    for (const [x, y] of [
      [-8, 0],
      [0, -4],
      [7, 1],
    ])
      bola(c, x, y, 2.4, '#cfe8b4');
  },
  (c) => {
    piedra(c, 0, -2, 8, 5.4, '#c3bccb');
    bola(c, -2, -4, 2.6, '#e2dde8');
  },
  (c) => {
    piedra(c, -5, -3, 10, 7.4, '#b4acc0');
    bola(c, -8, -6, 3, '#dcd6e4');
    piedra(c, 9, 0, 6, 4, '#c9c2d2');
  },
  (c) => {
    for (const [x, y, r] of [
      [-5, 0, 7],
      [6, 1, 5],
    ]) {
      c.beginPath();
      c.rect(x - 1.6, y - r, 3.2, r);
      figura(c, '#fff1dc', 2);
      c.beginPath();
      c.arc(x, y - r, r, Math.PI, 0);
      c.closePath();
      figura(c, '#e8694a', 2);
      bola(c, x - r * 0.3, y - r * 1.4, 1.3, '#fff1dc');
    }
  },
];

/** Four numbers for each tuft: where it is in its cell, which one, and how much it is needed. */
type Matas = Float32Array;
const NADA: Matas = new Float32Array();

function sembrar(c: number, nieve: boolean, lados: readonly number[]): Matas {
  const i = columna(c),
    j = fila(c),
    ruido = RUIDO[c],
    a: [u: number, v: number, cual: number, falta: number][] = [];
  const pon = (u: number, v: number, cual: number) =>
    a.push([u, v, cual, azar(c * 0.91 + 4 * a.length)]);
  const z = (k: number) => azar(c * 1.7 + k * 13.1);
  if (nieve) {
    if (z(1) < 0.12) pon(z(2), z(3), MATA.piedra);
    return Float32Array.from(a.flat());
  }
  const hondo = ruido < HONDO;
  for (let k = 0; k < (hondo ? 3 : 1); k++) {
    if (z(k) >= 0.8) continue;
    const otra = z(k + 60),
      cual = hondo ? (otra > 0.6 ? MATA.ancha : MATA.alta) : otra > 0.5 ? MATA.corta : MATA.otra;
    pon(0.08 + 0.84 * z(k + 20), 0.08 + 0.84 * z(k + 40), cual);
  }
  // Flowers come in drifts, one color in each.
  const manchon = Math.sin(i * 0.55 + Math.sin(j * 0.5) * 1.6) + Math.sin(j * 0.72 + i * 0.21 + 2);
  if (manchon > 1.22)
    for (let k = 0; k < 3; k++)
      pon(z(k + 70), z(k + 80), MATA.flores + ((Math.floor(i / 7) + Math.floor(j / 5)) % 4));
  else if (z(90) < 0.05) pon(z(91), z(92), MATA.flores + Math.floor(z(93) * 4));
  if (z(95) < 0.12) pon(z(96), z(97), MATA.motas);
  if (z(98) < 0.035) pon(z(99), z(100), HONGOS);
  for (let d = 0; d < 4; d++) {
    const lado = lados[d],
      sube = lado & SUBE,
      moja = lado & MOJA;
    if (!lado) continue;
    for (let k = 0; k < (sube ? 2 : 1); k++) {
      const s = z(d * 7 + k * 3 + 110),
        rara = z(k + d + 150),
        h = sube ? 0.24 : moja ? 0.16 : 0.05 + 0.08 * z(d + k + 130);
      const cual = sube
        ? rara < 0.3
          ? MATA.piedras
          : MATA.alta
        : moja
          ? rara < 0.35
            ? MATA.piedra
            : MATA.ancha
          : rara < 0.16
            ? MATA.piedra
            : k;
      if (d === 0) pon(1 - h, s, cual);
      else if (d === 1) pon(s, 1 - h, cual);
      else if (d === 2) pon(h, s, cual);
      else pon(s, h - (sube ? 0.2 : 0.06), cual);
    }
  }
  // The farthest first.
  return Float32Array.from(a.sort((x1, x2) => x2[1] - x1[1]).flat());
}
/** What is at each side of a cell: a wall, something built, water. */
const SUBE = 4,
  TIENE = 2,
  MOJA = 1;

export type Pasto = ReturnType<typeof crearPasto>;

export function crearPasto(
  mundo: Mundo,
  { cam }: Camara,
  { suelto }: Plano,
  { r, medir }: Rejilla,
) {
  const fotos = fotografiar(L * MATAS.length * E, L * E, (c) => {
    c.scale(E, E);
    MATAS.forEach((f, k) => {
      c.save();
      c.translate(L * k + L / 2, L - 8);
      f(c);
      c.restore();
    });
  });
  /** The same surroundings give the same grass: only what changed is sown again. */
  const seña = new Int32Array(N).fill(-1),
    sembrado = new Array<Matas>(N).fill(NADA);
  const pasto = computed(() => {
    const libre = mundo.libre(),
      { tierra: t, agua, camino, ocupadas } = mundo.entorno();
    return Array.from({ length: N }, (_, c): Matas => {
      if (!libre[c]) return NADA;
      const lados = [0, 1, 2, 3].map((d) => {
        const q = vecina(c, d);
        return (
          (t[q] > t[c] ? SUBE : 0) |
          (camino[q] || ocupadas[q] || DE_OBRA[q] ? TIENE : 0) |
          (agua[q] ? MOJA : 0)
        );
      });
      const nieve = t[c] >= 3,
        esta = lados.reduce((n, l) => n * 8 + l, nieve ? 1 : 0);
      if (seña[c] !== esta) {
        seña[c] = esta;
        sembrado[c] = sembrar(c, nieve, lados);
      }
      return sembrado[c];
    });
  });
  return {
    /** What grows in each cell of that piece: a cell that did not change has the same list. */
    de(z: Pieza, g: Relieve): readonly unknown[] {
      const todo = pasto();
      return z.suyas.map((k) => todo[g.de[k]]);
    },
    pintar(ctx: Lienzo, z: Pieza, g: Relieve): void {
      const todo = pasto(),
        h = z.nivel * ALZA,
        abajo = cam.H + 50 * cam.S,
        derecha = cam.W + 30;
      medir(g);
      suelto(ctx);
      for (const k of z.suyas) {
        const a = todo[g.de[k]];
        if (!a.length) continue;
        const q0 = esquina(k),
          q1 = q0 + 1,
          q2 = q0 + W,
          q3 = q2 + 1;
        if (r.d[q2] > -0.02 || r.d[q0] > -0.02) continue;
        const dx = r.sx[q0] * h,
          dy = r.sy[q0] * h,
          x0 = r.x[q0] + dx,
          y0 = r.y[q0] + dy;
        if (y0 < -40 || r.y[q2] + dy > abajo || r.x[q1] + dx < -30 || x0 > derecha) continue;
        const ax = r.x[q1] - r.x[q0],
          ay = r.y[q1] - r.y[q0],
          bx = r.x[q2] - r.x[q0],
          by = r.y[q2] - r.y[q0],
          cx = r.x[q3] - r.x[q1] - bx,
          cy = r.y[q3] - r.y[q1] - by,
          // Far away the ground is seen from the side: fewer are needed to cover it.
          bastan = r.k[q0] < 0.55 ? r.k[q0] * 1.8 : 1;
        for (let q = 0; q < a.length; q += 4) {
          const falta = a[q + 3];
          if (falta > bastan) continue;
          const u = a[q],
            v = a[q + 1],
            s = r.s[q0] * (0.9 + 0.35 * falta),
            w = L * s;
          ctx.drawImage(
            fotos,
            a[q + 2] * L * E,
            0,
            L * E,
            L * E,
            x0 + ax * u + bx * v + cx * u * v - w / 2,
            y0 + ay * u + by * v + cy * u * v - (L - 8) * s,
            w,
            w,
          );
        }
      }
    },
    destruir: (): void => fotos.close(),
  };
}
