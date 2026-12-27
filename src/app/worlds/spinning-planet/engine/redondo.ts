/* Bodies that are round around their axis, balls and trunks. The canvas comes upright, from `deCanto`. */
import { TAU, TINTA } from '../../../drawings/pincel';
import type { V3 } from './vector';
import { LUZ } from './luz';
import type { Volumen } from './volumen';

/** A ring of a stack: its radius and its height. */
export type Anillo = readonly [r: number, y: number];
export type Bola = readonly [...V3, r: number];

/**
 * The outline of a stack of rings. Seen from an angle each ring is an ellipse, and the outline is the curve that
 * wraps them all: for each direction, the ring that reaches the farthest.
 */
export function silueta({ f, cam }: Volumen, anillos: readonly Anillo[], puntos = 9): void {
  const { ctx } = f;
  let N = puntos;
  if (f.s < 0.8 * cam.dpr) N = Math.min(N, 6);
  else if (f.s > 1.6 * cam.dpr) N = Math.round(N * 1.6);
  ctx.beginPath();
  for (const lado of [1, -1])
    for (let i = 0; i <= N; i++) {
      const a = (lado * (-1 + (2 * i) / N) * Math.PI) / 2,
        ca = Math.cos(a),
        sa = Math.sin(a);
      let mejor = -Infinity,
        mx = 0,
        my = 0;
      for (const [r, y] of anillos) {
        const w = Math.hypot(r * ca, r * f.k * sa) || 1e-6,
          alcanza = w - y * f.len * sa;
        if (alcanza <= mejor) continue;
        mejor = alcanza;
        mx = (r * r * ca) / w;
        my = (r * r * f.k * f.k * sa) / w - y * f.len;
      }
      ctx.lineTo(mx * lado, my);
    }
  ctx.closePath();
}
/** The shape that is open now, with its ink. It never gets thinner than a pixel can show. */
export function figura({ f }: Volumen, color: string, ancho = 2.5): void {
  f.ctx.lineWidth = Math.max(ancho, (f.ancho / f.s) * (ancho / 2.5));
  f.ctx.strokeStyle = TINTA;
  f.ctx.stroke();
  f.ctx.fillStyle = color;
  f.ctx.fill();
}
export function anillo({ f }: Volumen, r: number, y: number): void {
  f.ctx.beginPath();
  f.ctx.ellipse(0, -y * f.len, r, r * f.k, 0, 0, TAU);
}
/** A round wall with its lid, and a lit side. */
export function torre(
  v: Volumen,
  abajo: Anillo,
  arriba: Anillo,
  color: string,
  tapa = color,
): void {
  const { f } = v,
    { ctx } = f,
    r = abajo[0];
  silueta(v, [abajo, arriba]);
  figura(v, v.cara(color, 0, 0.2, 0));
  ctx.save();
  ctx.clip();
  ctx.fillStyle = v.deNoche(color, -0.12);
  ctx.fillRect(f.lx < 0 ? -r * 1.2 : r * 0.2, -400, r, 800);
  ctx.restore();
  if (f.uz <= 0) return;
  anillo(v, ...arriba);
  figura(v, v.cara(tapa, 0, 1, 0), 1.8);
}

/** The crown of a tree: balls that are one shape for the ink, with a darker side and a shine each. */
export function copa(
  v: Volumen,
  lista: readonly Bola[],
  base: string,
  medio: string,
  claro: string,
): void {
  const { f, X, Y, hondo } = v,
    { ctx } = f,
    lx = LUZ[0],
    ly = -LUZ[1];
  const bolas = lista
    .map(([x, y, z, r]) => ({ x: X(x, y, z), y: Y(x, y, z), r: r * f.s, z: hondo(x, y, z) }))
    .sort((a, b) => a.z - b.z);
  ctx.beginPath();
  for (const { x, y, r } of bolas) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  v.tinta(f.ancho * 1.9);
  v.rellenar(v.deNoche(base));
  for (const { x, y, r } of bolas) {
    for (const [corre, q, color] of [
      [0, 1, base],
      [0.27, 0.77, medio],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x + lx * r * corre, y + ly * r * corre, r * q, 0, TAU);
      v.rellenar(v.deNoche(color));
    }
  }
  for (const { x, y, r, z } of bolas) {
    if (z <= bolas[0].z && bolas.length > 1) continue;
    ctx.beginPath();
    ctx.ellipse(x + lx * r * 0.55, y + ly * r * 0.55, r * 0.36, r * 0.26, -0.75, 0, TAU);
    v.rellenar(v.deNoche(claro));
  }
}
/** From the ground up to `alto`, wider at the foot. */
export function tronco(v: Volumen, alto: number, w0: number, w1: number, color: string): void {
  const { f, X, Y } = v,
    { ctx } = f,
    l = f.len || 1e-6,
    // One unit to its right, on the screen.
    px = f.uy / l,
    py = -f.ux / l;
  const bx = X(0, -3, 0),
    by = Y(0, -3, 0),
    tx = X(0, alto, 0),
    ty = Y(0, alto, 0),
    mx = (bx + tx) / 2,
    my = (by + ty) / 2,
    cintura = w1 * 0.8;
  ctx.beginPath();
  ctx.moveTo(bx - px * w0, by - py * w0);
  ctx.quadraticCurveTo(mx - px * cintura, my - py * cintura, tx - px * w1, ty - py * w1);
  ctx.lineTo(tx + px * w1, ty + py * w1);
  ctx.quadraticCurveTo(mx + px * cintura, my + py * cintura, bx + px * w0, by + py * w0);
  ctx.closePath();
  v.tinta();
  v.rellenar(v.deNoche(color));
}
/** A ball with its lit side. */
export function esfera(v: Volumen, [x, y, z]: V3, r: number, color: string, brillo: string): void {
  const { f } = v,
    { ctx } = f,
    px = v.X(x, y, z),
    py = v.Y(x, y, z),
    q = r * f.s;
  ctx.beginPath();
  ctx.arc(px, py, q, 0, TAU);
  v.tinta();
  v.rellenar(v.deNoche(color, 0.1));
  ctx.beginPath();
  ctx.arc(px - q * 0.16, py - q * 0.17, q * 0.76, 0, TAU);
  v.rellenar(v.deNoche(color, -0.04));
  ctx.beginPath();
  ctx.ellipse(px - q * 0.38, py - q * 0.42, q * 0.3, q * 0.18, -0.7, 0, TAU);
  v.rellenar(brillo);
}
