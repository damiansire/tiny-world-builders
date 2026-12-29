/* The cliffs between one step of the ground and the next: only the part that looks at us. */
import { limitar } from '../../../drawings/azar';
import { TINTA, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ, type Tono } from './luz';
import { R } from './malla';
import { nocheDeAfuera } from './noche';
import type { Region } from './region';
import { ALTURA } from './relieve';
import type { Trazo } from './trazo';

/** For the walls that go up to each step: rock, its foot, the flat top, the grass on the edge and its line. */
export const MUROS = [
  { roca: '#a99bc0', pie: '#8a7ba6', cima: '#aed793', labio: '#6fae7c', orilla: '#4f8f6b' },
  { roca: '#a99bc0', pie: '#8a7ba6', cima: '#bfe0a2', labio: '#7fb888', orilla: '#5b9a74' },
  { roca: '#c3bad6', pie: '#a498c0', cima: '#fbfbff', labio: '#dfe3f4', orilla: '#a9acd0' },
] as const;
const TONOS = 5;

export function crearMuros({ cam }: Camara, { anillosDe }: Trazo, tono: Tono) {
  const { m } = cam,
    /** Pieces of wall by how much light they take, each one as x, y, x, y in the view. */
    paredes = Array.from({ length: TONOS }, (): number[] => []);

  /** Gathers the wall of a step between two depths: 0 is the rim, and 1 the nearest to who looks. */
  function juntar(reg: Region, desde: number, hasta = Infinity): void {
    for (const p of paredes) p.length = 0;
    for (const an of anillosDe(reg)) {
      let ax = 0,
        ay = 0,
        az = 0;
      for (let i = 0; i <= an.length; i += 3) {
        const j = i === an.length ? 0 : i,
          a = an[j],
          b = an[j + 1],
          c = an[j + 2],
          x = m[0] * a + m[1] * b + m[2] * c,
          y = m[3] * a + m[4] * b + m[5] * c,
          z = m[6] * a + m[7] * b + m[8] * c;
        if (i && z > desde && z < hasta) {
          const dx = x - ax,
            dy = y - ay,
            dz = z - az,
            l = Math.hypot(dx, dy, dz) || 1,
            // Out of the hill: the way we walk, turned to the right.
            nx = (dy * z - dz * y) / l,
            ny = (dz * x - dx * z) / l,
            nz = (dx * y - dy * x) / l,
            luz = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2];
          if (nz > 0)
            paredes[limitar(Math.floor(((luz + 0.75) / 1.6) * TONOS), 0, TONOS - 1)].push(
              ax,
              ay,
              x,
              y,
            );
        }
        ax = x;
        ay = y;
        az = z;
      }
    }
  }
  /** Adds some of it to the path, from one height to another. */
  function trazar(ctx: Lienzo, p: readonly number[], h0: number, h1: number): void {
    const a = (R + h0) * cam.E,
      b = (R + h1) * cam.E,
      { cx, cy } = cam;
    // Pieces that follow each other are one strip: forward along the foot, back along the top.
    for (let j = 0; j < p.length;) {
      let k = j;
      while (k + 4 < p.length && p[k + 4] === p[k + 2] && p[k + 5] === p[k + 3]) k += 4;
      ctx.moveTo(cx + p[j] * a, cy - p[j + 1] * a);
      for (let q = j; q <= k; q += 4) ctx.lineTo(cx + p[q + 2] * a, cy - p[q + 3] * a);
      for (let q = k; q >= j; q -= 4) ctx.lineTo(cx + p[q + 2] * b, cy - p[q + 3] * b);
      ctx.lineTo(cx + p[j] * b, cy - p[j + 1] * b);
      j = k + 4;
    }
  }
  /** What was gathered, from one height to another. The night goes over all of it when the ground does not have it. */
  function pintar(
    ctx: Lienzo,
    h0: number,
    h1: number,
    color: string,
    noche?: CanvasGradient,
  ): void {
    paredes.forEach((p, i) => {
      if (!p.length) return;
      ctx.beginPath();
      trazar(ctx, p, h0, h1);
      ctx.fillStyle = tono(color, 0.4 - i * 0.12);
      ctx.fill();
    });
    if (!noche) return;
    ctx.beginPath();
    for (const p of paredes) trazar(ctx, p, h0, h1);
    oscurecer(ctx, noche);
  }
  function oscurecer(ctx: Lienzo, noche: CanvasGradient): void {
    ctx.fillStyle = noche;
    ctx.fill();
  }
  function rayas(ctx: Lienzo, h0: number, h1: number): void {
    const { cx, cy, E } = cam,
      a = (R + h0 + (h1 - h0) * 0.18) * E,
      b = (R + h0 + (h1 - h0) * 0.62) * E;
    ctx.beginPath();
    for (const p of paredes)
      for (let j = 0; j < p.length; j += 12) {
        ctx.moveTo(cx + p[j] * a, cy - p[j + 1] * a);
        ctx.lineTo(cx + p[j] * b, cy - p[j + 1] * b);
      }
    ctx.lineWidth = 2 * E;
    ctx.strokeStyle = 'rgba(70, 52, 104, 0.45)';
    ctx.stroke();
  }

  return {
    /** The walls that go up to step `k`. */
    deFrente(ctx: Lienzo, reg: Region, k: number): void {
      const h0 = ALTURA[k - 1],
        h1 = ALTURA[k],
        { roca, pie, labio } = MUROS[k - 1];
      juntar(reg, -0.02);
      pintar(ctx, h0, h1, roca);
      pintar(ctx, h0, h0 + (h1 - h0) * 0.34, pie);
      rayas(ctx, h0, h1);
      pintar(ctx, h1 - 9, h1, labio);
    },
    /** Adds to the path the walls that go up to step `k` and are nearer than `hondo`, from the middle of the planet. */
    silueta(ctx: Lienzo, reg: Region, k: number, hondo: number): void {
      const h0 = ALTURA[k - 1];
      juntar(reg, hondo / (R + h0));
      for (const p of paredes) trazar(ctx, p, h0, ALTURA[k]);
    },
    /** A hill that is already past the rim but still peeps over it. */
    deAtras(ctx: Lienzo, reg: Region, k: number): void {
      const rp = (R + ALTURA[k]) * cam.E,
        { cima, roca, labio } = MUROS[k - 1];
      let hay = false;
      ctx.beginPath();
      for (const an of anillosDe(reg)) {
        if (!asoma(an)) continue;
        hay = true;
        for (let i = 0; i < an.length; i += 3) {
          const x = cam.cx + (m[0] * an[i] + m[1] * an[i + 1] + m[2] * an[i + 2]) * rp,
            y = cam.cy - (m[3] * an[i] + m[4] * an[i + 1] + m[5] * an[i + 2]) * rp;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.closePath();
      }
      if (!hay) return;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5 * cam.E;
      ctx.strokeStyle = TINTA;
      ctx.stroke();
      const noche = nocheDeAfuera(ctx, cam.cx, cam.cy);
      ctx.fillStyle = cima;
      ctx.fill();
      oscurecer(ctx, noche);
      juntar(reg, -0.6, 0.02);
      pintar(ctx, ALTURA[k - 1], ALTURA[k], roca, noche);
      pintar(ctx, ALTURA[k] - 8, ALTURA[k], labio, noche);
    },
  };
  function asoma(an: Float32Array): boolean {
    for (let i = 0; i < an.length; i += 9) {
      const z = m[6] * an[i] + m[7] * an[i + 1] + m[8] * an[i + 2];
      if (z < 0.02 && z > -0.62) return true;
    }
    return false;
  }
}
