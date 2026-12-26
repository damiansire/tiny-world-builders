/* What moves over the roofs: smoke, the flags of the towers and the bunting between two of them. */
import { azar } from '../../../drawings/azar';
import { bola, figura } from '../../../drawings/pincel';
import { curva } from './camino';
import { boca } from './casa';
import { tope, ver } from './mapa';
import type { PiezaVista } from './oleada';
import type { Celda } from './tablero';
import { ALTO_DE_LA_PUNTA } from './techo-torre';
import type { Lienzo, Punto, Volumen } from './tipos';
import { cinta } from './trazos';

export function dibujarHumo(ctx: Lienzo, c: Celda, v: Volumen, t: number): void {
  const b = boca(c, v),
    [x, y] = ver(b.x, b.y, b.h1);
  for (let k = 0; k < 4; k++) {
    const u = (t * 0.17 + k / 4 + azar(c.id)) % 1;
    ctx.globalAlpha = 0.62 * Math.sin(u * Math.PI);
    bola(
      ctx,
      x + Math.sin(u * 5 + k) * 4 + u * 20,
      y - 6 - u * 62,
      4 + u * 10,
      k % 2 ? '#fff6ee' : '#e9e0f3',
    );
  }
  ctx.globalAlpha = 1;
}

/** Where a tower ends. */
function punta({ c, d }: PiezaVista): Punto {
  const v = d.volumen!;
  return ver(c.x, c.y, tope(v) - 3 + ALTO_DE_LA_PUNTA[v.estilo]);
}
export function dibujarBanderin(ctx: Lienzo, v: PiezaVista, t: number): void {
  if (v.d.volumen!.estilo === 'hongo') return;
  const [x, y] = punta(v),
    ondea = (k: number) => Math.sin(t * 5 - k * 0.9) * 0.55 * k;
  ctx.beginPath();
  ctx.moveTo(x + 1, y - 20);
  for (let k = 1; k <= 5; k++) ctx.lineTo(x + k * 6, y - 20 + ondea(k) + k * 0.8);
  for (let k = 5; k >= 0; k--) ctx.lineTo(x + 1 + k * 5.8, y - 7 + ondea(k) - k * 0.9);
  ctx.closePath();
  figura(ctx, ['#ffcf5a', '#55bda5', '#f637a8'][v.c.id % 3], 2.2);
}

const PAPELES = ['#ff8fbc', '#ffcf5a', '#8fe0cf', '#c9b6ea'];
export function dibujarGuirnalda(ctx: Lienzo, a: PiezaVista, b: PiezaVista, t: number): void {
  // Each tower is seen when its turn comes: until both are there, nothing hangs from them.
  if (!a.d.torre || !b.d.torre || a.nace || b.nace) return;
  const p = punta(a),
    q = punta(b),
    largo = Math.hypot(q[0] - p[0], q[1] - p[1]),
    medio: Punto = [
      (p[0] + q[0]) / 2 + Math.sin(t * 0.9) * 5,
      (p[1] + q[1]) / 2 + 26 + largo * 0.16,
    ],
    cuantos = Math.round(largo / 22);
  cinta(
    ctx,
    Array.from({ length: 21 }, (_, k) => curva(p, medio, q, k / 20)),
    2.2,
    '#fff1dc',
  );
  for (let k = 1; k < cuantos; k++) {
    const [x, y] = curva(p, medio, q, k / cuantos);
    ctx.beginPath();
    ctx.moveTo(x - 6.5, y);
    ctx.lineTo(x + 6.5, y);
    ctx.lineTo(x + Math.sin(t * 2.4 + k) * 1.8, y + 13);
    ctx.closePath();
    figura(ctx, PAPELES[k % 4], 1.9);
  }
}
