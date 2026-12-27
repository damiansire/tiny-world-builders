/* The line of a path inside its piece, and how high the feet are on it. The drawing and the walk both use it. */
import { limitar } from '../../../drawings/azar';
import { altura } from './mapa';
import { mitad, type Celda } from './tablero';
import type { Dibujo, Punto } from './tipos';
import { entre } from './trazos';

export type Tramo = readonly Punto[];
type Paso = Pick<Dibujo, 'conecta' | 'escaleras' | 'puente' | 'tapan'>;

export const curva = (a: Punto, m: Punto, b: Punto, t: number): Punto => {
  const u = 1 - t,
    en = (k: 0 | 1) => u * u * a[k] + 2 * u * t * m[k] + t * t * b[k];
  return [en(0), en(1)];
};
/** Where a path leaves its piece. It goes in a little under the next one, so that no gap is seen. */
function salida(c: Celda, d: Paso, k: number): Punto {
  const [x, y] = mitad(c, k),
    pasa = d.puente && !d.tapan[k] ? 0 : 0.16;
  return [x + (x - c.x) * pasa, y + (y - c.y) * pasa];
}
/** It only goes through, and bends from side to side. If not, its parts begin in the middle, one for each side. */
export const deLargo = (d: Pick<Dibujo, 'conecta' | 'escaleras'>): boolean =>
  d.conecta.length === 2 && !d.escaleras.length;
export function tramos(c: Celda, d: Paso): readonly Tramo[] {
  const centro: Punto = [c.x, c.y],
    salidas = d.conecta.map((k) => salida(c, d, k));
  // On the water, a dot would have no boards.
  if (!salidas.length && d.puente) return [[0, 2].map((k) => entre(centro, mitad(c, k), 0.6))];
  if (!salidas.length) return [[centro, [c.x + 0.1, c.y]]];
  if (deLargo(d)) {
    const [a, b] = salidas;
    return [Array.from({ length: 13 }, (_, k) => curva(a, centro, b, k / 12))];
  }
  return salidas.map(([x, y]) =>
    Array.from({ length: 7 }, (_, k): Punto => [
      c.x + ((x - c.x) * k) / 6,
      c.y + ((y - c.y) * k) / 6,
    ]),
  );
}
/** How far a point is from the path. */
export function distancia(todos: readonly Tramo[], x: number, y: number): number {
  let menos = Infinity;
  for (const l of todos)
    for (let k = 1; k < l.length; k++) {
      const [ax, ay] = l[k - 1],
        dx = l[k][0] - ax,
        dy = l[k][1] - ay,
        t = limitar(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      menos = Math.min(menos, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
  return menos;
}

/** How high the middle of a crossing over the water is, and of a pier. */
const SUELTO = 3;
type Cubierta = Pick<Dibujo, 'conecta' | 'escaleras' | 'llegan'>;
/**
 * How high the boards of a bridge are. If it only goes through, `t` goes from the first end to the second. If not,
 * from the middle to the end `i`. Where another bridge goes on, both are as high.
 */
export function alturaDelPuente(d: Cubierta, t: number, i: number): number {
  if (!deLargo(d)) return SUELTO + (d.llegan[i] > 1 ? d.llegan[i] - SUELTO : 0) * t;
  const [a, b] = d.llegan,
    // Two bridges in a row are flat. Alone, it is a hump.
    comba = a + b > 20 ? 4 : 17;
  return a + (b - a) * t + Math.sin(t * Math.PI) * comba;
}

/** Steps begin at this much of the way from the middle to the side. */
export const PRIMER_ESCALON = 0.12;
/** Somebody comes in by side `de` and goes out by side `a` (-1: the middle). Where, `t` of the way after. */
export function pisada(
  c: Celda,
  d: Dibujo,
  de: number,
  a: number,
  t: number,
): readonly [x: number, y: number, h: number] {
  const centro: Punto = [c.x, c.y],
    entra = de < 0 ? centro : mitad(c, de),
    sale = a < 0 ? centro : mitad(c, a),
    [x, y] = curva(entra, centro, sale, t),
    lado = t < 0.5 ? de : a,
    lejos = Math.abs(2 * t - 1),
    sube = d.escaleras.find(([k]) => k === lado)?.[1] ?? 0,
    f = limitar((lejos - PRIMER_ESCALON) / (1 - PRIMER_ESCALON), 0, 1);
  if (!d.puente) return [x, y, altura(d.nivel) + sube * f];
  const derecho = d.conecta[0] === de || (de < 0 && d.conecta[1] === a),
    tabla = deLargo(d)
      ? alturaDelPuente(d, derecho ? t : 1 - t, 0)
      : alturaDelPuente(d, lejos, d.conecta.indexOf(lado));
  return [x, y, Math.max(tabla, sube * f)];
}
