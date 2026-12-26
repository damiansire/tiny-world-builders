/*
 * The outline of some squares, as if it was drawn by hand. It is what hides the grid: the squares are hard, and
 * every edge that is seen has round corners and trembles.
 */
import { U, P, type Punto } from './iso';
import { celda, xDe, yDe } from './mapa';
import type { Celdas } from './tipos';

/** A closed line, in units of the ground. The outside is always on the same side. */
export type Lazo = readonly Punto[];
interface Lado {
  readonly de: Punto;
  readonly a: Punto;
}
interface Esquina {
  readonly p: Punto;
  /** The way it comes, and the way it goes on. */
  readonly d0: Punto;
  readonly d1: Punto;
}
interface OpcionesDeContorno {
  /** How far inside of the squares it goes, in squares. Below zero, outside. */
  readonly margen?: number;
  /** How round its corners are, in squares. */
  readonly radio?: number;
}
/** How far apart the points of a straight stretch are. */
const CADA = 16;

export function contorno(
  celdas: Celdas,
  { margen = 0, radio = 0.46 }: OpcionesDeContorno = {},
): readonly Lazo[] {
  return enCadena(ladosDe(celdas)).flatMap((lados) => {
    const esquinas = esquinasDe(lados, margen);
    return esquinas.length < 3 ? [] : [redondear(esquinas, radio * U).map(temblar)];
  });
}
/** The sides with nothing beyond, by the corner where they begin. The squares are always on their right. */
function ladosDe(celdas: Celdas): Map<number, Lado[]> {
  const salen = new Map<number, Lado[]>();
  const pone = (x0: number, y0: number, x1: number, y1: number): void => {
    const c = celda(x0, y0),
      lado: Lado = { de: [x0, y0], a: [x1, y1] };
    salen.set(c, [...(salen.get(c) ?? []), lado]);
  };
  for (const c of celdas) {
    const x = xDe(c),
      y = yDe(c),
      hay = (a: number, b: number): boolean => celdas.has(celda(x + a, y + b));
    if (!hay(0, -1)) pone(x, y, x + 1, y);
    if (!hay(1, 0)) pone(x + 1, y, x + 1, y + 1);
    if (!hay(0, 1)) pone(x + 1, y + 1, x, y + 1);
    if (!hay(-1, 0)) pone(x, y + 1, x, y);
  }
  return salen;
}
const rumbo = ({ de, a }: Lado): Punto => [a[0] - de[0], a[1] - de[1]];
function enCadena(salen: Map<number, Lado[]>): readonly (readonly Lado[])[] {
  const lazos: Lado[][] = [];
  for (const lista of salen.values())
    while (lista.length) {
      let ultimo = lista.pop()!;
      const lazo = [ultimo];
      for (;;) {
        const siguen = salen.get(celda(...ultimo.a));
        if (!siguen?.length) break;
        // Where two squares only touch at a corner it turns towards its own one: they stay apart.
        const [dx, dy] = rumbo(ultimo),
          suyo = siguen.findIndex((l) => rumbo(l)[0] === -dy && rumbo(l)[1] === dx);
        // Its own one was the first: it is closed, and what is left there is of the other square.
        if (suyo < 0 && celda(...ultimo.a) === celda(...lazo[0].de)) break;
        [ultimo] = siguen.splice(Math.max(0, suyo), 1);
        lazo.push(ultimo);
      }
      lazos.push(lazo);
    }
  return lazos;
}
/** Only where it turns, moved inside by `margen`. */
function esquinasDe(lados: readonly Lado[], margen: number): readonly Esquina[] {
  return lados.flatMap((lado, k) => {
    const d0 = rumbo(lados.at(k - 1)!),
      d1 = rumbo(lado);
    if (d0[0] === d1[0] && d0[1] === d1[1]) return [];
    const x = lado.de[0] - margen * (d0[1] + d1[1]),
      y = lado.de[1] + margen * (d0[0] + d1[0]);
    return [{ p: [x * U, y * U], d0, d1 }];
  });
}
const largo = (a: Punto, b: Punto): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
function redondear(esquinas: readonly Esquina[], radio: number): readonly Punto[] {
  const n = esquinas.length,
    en = (k: number): Esquina => esquinas[(k + n) % n],
    /** A corner never takes more than half of a side. */
    radioDe = (k: number): number =>
      Math.min(radio, largo(en(k).p, en(k - 1).p) / 2, largo(en(k).p, en(k + 1).p) / 2);
  const puntos: Punto[] = [];
  for (let k = 0; k < n; k++) {
    const { p, d0, d1 } = en(k),
      r = radioDe(k),
      entra: Punto = [p[0] - d0[0] * r, p[1] - d0[1] * r],
      sale: Punto = [p[0] + d1[0] * r, p[1] + d1[1] * r];
    for (let q = 0; q <= 5; q++) {
      const t = q / 5,
        u = 1 - t,
        curva = (i: 0 | 1): number => u * u * entra[i] + 2 * u * t * p[i] + t * t * sale[i];
      puntos.push([curva(0), curva(1)]);
    }
    const siguiente = en(k + 1).p,
      r1 = radioDe(k + 1);
    puntos.push(...recta(sale, [siguiente[0] - d1[0] * r1, siguiente[1] - d1[1] * r1]));
  }
  return puntos;
}
/**
 * The points between two that are on one line. They are always at the same places of the ground, and not at
 * equal parts of the stretch: when it grows on one end, the other end does not move.
 */
function recta(a: Punto, b: Punto): readonly Punto[] {
  const i = a[0] === b[0] ? 1 : 0,
    signo = Math.sign(b[i] - a[i]),
    puntos: Punto[] = [];
  if (!signo) return puntos;
  let v = (signo > 0 ? Math.floor(a[i] / CADA) + 1 : Math.ceil(a[i] / CADA) - 1) * CADA;
  for (; (b[i] - v) * signo > 1; v += CADA * signo)
    if ((v - a[i]) * signo > 1) puntos.push(i ? [a[0], v] : [v, a[1]]);
  return puntos;
}
/** No edge of the ground is a ruler. It only depends on the place, so edges that meet tremble together. */
const temblar = ([x, y]: Punto): Punto => [
  x + 1.7 * Math.sin(y * 0.071 + x * 0.013) + 0.9 * Math.sin(y * 0.19 + 2),
  y + 1.7 * Math.sin(x * 0.067 + y * 0.017 + 1) + 0.9 * Math.sin(x * 0.17 + 4),
];

/** The lines as they are seen at the height z, moved by (dx, dy) along the ground. */
export function trazar(lazos: readonly Lazo[], z = 0, dx = 0, dy = 0): Path2D {
  const camino = new Path2D();
  for (const lazo of lazos) {
    lazo.forEach(([x, y], k) => {
      const [sx, sy] = P(x + dx, y + dy, z);
      if (k) camino.lineTo(sx, sy);
      else camino.moveTo(sx, sy);
    });
    camino.closePath();
  }
  return camino;
}
