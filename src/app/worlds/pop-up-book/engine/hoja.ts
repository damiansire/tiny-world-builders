/* Shapes on the ground, and a sheet of card glued there. They are drawn through a projection `P`. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import { P0, type Proyeccion } from './camara';
import { lienzo } from './papel';
import type { Lienzo, Linea, Punto, Rect } from './tipos';

/** A picture that lives in the units of `P0`. */
export interface Capa {
  readonly img: HTMLCanvasElement;
  readonly caja: Rect;
}
export function capa([x, y, w, h]: Rect, e: number, dibujar: (g: Lienzo) => void): Capa {
  const img = lienzo(w * e, h * e),
    g = img.getContext('2d')!;
  g.setTransform(e, 0, 0, e, -x * e, -y * e);
  dibujar(g);
  return { img, caja: [x, y, w, h] };
}

/** Closed lines, all of them at the same height. */
export function trazar(
  g: Lienzo,
  P: Proyeccion,
  lineas: readonly Linea[],
  h: number,
  dx = 0,
  dy = 0,
): void {
  g.beginPath();
  for (const l of lineas) {
    l.forEach(([x, z], k) => {
      const [u, v] = P(x, z, h);
      if (k) g.lineTo(u + dx, v + dy);
      else g.moveTo(u + dx, v + dy);
    });
    g.closePath();
  }
}
/** The box that some lines fill: left, top, right and bottom. */
export function limites(lineas: readonly Linea[], h: number): Rect {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const l of lineas)
    for (const [x, z] of l) {
      const [u, v] = P0(x, z, h);
      x0 = Math.min(x0, u);
      y0 = Math.min(y0, v);
      x1 = Math.max(x1, u);
      y1 = Math.max(y1, v);
    }
  return [x0, y0, x1, y1];
}
/** A circle that lies on the ground. */
export function redondel(g: Lienzo, x: number, z: number, h: number, r: number, chato = 1): void {
  g.beginPath();
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * TAU;
    g.lineTo(...P0(x + Math.cos(a) * r, z + Math.sin(a) * r * chato, h));
  }
  g.closePath();
}
/** A closed shape without corners, that goes near its points. */
export function blando(g: Lienzo, p: readonly (readonly [number, number])[]): void {
  const medio = (k: number): Punto => {
    const [a, b] = [p[k % p.length], p[(k + 1) % p.length]];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  g.beginPath();
  g.moveTo(...medio(p.length - 1));
  p.forEach((q, k) => g.quadraticCurveTo(...q, ...medio(k)));
  g.closePath();
}

/** What the lines cover when they go down so many units: a small wall for each piece, all of them turning one way. */
function canto(g: Lienzo, lineas: readonly Linea[], h: number, baja: number): void {
  g.beginPath();
  for (const l of lineas) {
    let [u0, v0] = P0(...l[l.length - 1], h);
    for (const [x, z] of l) {
      const [u1, v1] = P0(x, z, h),
        [[a, b], [c, d]] = u0 < u1 ? [[u0, v0], [u1, v1]] : [[u1, v1], [u0, v0]]; // prettier-ignore
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.lineTo(c, d + baja);
      g.lineTo(a, b + baja);
      g.closePath();
      [u0, v0] = [u1, v1];
    }
  }
}

/** The color of its face, of the ply under it and of the one in the shadow. */
export type Colores = readonly [cara: string, claro: string, oscuro: string];
/** The land, from the first sheet to the snow. */
export const SUELO: readonly Colores[] = [
  ['#9ccb95', '#7db488', '#578c72'],
  ['#b3d99a', '#93c088', '#64977a'],
  ['#d0e5a0', '#abc987', '#7ba076'],
  ['#c9bcdc', '#a898c4', '#7b6a9c'],
  ['#fdf9f4', '#dcd3e6', '#a99cc4'],
];
/**
 * One sheet of card, from below: its shadow, its thickness in two plies, its ink, its face with what is
 * printed on it, and the pale line where the scissors went.
 */
export function pegarHoja(
  g: Lienzo,
  lineas: readonly Linea[],
  h: number,
  [cara, claro, oscuro]: Colores,
  grosor: number,
  impreso?: () => void,
): void {
  const forma = (dx = 0, dy = 0): void => trazar(g, P0, lineas, h, dx, dy);
  g.lineJoin = 'round';
  for (const [dx, dy] of [
    [15, 9],
    [7, 4],
  ]) {
    forma(dx, grosor + dy);
    g.fillStyle = 'rgba(34, 21, 63, .16)';
    g.fill('evenodd');
  }
  forma(0, grosor);
  g.strokeStyle = TINTA;
  g.lineWidth = 3.4;
  g.stroke();
  // Only its edge, one ply over the other: the face covers the rest, and a sheet is nearly as big as the page.
  for (const [baja, color] of [
    [grosor, oscuro],
    [grosor * 0.5, claro],
  ] as const) {
    canto(g, lineas, h, baja);
    g.fillStyle = color;
    g.fill();
  }
  forma();
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = cara;
  g.fill('evenodd');
  g.save();
  g.clip('evenodd');
  impreso?.();
  // The clip keeps only the half of the line that is on the sheet.
  forma();
  g.strokeStyle = 'rgba(255, 251, 232, .78)';
  g.lineWidth = 7;
  g.stroke();
  g.restore();
}

/** A line of ink that trembles as a hand does: always the same way. */
export function tiembla(
  g: Lienzo,
  puntos: readonly (readonly [number, number])[],
  cerrada = false,
): void {
  g.beginPath();
  for (const [u, v] of puntos)
    g.lineTo(u + (azar(u * 0.37 + v) - 0.5) * 2, v + (azar(v * 0.41 + u) - 0.5) * 2);
  if (cerrada) g.closePath();
}
