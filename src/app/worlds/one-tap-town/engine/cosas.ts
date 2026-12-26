/* What stands on a piece and does not move: steps, a fountain, a vegetable garden, the lanterns of an alley. */
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import { PRIMER_ESCALON, curva } from './camino';
import { altura, ver } from './mapa';
import { pieDe } from './derivar';
import { mitad, punto, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { alDerecho, cara, cinta, prisma, redondo } from './trazos';

const PIEDRA = ['#f6ecd3', '#d3bd95'] as const;

/** A step is some 8 units high. They begin near the middle and end at the side, at the height of who is there. */
export function dibujarEscaleras(ctx: Lienzo, c: Celda, d: Dibujo): void {
  const base = pieDe(d.nivel),
    ancho = 23,
    pasos: { q: readonly Punto[]; h: number; y: number }[] = [];
  for (const [k, sube] of d.escaleras) {
    const [mx, my] = mitad(c, k),
      largo = Math.hypot(mx - c.x, my - c.y),
      [ux, uy] = [(mx - c.x) / largo, (my - c.y) / largo],
      n = Math.max(3, Math.round(sube / 8)),
      hasta = (j: number) => largo * (PRIMER_ESCALON + ((1 - PRIMER_ESCALON) * j) / n);
    for (let j = 0; j < n; j++) {
      const a = hasta(j),
        b = hasta(j + 1) + 0.5,
        q = [[a, ancho], [b, ancho], [b, -ancho], [a, -ancho]] // prettier-ignore
          .map(([t, s]): Punto => [c.x + ux * t - uy * s, c.y + uy * t + ux * s]);
      pasos.push({ q: alDerecho(q), h: base + (sube * (j + 1)) / n, y: c.y + (uy * (a + b)) / 2 });
    }
  }
  pasos.sort((a, b) => a.y - b.y);
  // Ink around the whole stair, not around each step: seen from the side it would be a fence.
  for (const { q, h } of pasos) prisma(ctx, q, [base - 1, h], PIEDRA);
  for (const { q, h } of pasos) {
    prisma(ctx, q, [base - 1, h], PIEDRA, 0);
    const borde = q.map((p) => ver(...p, h));
    cinta(ctx, [...borde, borde[0]], 1.3, 'rgba(43,27,51,0.75)');
  }
}

export function dibujarFuente(ctx: Lienzo, [x, y]: Punto, h: number): void {
  const [cx, cy] = ver(x, y, h);
  ctx.fillStyle = 'rgba(52,48,110,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, cy + 2, 42, 22, 0, 0, TAU);
  ctx.fill();
  prisma(ctx, redondo(x, y, 35, 18), [h, h + 11], ['#f3e7ca', '#cdb78f'], 2.2);
  const agua = redondo(x, y, 28, 18).map((p) => ver(...p, h + 11));
  cara(ctx, agua, '#5cc3cc', TINTA, 1.8);
  ctx.strokeStyle = '#d9f5f0';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, 17, 10, 0, 0.4, 2.4);
  ctx.stroke();
  prisma(ctx, redondo(x, y, 6, 8), [h + 8, h + 30], ['#f3e7ca', '#d9c39a'], 1.9);
  prisma(ctx, redondo(x, y, 15, 14), [h + 29, h + 34], ['#8fdcdc', '#e6d5ae'], 1.9);
}

/** Lettuces, carrots or tomatoes: one of them in each row. */
const VERDURAS: readonly ((ctx: Lienzo, x: number, y: number) => void)[] = [
  (ctx, x, y) => {
    bola(ctx, x, y - 4, 7.2, TINTA);
    bola(ctx, x, y - 4, 5.7, '#7cb35a');
    bola(ctx, x - 1.4, y - 5.5, 3.2, '#c4e493');
  },
  (ctx, x, y) => {
    ctx.fillStyle = '#4f9271';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(x - 1.6, y);
      ctx.quadraticCurveTo(x + dx * 0.3, y - 9.1, x + dx, y - 13);
      ctx.quadraticCurveTo(x + dx * 0.7, y - 5.2, x + 1.6, y);
      ctx.fill();
    }
    bola(ctx, x, y, 3.7, TINTA);
    bola(ctx, x, y, 2.6, '#f08a3c');
  },
  (ctx, x, y) => {
    cinta(ctx, [[x, y + 1], [x, y - 19]], 2, '#8a5a3c'); // prettier-ignore
    bola(ctx, x, y - 9, 5.5, '#4f9f78');
    bola(ctx, x + 1, y - 15, 4.4, '#79c096');
    bola(ctx, x - 3, y - 8, 2.4, '#e0364f');
    bola(ctx, x + 3.5, y - 12, 2.3, '#e0364f');
  },
];
export function dibujarHuerto(ctx: Lienzo, c: Celda, h: number): void {
  const cosas: { y: number; dibujar(): void }[] = [];
  for (let f = 0; f < 3; f++) {
    const v = 0.2 + f * 0.22,
      cantero = [punto(c, 0.16, v), punto(c, 0.84, v), punto(c, 0.84, v + 0.15), punto(c, 0.16, v + 0.15)]; // prettier-ignore
    cosas.push({
      y: cantero[0][1] - 20,
      dibujar: () => prisma(ctx, alDerecho(cantero), [h, h + 4], ['#9a6b4c', '#7a4f38'], 1.7),
    });
    for (let k = 0; k < 6; k++) {
      const [x, y] = punto(c, 0.21 + k * 0.116, 0.275 + f * 0.22);
      cosas.push({ y, dibujar: () => VERDURAS[(f + c.id) % 3](ctx, ...ver(x, y, h + 4)) });
    }
  }
  for (const o of cosas.sort((a, b) => a.y - b.y)) o.dibujar();
}

/** Between two low houses there is no room for an arch: lanterns over the street. */
export const conFarolitos = (c: Celda, d: Dibujo): boolean =>
  !!d.arco && !d.volumen && Math.abs(mitad(c, d.arco.k)[0] - mitad(c, d.arco.k + 2)[0]) > 60;
export function dibujarFarolitos(ctx: Lienzo, c: Celda, d: Dibujo): void {
  const h = altura(Math.max(1, d.nivel)) + 47,
    punta = (k: number): Punto => {
      const [x, y] = mitad(c, k);
      return ver(x + (x - c.x) * 0.2, y + (y - c.y) * 0.2, h);
    },
    [p, q] = [punta(d.arco!.k), punta(d.arco!.k + 2)],
    medio: Punto = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 20];
  cinta(
    ctx,
    Array.from({ length: 13 }, (_, k) => curva(p, medio, q, k / 12)),
    2,
  );
  ['#ffd96a', '#ff8fbc', '#8fe0cf', '#ffd96a'].forEach((color, k) => {
    const [x, y] = curva(p, medio, q, 0.2 + k * 0.2);
    ctx.beginPath();
    ctx.ellipse(x, y + 7, 5.5, 6.5, 0, 0, TAU);
    figura(ctx, color, 1.8);
  });
}
