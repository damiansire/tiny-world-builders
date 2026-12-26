/* The shades. The sun is low on the left, so everything casts its own to the right and a little to us. */
import { TAU } from '../../../drawings/pincel';
import { P, type Punto } from './iso';
import type { Lienzo } from './tipos';

/** How far a shade goes along the ground for each unit of height. */
export const SOL: Punto = [0.62, -0.2];
export const COLOR_DE_SOMBRA = 'rgba(54,58,120,.27)';

/** The foot of what casts it, how high that is, and on which height it falls. All in units of the ground. */
export interface Sombra {
  readonly pie: readonly Punto[];
  readonly h: number;
  readonly z: number;
  /** Its top, from the middle of its foot. The same as its foot when it is not said. */
  readonly arriba?: readonly Punto[];
  /** Only the crown of a tree and its trunk: the light goes under it. */
  readonly copa?: number;
}

export function redondo(x: number, y: number, r: number, n = 14): readonly Punto[] {
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TAU;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
}
/** A square with its middle at (x, y) that goes `a` and `b` to each side. */
export const cuadrado = (x: number, y: number, a: number, b = a): readonly Punto[] => [
  [x - a, y - b],
  [x + a, y - b],
  [x + a, y + b],
  [x - a, y + b],
];

/** The smallest shape without dents that has all the points inside. */
export function envolver(puntos: readonly Punto[]): readonly Punto[] {
  const orden = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mitad = (lista: readonly Punto[]): Punto[] => {
    const fila: Punto[] = [];
    for (const p of lista) {
      while (fila.length > 1 && gira(fila.at(-2)!, fila.at(-1)!, p) <= 0) fila.pop();
      fila.push(p);
    }
    return fila.slice(0, -1);
  };
  return [...mitad(orden), ...mitad(orden.reverse())];
}
const gira = (o: Punto, a: Punto, b: Punto): number =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** All of them at once: where two shades meet it is not darker. */
export function pintarSombras(c: Lienzo, sombras: readonly Sombra[]): void {
  const largas = new Path2D(),
    pies = new Path2D();
  const agregar = (camino: Path2D, puntos: readonly Punto[], z: number): void => {
    envolver(puntos).forEach(([x, y], k) => {
      const [sx, sy] = P(x, y, z);
      if (k) camino.lineTo(sx, sy);
      else camino.moveTo(sx, sy);
    });
    camino.closePath();
  };
  for (const { pie, h, z, arriba = pie, copa } of sombras) {
    const lejos = copa ? 0.62 : 1,
      mover = (ps: readonly Punto[]): readonly Punto[] =>
        ps.map(([x, y]) => [x + SOL[0] * h * lejos, y + SOL[1] * h * lejos]);
    if (copa) {
      const [x, y] = medio(pie),
        tronco = redondo(x, y, 5, 6);
      agregar(largas, mover(redondo(x, y, copa)), z);
      agregar(largas, [...tronco, ...mover(tronco)], z);
    } else agregar(largas, [...pie, ...mover(arriba)], z);
    agregar(pies, copa ? pie : agrandar(pie, 4), z);
  }
  c.fillStyle = COLOR_DE_SOMBRA;
  c.fill(largas);
  c.fillStyle = 'rgba(54,48,100,.2)';
  c.fill(pies);
}
/** The dark where it touches the ground goes a little farther than its foot. */
function agrandar(ps: readonly Punto[], cuanto: number): readonly Punto[] {
  const [mx, my] = medio(ps);
  return ps.map(([x, y]) => {
    const e = 1 + cuanto / Math.max(1, Math.hypot(x - mx, y - my));
    return [mx + (x - mx) * e, my + (y - my) * e];
  });
}
const medio = (ps: readonly Punto[]): Punto => [
  ps.reduce((n, p) => n + p[0], 0) / ps.length,
  ps.reduce((n, p) => n + p[1], 0) / ps.length,
];
