/*
 * What is folded in the space of the page: bridges, stairs and strings of flags. `P` takes a place of the
 * world to the drawing, `e` is the size of the ink, and `o` goes from 0, folded against the page, to 1.
 */
import { limitar } from '../../../drawings/azar';
import { TINTA, figura, poligono } from '../../../drawings/pincel';
import type { Proyeccion } from './camara';
import { alero } from './dibujo-casa';
import { cara, relleno } from './dibujo-cosas';
import { HOJA } from './pagina';
import { CREMA } from './papel';
import type { Banderin, Escalera, Fachada, Lienzo, Puente, Punto } from './tipos';

export type Pliegue = (ctx: Lienzo, P: Proyeccion, e: number, o: number) => void;
type P3 = readonly [x: number, z: number, h: number];
type Pasada = readonly [ancho: number, color: string];

/** The same line some times, the wide one first. */
function hilo(ctx: Lienzo, e: number, pasadas: readonly Pasada[], traza: () => void): void {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [ancho, color] of pasadas) {
    ctx.lineWidth = ancho * e;
    ctx.strokeStyle = color;
    ctx.beginPath();
    traza();
    ctx.stroke();
  }
}

// --- The bridge ---------------------------------------------------------------------------------------
/** How high its boards are over the ground, at the step k. The ones who cross it stand there too. */
export function altoDelPuente(b: Puente, k: number): number {
  const n = b.puntos.length - 1;
  if (b.muelle) return 10;
  return 3 + Math.min(48, 15 + n * 1.3) * Math.sin((k / n) * Math.PI);
}
/** It comes out of its bank like an accordion. */
function tablas(b: Puente, o: number) {
  const n = b.puntos.length,
    p = b.delReves ? [...b.puntos].reverse() : b.puntos,
    cada = Math.max(1, Math.round(n / Math.max(4, Math.round((n - 1) / 1.7)))),
    sale = limitar(o * 1.35, 0, 1),
    pliega = (1 - limitar(o, 0, 1)) * 22,
    medio: P3[] = [];
  for (let k = 0; ; k = Math.min(n - 1, k + cada)) {
    const i = Math.min(n - 2, Math.floor(k * sale)),
      t = k * sale - i,
      h = 3 + (altoDelPuente(b, k) - 3) * o + (medio.length % 2 ? 0 : pliega),
      [ax, az] = p[i],
      [bx, bz] = p[i + 1];
    medio.push([ax + (bx - ax) * t, az + (bz - az) * t, h]);
    if (k === n - 1) break;
  }
  // The two sides of the strip.
  const lados: [P3[], P3[]] = [[], []];
  medio.forEach(([x, z, h], k) => {
    const a = medio[Math.max(0, k - 1)],
      c = medio[Math.min(medio.length - 1, k + 1)],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      nx = (-(c[1] - a[1]) / l) * 25,
      nz = ((c[0] - a[0]) / l) * 25;
    lados[0].push([x + nx, z + nz, h]);
    lados[1].push([x - nx, z - nz, h]);
  });
  const suma = (l: readonly P3[]): number => l.reduce((m, q) => m + q[1], 0),
    [lejos, cerca] = suma(lados[0]) > suma(lados[1]) ? lados : [lados[1], lados[0]];
  return { medio, lejos, cerca };
}
const POSTES: readonly Pasada[] = [
    [6.4, TINTA],
    [3.2, '#c98d55'],
  ],
  BRILLO: readonly Pasada[] = [[1.2, '#f3cf9c']];
function baranda(ctx: Lienzo, P: Proyeccion, e: number, lado: readonly P3[], o: number): void {
  const alto = 21 * limitar(o * 2 - 1, 0, 1);
  if (alto < 1) return;
  const q = ([x, z, h]: P3, m: number) => P(x, z, h + m);
  hilo(ctx, e, POSTES, () => {
    lado.forEach((s, k) => {
      if (k % 2 && k < lado.length - 1) return;
      ctx.moveTo(...q(s, 0));
      ctx.lineTo(...q(s, alto));
    });
    ctx.moveTo(...q(lado[0], alto));
    for (const s of lado) ctx.lineTo(...q(s, alto));
  });
  hilo(ctx, e, BRILLO, () => {
    for (const s of lado) ctx.lineTo(...q(s, alto + 1));
  });
}
/** The deck and the far rail. */
export const dibujarPuente =
  (b: Puente): Pliegue =>
  (ctx, P, e, o) => {
    const { medio, lejos, cerca } = tablas(b, o),
      q = ([x, z, h]: P3, m = 0) => P(x, z, h + m);
    if (b.muelle)
      for (let k = 2; k < cerca.length; k += 2)
        for (const s of [lejos[k], cerca[k]]) {
          const [x, y] = q(s),
            fondo = P(s[0], s[1], -HOJA)[1];
          ctx.beginPath();
          ctx.rect(x - 3 * e, y, 6 * e, Math.max(0, fondo - y) + 5 * e);
          figura(ctx, '#7d5238', 2 * e);
        }
    baranda(ctx, P, e, lejos, o);
    const orden = medio.map((_, k) => k).slice(1);
    for (const k of orden.sort((a, c) => medio[c][1] - medio[a][1])) {
      const [a, c] = [cerca[k - 1], cerca[k]];
      cara(ctx, '#a06a42', 2.4 * e, q(a), q(c), q(c, -8), q(a, -8));
      const color = k % 2 ? '#f1d9a8' : '#dcb985';
      cara(ctx, color, 2.2 * e, q(lejos[k - 1]), q(lejos[k]), q(c), q(a));
    }
  };
export const dibujarBaranda =
  (b: Puente): Pliegue =>
  (ctx, P, e, o) =>
    baranda(ctx, P, e, tablas(b, o).cerca, o);

// --- The stair ----------------------------------------------------------------------------------------
const ESCALONES = 4,
  /** How far before the edge of the sheet it begins, and how far after it ends. */
  ANTES = 50,
  DESPUES = 7,
  MEDIA = 27;
/** How high somebody is on a stair, or null out of it. */
export function altoEnEscalera(s: Escalera, x: number, z: number): number | null {
  const u = (x - s.x) * s.dx + (z - s.z) * s.dz,
    v = (z - s.z) * s.dx - (x - s.x) * s.dz;
  if (Math.abs(v) > MEDIA + 3 || u < -ANTES - 2 || u > 4) return null;
  return (s.bajo + (s.alto - s.bajo) * limitar((u + ANTES + 2) / ANTES, 0, 1)) * HOJA;
}
export const dibujarEscalera =
  (s: Escalera): Pliegue =>
  (ctx, P, e, o) => {
    const pie = s.bajo * HOJA,
      alto = (s.alto - s.bajo) * HOJA,
      orden = [0, 1, 2, 3];
    const lugar = (t: number, u: number): Punto => [
      s.x + s.dx * t - s.dz * u,
      s.z + s.dz * t + s.dx * u,
    ];
    // From the farthest step to the nearest.
    if (s.dz > 0) orden.reverse();
    for (const k of orden) {
      const a = -ANTES + (ANTES * k) / ESCALONES,
        b = k === ESCALONES - 1 ? DESPUES : a + ANTES / ESCALONES,
        h = pie + (alto * (k + 1) * o) / ESCALONES + 1,
        c = [lugar(a, -MEDIA), lugar(a, MEDIA), lugar(b, MEDIA), lugar(b, -MEDIA)];
      for (const i of [0, 1, 3]) {
        // The side against the hill is never seen. Of the others, only what looks at the reader.
        const [p, q] = [c[i], c[(i + 1) % 4]];
        if (!miraAlLector(p, q, c[(i + 2) % 4])) continue;
        const color = i ? '#b98f5f' : '#e2c48f';
        cara(ctx, color, 2 * e, P(...p, h), P(...q, h), P(...q, pie - 1), P(...p, pie - 1));
      }
      cara(ctx, k % 2 ? '#fbeac4' : '#f3dbaa', 2 * e, ...c.map((p) => P(...p, h)));
    }
  };
/** The side from p to q of a box, that has g on its other end. */
function miraAlLector(p: Punto, q: Punto, g: Punto): boolean {
  const nx = -(q[1] - p[1]),
    nz = q[0] - p[0],
    haciaAdentro = nx * (g[0] - q[0]) + nz * (g[1] - q[1]) > 0;
  return (haciaAdentro ? -nz : nz) < -0.01;
}

// --- The flags ----------------------------------------------------------------------------------------
const COLORES = ['#f2ab41', '#f27ba5', '#55b7a3', '#fff1dc', '#a98be0'] as const,
  CORDON: readonly Pasada[] = [
    [3.6, CREMA],
    [1.8, TINTA],
  ];
function nudo(c: Fachada, derecha: 1 | -1): P3 {
  const [x, y] = alero(c, derecha);
  return [c.x + x, c.z - 6, c.base * HOJA - y];
}
export const dibujarBanderines =
  (g: Banderin): Pliegue =>
  (ctx, P, e, o) => {
    const a = nudo(g.de, 1),
      b = nudo(g.a, -1),
      largo = Math.abs(b[0] - a[0]),
      cae = 26 + largo * 0.07,
      n = Math.max(5, Math.round(largo / 25));
    const en = (t: number) => {
      const [x, z, h] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
      return P(x, z, h - Math.sin(t * Math.PI) * cae);
    };
    hilo(ctx, e, CORDON, () => {
      for (let k = 0; k <= 20 * Math.min(1, o); k++) ctx.lineTo(...en(k / 20));
    });
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        crece = limitar(o * 1.6 - t * 0.6, 0, 1);
      if (crece <= 0) continue;
      const p = en(t - 0.34 / n),
        q = en(t + 0.34 / n),
        x = (p[0] + q[0]) / 2,
        y = (p[1] + q[1]) / 2,
        punta = [x, y + 19 * e * crece] as const;
      poligono(ctx, [p, q, punta]);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6 * e;
      ctx.strokeStyle = CREMA;
      ctx.stroke();
      cara(ctx, COLORES[k % 5], 2 * e, p, q, punta);
      relleno(ctx, 'rgba(52, 26, 92, .14)', [x, y], q, punta);
    }
  };
