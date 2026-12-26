/* A bridge between two places of the ground, drawn from its middle. Whoever crosses goes between its two halves. */
import { limitar } from '../../../../drawings/azar';
import { TAU, TINTA, poligono } from '../../../../drawings/pincel';
import { azar } from '../numeros';
import { CP, CZ } from '../suelo';
import type { Caja, Lienzo, Puente, Punto } from '../tipos';
import { cara, figura, vara } from './solido';

/** Half of its width. */
export const MEDIO_ANCHO = 23;
const TABLAS = ['#cf9560', '#bf8350', '#dba873', '#c98d5a'],
  TRAMOS = 12;

export interface MedidasDePuente {
  readonly largo: number;
  /** Where it goes: one unit along the ground. */
  readonly u: Punto;
  /** The height of its planks at `s` units from where it begins. */
  z(s: number): number;
  /** The point of the drawing at `s` along it, `t` across and `z` up. */
  P(s: number, t: number, z?: number): Punto;
}
export function medirPuente({ ax, ay, bx, by, muelle }: Puente): MedidasDePuente {
  const dx = bx - ax,
    dy = (by - ay) / CP,
    largo = Math.hypot(dx, dy),
    ux = dx / largo,
    uy = dy / largo,
    arco = muelle ? 0 : Math.min(26, largo * 0.15);
  return {
    largo,
    u: [ux, uy],
    z: (s) => 5 + Math.sin((limitar(s, 0, largo) / largo) * Math.PI) * arco,
    P: (s, t, z = 0) => [
      ux * (s - largo / 2) - uy * t,
      (uy * (s - largo / 2) + ux * t) * CP - z * CZ,
    ],
  };
}

export function dibujarPuente(ctx: Lienzo, puente: Puente, parte: 'detras' | 'delante'): void {
  const m = medirPuente(puente),
    { largo: L, P, z } = m,
    w = MEDIO_ANCHO,
    cerca = m.u[0] >= 0 ? 1 : -1;
  if (parte === 'delante') {
    baranda(ctx, m, cerca * (w - 2));
    return;
  }
  if (puente.muelle)
    for (const s of [L * 0.45, L - 5])
      for (const t of [-w + 3, w - 3]) vara(ctx, [P(s, t, 4), P(s, t, -16)], 6, '#7a5038');
  const ida = Array.from({ length: TRAMOS + 1 }, (_, k) => (k / TRAMOS) * L),
    vuelta = [...ida].reverse();
  poligono(ctx, [
    ...ida.map((s) => P(s, cerca * w, z(s))),
    ...vuelta.map((s) => P(s, cerca * w, z(s) - 13 + 9 * Math.sin((s / L) * Math.PI))),
  ]);
  figura(ctx, '#85553a', 2.6);
  poligono(ctx, [...ida.map((s) => P(s, -w, z(s))), ...vuelta.map((s) => P(s, w, z(s)))]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const tablas = Math.max(4, Math.round(L / 9.5));
  for (let k = 0; k < tablas; k++) {
    const a = (k / tablas) * L,
      b = ((k + 1) / tablas) * L,
      suyo = w + (azar(k, 5) - 0.5) * 3,
      color = TABLAS[Math.floor(azar(k, 6) * TABLAS.length)];
    cara(
      ctx,
      [P(a, -suyo, z(a)), P(b, -suyo, z(b)), P(b, suyo, z(b)), P(a, suyo, z(a))],
      color,
      1.7,
    );
  }
  baranda(ctx, m, -cerca * (w - 2));
  if (puente.muelle)
    for (const t of [-w + 1, w - 1]) {
      ctx.beginPath();
      ctx.arc(...P(L - 3, t, 22), 6, 0, TAU);
      figura(ctx, '#f2c27a', 2);
    }
}
function baranda(ctx: Lienzo, { largo: L, P, z }: MedidasDePuente, t: number): void {
  const postes = Math.max(2, Math.round(L / 26));
  for (let k = 0; k <= postes; k++) {
    const s = (k / postes) * L;
    vara(ctx, [P(s, t, z(s)), P(s, t, z(s) + 23)], 3.6, '#a5683f');
  }
  const pasamanos = Array.from({ length: postes * 3 + 1 }, (_, k) => {
    const s = (k / (postes * 3)) * L;
    return P(s, t, z(s) + 21);
  });
  vara(ctx, pasamanos, 3.6, '#e2b07a');
  for (const s of [0, L]) {
    ctx.beginPath();
    ctx.arc(...P(s, t, z(s) + 26), 5, 0, TAU);
    figura(ctx, '#f2c27a', 2);
  }
}

export function cajaDePuente(p: Puente): Caja {
  const { largo, u } = medirPuente(p),
    x = Math.abs(u[0]) * largo * 0.5 + 46,
    y = Math.abs(u[1]) * largo * 0.5 * CP + 40;
  return [-x, -y - 36, x, y + 26];
}
export function sombraDePuente(ctx: Lienzo, p: Puente): void {
  const { largo, P } = medirPuente(p),
    w = MEDIO_ANCHO;
  ctx.save();
  ctx.translate(9, 9);
  poligono(ctx, [P(0, -w), P(largo, -w), P(largo, w), P(0, w)]);
  ctx.fill();
  ctx.restore();
}
