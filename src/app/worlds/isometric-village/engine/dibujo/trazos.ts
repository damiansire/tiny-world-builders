/* What every drawing of this world shares: the light, the ink, and shapes made of points. */
import { TAU, TINTA, poligono, type Lienzo } from '../../../../drawings/pincel';
import type { Punto } from '../iso';

export { TAU, TINTA, type Lienzo };
export const MADERA = '#b27a4c',
  VIDRIO = '#ffd96a',
  CREMA = '#fff4e0',
  PIEDRA = '#d9c8a6',
  VERDE_AGUA = '#4fb39c';
export const FLORES = ['#ff8fc0', '#fff3df', '#ffc64f', '#c9a4f5', '#ff7a6b'];

const partes = (color: string): number[] =>
  [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16));
/** Between two colors written as #rrggbb. */
export function mezcla(a: string, b: string, t: number): string {
  const q = partes(b);
  return (
    '#' +
    partes(a)
      .map((v, k) =>
        Math.round(v + (q[k] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
// The sun is warm and low, on the left. What it does not reach turns violet, never grey.
export const luz = (color: string, t = 0.3): string => mezcla(color, '#fff6d2', t);
export const sombra = (color: string, t = 0.24): string => mezcla(color, '#4b2c72', t);

/** How big one unit is now. In every plane of this world, what goes up keeps its size. */
export function escalaDe(c: Lienzo): number {
  const m = c.getTransform();
  return Math.hypot(m.c, m.d);
}
/** Inks the shape that is open. The line has the same width on every face, however much it leans. */
export function trazo(c: Lienzo, ancho = 2, color = TINTA, escala = escalaDe(c)): void {
  const m = c.getTransform();
  c.setTransform(escala, 0, 0, escala, 0, 0);
  c.lineWidth = ancho;
  c.strokeStyle = color;
  c.lineJoin = c.lineCap = 'round';
  c.stroke();
  c.setTransform(m);
}
export function pintar(c: Lienzo, color: string): void {
  c.fillStyle = color;
  c.fill();
}
/** A closed shape. With `ancho`, it has its own ink. */
export function cara(
  c: Lienzo,
  puntos: readonly Punto[],
  color: string,
  ancho = 0,
  tinta = TINTA,
): void {
  poligono(c, puntos);
  pintar(c, color);
  if (ancho) trazo(c, ancho, tinta);
}
export function linea(c: Lienzo, puntos: readonly Punto[], ancho: number, color = TINTA): void {
  c.beginPath();
  for (const [x, y] of puntos) c.lineTo(x, y);
  trazo(c, ancho, color);
}
/** Dark outside and light inside: a stick. */
export function palo(
  c: Lienzo,
  puntos: readonly Punto[],
  fuera: number,
  dentro: number,
  color: string,
): void {
  linea(c, puntos, fuera);
  linea(c, puntos, dentro, color);
}
export function bola(c: Lienzo, x: number, y: number, r: number, color: string, tinta = 0): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (tinta) trazo(c, tinta);
  pintar(c, color);
}
export function ovalo(
  c: Lienzo,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  giro = 0,
): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, giro, 0, TAU);
  pintar(c, color);
}
interface Tinta {
  readonly tinta?: number;
  readonly de?: string;
}
/** A box with round corners. */
export function placa(
  c: Lienzo,
  [x, y, w, h]: readonly [x: number, y: number, w: number, h: number],
  r: number,
  color: string,
  { tinta = 0, de = TINTA }: Tinta = {},
): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (tinta) trazo(c, tinta * 2, de);
  pintar(c, color);
}
/** What `dentro` paints stays inside of the shape. */
export function recortar(c: Lienzo, forma: () => void, dentro: () => void): void {
  c.save();
  forma();
  c.clip();
  dentro();
  c.restore();
}
export function escribir(
  c: Lienzo,
  texto: string,
  x: number,
  y: number,
  alto: number,
  color = TINTA,
): void {
  c.fillStyle = color;
  c.font = `800 ${alto}px "Segoe UI", system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(texto, x, y);
}
