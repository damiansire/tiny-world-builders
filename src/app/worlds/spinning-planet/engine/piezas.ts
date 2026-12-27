/* Pieces that more than one building has: posts, signs, letters. */
import { TINTA, type Lienzo } from '../../../drawings/pincel';
import type { V3 } from './vector';
import type { Volumen } from './volumen';

/** The parts of one thing: where each one is, and what draws it. They are painted from the farthest. */
export function partes(
  v: Volumen,
  lista: readonly (readonly [...V3, (v: Volumen) => void])[],
): void {
  const orden = lista.map(([x, y, z, dibujar]) => ({ d: v.hondo(x, y, z), dibujar }));
  for (const p of orden.sort((a, b) => a.d - b.d)) p.dibujar(v);
}

/** An upright post at (x, z), from one height to another. Its ends are cut flat. */
export function palo(
  v: Volumen,
  x: number,
  z: number,
  [y0, y1]: readonly [number, number],
  ancho = 7,
  color = '#7d4a3a',
): void {
  const { ctx } = v.f;
  ctx.lineCap = 'butt';
  v.vara(
    [
      [x, y0, z],
      [x, y1, z],
    ],
    ancho,
    color,
  );
  ctx.lineCap = 'round';
}
/** A plate that looks to the front. `dibujar` paints on it, around its middle. */
export function cartel(
  v: Volumen,
  [x, y, z]: V3,
  w: number,
  h: number,
  color: string,
  dibujar: (ctx: Lienzo) => void,
): void {
  v.caja([x, y - h / 2, z], [w, h, 7], color);
  if (v.hondo(0, 0, 1) < 0.05) return;
  v.enPared([x, y, z + 3.6], [1, 0, 0], [0, -1, 0]);
  dibujar(v.f.ctx);
  v.recto();
}
export function texto(
  ctx: Lienzo,
  t: string,
  x: number,
  y: number,
  px: number,
  color = TINTA,
): void {
  ctx.font = `800 ${px}px Archivo, 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
