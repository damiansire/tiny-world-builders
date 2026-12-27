/* A little ship for each house where somebody lives: it comes from far away and stays around its roof. */
import { azar, limitar } from '../../../drawings/azar';
import { dibujarCasco, dibujarVarado } from '../../../drawings/gente';
import { TAU, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { medidas } from './casas';
import { SUR } from './cosas';
import { R, celda } from './malla';
import type { Mundo } from './mundo';
import { alturaDe } from './relieve';
import type { Casa } from './tipos';
import { alrededor, cruz, type V3 } from './vector';
import type { Volumen } from './volumen';

/** Something that flies over a house. */
export interface Nave {
  readonly id: number;
  /** When it came. */
  readonly desde: number;
  n: V3;
  h: number;
  /** The ground under it. */
  suelo: number;
  fuego: number;
  mira: number;
  /** How it leans on the screen. It takes its time to put itself upright, so it never flips. */
  ang: number;
}
/** A hull is drawn once for each of its colors, this many times bigger. */
const FINO = 4,
  CAJA = 60;

export type Naves = ReturnType<typeof crearNaves>;
export function crearNaves(mundo: Mundo, { cam, ver, en }: Camara, quieto: () => boolean) {
  const todas = new Map<number, Nave>(),
    cascos = new Map<number, HTMLCanvasElement>();
  let nuevas = false;

  function estampar(ctx: Lienzo, cual: number): void {
    let l = cascos.get(cual);
    if (!l) {
      l = document.createElement('canvas');
      l.width = l.height = CAJA * FINO;
      const c = l.getContext('2d')!;
      c.setTransform(FINO, 0, 0, FINO, (CAJA * FINO) / 2, (CAJA * FINO) / 2);
      dibujarCasco(c, cual);
      cascos.set(cual, l);
    }
    ctx.drawImage(l, -CAJA / 2, -CAJA / 2, CAJA, CAJA);
  }
  return {
    todas: () => todas.values(),
    /** The next ones come flying. Without this, the ones that there are have always been there. */
    llegan(si: boolean): void {
      nuevas = si;
    },
    mover(t: number): void {
      const hay = new Set<number>(),
        tierra = mundo.tierra();
      for (const casa of mundo.vecinos()) {
        const { id, c } = casa,
          n = celda[c],
          e = SUR(n);
        hay.add(id);
        let v = todas.get(id);
        if (!v) {
          const desde = nuevas && !quieto() ? t : -Infinity;
          v = { id, desde, n, h: 0, suelo: 0, fuego: 0, mira: 1, ang: 0 };
          todas.set(id, v);
        }
        const a = t * 0.34 + id * 2.1,
          falta = 1 - limitar((t - v.desde - 0.6) / 1.9, 0, 1),
          lejos = falta ** 3,
          x = Math.cos(a) * 62 + 14 + lejos * 120,
          y = Math.sin(a) * 84;
        v.n = alrededor(n, e, cruz(n, e), Math.atan2(y, x), Math.hypot(x, y) / R);
        v.suelo = alturaDe(tierra, c);
        v.h = v.suelo + medidas(casa).alto * 0.62 + 14 + Math.sin(t * 0.9 + id) * 12 + lejos * 700;
        v.fuego = falta > 0 ? 1 : 0.14 + 0.1 * Math.sin(t * 9 + id);
        v.mira = Math.cos(a) > 0 ? 1 : -1;
      }
      for (const id of todas.keys()) if (!hay.has(id)) todas.delete(id);
    },
    pintar(ctx: Lienzo, v: Nave, t: number, dt: number): void {
      const [x, y] = en(v.n, v.h),
        u = ver(v.n),
        falta = Math.atan2(u[0], u[1] + 0.55) - v.ang;
      v.ang += Math.atan2(Math.sin(falta), Math.cos(falta)) * Math.min(1, dt * 5);
      const s = cam.E * 0.92,
        c = Math.cos(v.ang) * s,
        q = Math.sin(v.ang) * s;
      ctx.save();
      ctx.setTransform(c, q, -q, c, x, y);
      dibujarVarado(ctx, v.id, t, v, estampar);
      ctx.restore();
    },
    destruir(): void {
      for (const l of cascos.values()) l.width = l.height = 0;
      cascos.clear();
      todas.clear();
    },
  };
}

/** The smoke of a chimney, with the canvas already standing on its house. */
export function humo(v: Volumen, casa: Casa, t: number): void {
  if (casa.estilo === 'hongo') return;
  const { ctx, s, noche } = v.f,
    { w, d, alto, techo } = medidas(casa);
  for (let k = 0; k < 4; k++) {
    const u = (t * 0.2 + k / 4 + azar(casa.id * 7)) % 1,
      x = w * 0.24 + Math.sin(u * 5 + k) * 6 + u * 14,
      y = alto + techo * 1.26 + 6 + u * 62,
      z = -d * 0.16;
    ctx.globalAlpha = 0.62 * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.arc(v.X(x, y, z), v.Y(x, y, z), (5 + u * 11) * s, 0, TAU);
    v.rellenar(v.tono('#ffffff', noche * 0.7));
  }
  ctx.globalAlpha = 1;
}
