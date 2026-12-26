/* The first layer: the green under the grass, and the earth where the ground is too steep for it. */
import { limitar } from '../../../../drawings/azar';
import { ovalo } from '../dibujos/solido';
import { azar } from '../numeros';
import { CZ, G, NIVEL, O, R, en } from '../suelo';
import type { Lienzo } from '../tipos';
import type { Pinceles } from './matas';
import { PINCELADA, muestrasDe, type Pedazo } from './pedazo';
import { claridad, cuestaEn, type Suelo } from './prado';
import { DE_CORTO, DE_TIERRA, TIERRA, TONOS } from './tintas';

interface Muro {
  readonly x: number;
  /** Where it is seen. */
  readonly y: number;
  readonly i: number;
  readonly j: number;
  readonly claro: number;
  /** It looks towards us: its earth is seen whole. */
  readonly deFrente: boolean;
}

export function pintarTierra(ctx: Lienzo, p: Pinceles, { z, l }: Suelo, pedazo: Pedazo): void {
  const { i0, i1, j0, j1 } = muestrasDe(pedazo),
    muros: Muro[] = [];
  const tono = (n: number): number => limitar(Math.round(n), 0, TONOS - 1);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const x = O + i * G + (azar(i, j, 5) - 0.5) * 8,
        y = O + j * G + (azar(i, j, 6) - 0.5) * 8;
      if (Math.hypot(x, y) > R - 20) continue;
      const alto = en(z, x, y),
        seVe = y - alto * CZ;
      if (!pedazo.toca(x, seVe, PINCELADA)) continue;
      const a = azar(i, j, 7),
        empinado = alto > NIVEL && cuestaEn(z, x, y) > 1;
      if (!empinado && (i + j) & 1) continue;
      const claro = claridad(z, x, y, alto);
      let color = DE_TIERRA;
      if (empinado)
        muros.push({ x, y: seVe, i, j, claro, deFrente: en(z, x, y + 9) < en(z, x, y - 9) });
      else if (en(l, x, y) < 0.42) color = DE_CORTO + tono(claro - 0.7 + a);
      else color = tono(claro - 2.2 + a);
      p.brocha(ctx, color, x, seVe, 1.12, Math.floor(a * 3));
    }
  for (const m of muros) pintarMuro(ctx, m);
  for (const m of muros) if (m.deFrente && azar(m.i, m.j, 80) >= 0.8) pintarPiedra(ctx, m);
}

/** Strokes that fall down the slope. */
function pintarMuro(ctx: Lienzo, { x, y, i, j, claro, deFrente }: Muro): void {
  ctx.lineCap = 'round';
  for (let q = 0; q < 3; q++) {
    const a = azar(i, j, 60 + q),
      b = azar(i, j, 70 + q),
      largo = deFrente ? 9 + a * 13 : 5,
      cx = x + (b - 0.5) * 17,
      cy = y + (a - 0.5) * 16,
      tono = Math.round(claro * 0.42 + b * 2.2 - 0.9);
    ctx.strokeStyle = TIERRA[limitar(tono, 0, TIERRA.length - 1)];
    ctx.lineWidth = 5 + b * 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - largo * 0.5);
    ctx.quadraticCurveTo(cx + (b - 0.5) * 5, cy, cx + (a - 0.5) * 6, cy + largo * 0.5);
    ctx.stroke();
  }
}
function pintarPiedra(ctx: Lienzo, { x, y, i, j }: Muro): void {
  const b = azar(i, j, 81),
    r = 4.5 + b * 5;
  ctx.fillStyle = '#6d5160';
  ovalo(ctx, x + 1, y + 2, r);
  ctx.fill();
  ctx.fillStyle = '#c9bdb8';
  ovalo(ctx, x, y, r * 0.94, r * 0.72, b);
  ctx.fill();
  ctx.fillStyle = '#e8dccb';
  ovalo(ctx, x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.3, b);
  ctx.fill();
}
