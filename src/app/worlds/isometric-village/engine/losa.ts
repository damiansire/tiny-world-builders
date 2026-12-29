/* What is under the grass: a small planet cut in half, with rings that shrink as they go down. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import { P, U, type Punto } from './iso';
import { puntoDelBorde } from './mapa';
import type { Lienzo } from './tipos';
import { cristal } from './dibujo/plantas';
import { ovalo } from './dibujo/trazos';

/** How deep it goes, and the box that the whole land takes, both seen at zoom 1. */
const HONDO = 420;
export const CAJA = { x0: -1130, x1: 1130, y0: -500, y1: 720 };

const N = 260;
/** The edge of the grass, in units of the ground. */
const BORDE: readonly Punto[] = Array.from({ length: N }, (_, k) => {
  const [x, y] = puntoDelBorde((k / N) * TAU);
  return [x * U, y * U];
});
/** How much the planet has shrunk at that depth. */
const encoge = (hondo: number): number => Math.sqrt(Math.max(0, 1 - (hondo / HONDO) ** 2));
/** The cut at a depth. With `onda` it goes up and down, as the layers of the earth do. */
function anillo(hondo: number, onda = 0): Path2D {
  const e = encoge(hondo),
    camino = new Path2D();
  BORDE.forEach(([x, y], k) => {
    const baja = onda && onda * (Math.sin(k * 0.29) + 0.6 * Math.sin(k * 0.71 + onda)),
      p = P(x * e, y * e, -hondo - baja);
    camino.lineTo(...p);
  });
  camino.closePath();
  return camino;
}
/** How far one from another the places of an outline are. */
const PASO = 2;
/**
 * All that the cuts down to a depth cover, as one outline: the highest and the lowest place of each column. They lie one
 * over the other, each one nearly as big as the picture, and to paint them all stops a phone for a while.
 */
function hastaLoHondo(hondo: number): Path2D {
  const n = Math.ceil((CAJA.x1 - CAJA.x0) / PASO) + 1,
    arriba = new Float64Array(n).fill(Infinity),
    abajo = new Float64Array(n).fill(-Infinity),
    camino = new Path2D();
  let menor = Infinity,
    mayor = -Infinity;
  const mira = (k: number, y: number): void => {
    arriba[k] = Math.min(arriba[k], y);
    abajo[k] = Math.max(abajo[k], y);
  };
  for (let h = 0; h < hondo; h += 9) {
    const e = encoge(h),
      puntos = BORDE.map(([x, y]) => P(x * e, y * e, -h));
    puntos.forEach(([x0, y0], i) => {
      const [x1, y1] = puntos[(i + 1) % N],
        [a, b] = [Math.min(x0, x1), Math.max(x0, x1)];
      menor = Math.min(menor, a);
      mayor = Math.max(mayor, b);
      for (let k = Math.ceil((a - CAJA.x0) / PASO); CAJA.x0 + k * PASO <= b; k++)
        mira(k, y0 + ((y1 - y0) * (CAJA.x0 + k * PASO - x0)) / (x1 - x0 || 1));
    });
  }
  const suyas = [...arriba.keys()].filter((k) => arriba[k] <= abajo[k]),
    x = (k: number) => CAJA.x0 + k * PASO,
    // Its two ends fall between two columns.
    [primera, ultima] = [suyas[0], suyas[suyas.length - 1]];
  camino.moveTo(menor, (arriba[primera] + abajo[primera]) / 2);
  for (const k of suyas) camino.lineTo(x(k), arriba[k]);
  camino.lineTo(mayor, (arriba[ultima] + abajo[ultima]) / 2);
  for (const k of suyas.reverse()) camino.lineTo(x(k), abajo[k]);
  camino.closePath();
  return camino;
}
/** The grass. Everything on the ground is painted inside of it. */
export const crearPasto = (): Path2D => anillo(0);

/** From the deepest one: down to where, its color, and its waves. */
const CAPAS = [
  [HONDO - 1, '#4a3c78', 0],
  [330, '#574889', 9],
  [225, '#6a5a9c', 8],
  [150, '#7d5d74', 6],
  [92, '#9a6650', 5],
  [54, '#b87f58', 4],
  [24, '#7c5140', 2],
] as const;
/** Where they are around, how deep, and how big. */
const CRATERES = [
  [2.35, 215, 34],
  [1.75, 285, 46],
  [1.1, 230, 30],
  [0.72, 190, 26],
  [2.75, 170, 22],
  [1.42, 205, 20],
] as const;
const GEMAS = [
  [2.05, 150, 1.5],
  [1.98, 170, 1],
  [0.95, 165, 1.3],
  [2.62, 120, 1.1],
  [0.42, 100, 1.1],
  [1.55, 178, 1.2],
] as const;

/** They are the same for every scale. */
let SILUETA: Path2D | null = null,
  FORMAS: readonly Path2D[] | null = null;
export function pintarLosa(c: Lienzo): void {
  SILUETA ??= hastaLoHondo(HONDO);
  FORMAS ??= CAPAS.map(([hondo, , onda]) => {
    const forma = hastaLoHondo(hondo);
    forma.addPath(anillo(hondo, onda));
    return forma;
  });
  c.lineWidth = 6;
  c.strokeStyle = TINTA;
  c.lineJoin = 'round';
  c.stroke(SILUETA);
  CAPAS.forEach(([, color], k) => {
    c.fillStyle = color;
    c.fill(FORMAS![k]);
  });
  c.save();
  c.clip(SILUETA);
  luces(c);
  for (const [a, hondo, r] of CRATERES) crater(c, enLaPared(a, hondo), r);
  for (let k = 0; k < 90; k++) piedrita(c, k);
  for (const [a, hondo, e] of GEMAS) {
    c.save();
    c.translate(...enLaPared(a, hondo));
    c.scale(e, e);
    cristal(c);
    c.restore();
  }
  c.restore();
  flecos(c);
}
/** A point of the wall that is seen, at an angle of the edge. */
function enLaPared(a: number, hondo: number): Punto {
  const [x, y] = puntoDelBorde(a, encoge(hondo));
  return P(x * U, y * U, -hondo);
}
/** The sun comes from the left also down here. */
function luces(c: Lienzo): void {
  const { x0, x1, y1 } = CAJA;
  const banda = (color: string, x: number, curva: readonly [number, number, number]): void => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, -300);
    c.bezierCurveTo(curva[0], 100, curva[1], 420, curva[2], y1);
    c.lineTo(x, y1);
    c.fill();
  };
  for (let k = 0; k < 9; k++) {
    const u = k / 9;
    banda('rgba(255,214,150,.035)', x0, [-1000 + 620 * u, -760 + 640 * u, -420 + 560 * u]);
    banda('rgba(38,18,84,.05)', x1, [1010 - 760 * u, 820 - 780 * u, 560 - 700 * u]);
  }
}
function crater(c: Lienzo, [x, y]: Punto, r: number): void {
  ovalo(c, x, y, r, r * 0.6, 'rgba(36,22,78,.38)');
  ovalo(c, x + r * 0.05, y + r * 0.1, r * 0.84, r * 0.44, 'rgba(36,22,78,.3)');
  c.beginPath();
  c.ellipse(x, y, r, r * 0.6, 0, 0.3, 2.6);
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(190,170,232,.5)';
  c.stroke();
}
function piedrita(c: Lienzo, k: number): void {
  const hondo = 36 + azar(k * 7.7) * 96,
    [x, y] = enLaPared(0.05 + azar(k * 3.1) * 3.04, hondo),
    r = 5 + azar(k * 2.3) * 9,
    color = hondo < 60 ? '#d3a071' : hondo < 92 ? '#b98263' : '#9a7a8c';
  ovalo(c, x, y, r, r * 0.66, color, (azar(k) - 0.5) * 0.7);
  ovalo(c, x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.25, 'rgba(255,240,214,.4)', -0.3);
}
/** The grass hangs over the earth, in three rows. */
function flecos(c: Lienzo): void {
  for (const [color, base, cuelga, s] of [
    ['#5b9a69', 9, 17, 1],
    ['#76b577', 6, 11, 2.4],
    ['#93cb86', 3, 6, 4],
  ] as const) {
    c.beginPath();
    BORDE.forEach(([gx, gy], k) => {
      if (Math.sin((k / N) * TAU) < -0.1) return;
      const [x, y] = P(gx, gy),
        largo =
          base +
          cuelga *
            (0.5 + 0.5 * Math.sin(k * 0.53 + s)) *
            (0.5 + 0.5 * Math.sin(k * 0.171 + s * 2)) +
          4 * azar(k * 5.1 + s);
      c.moveTo(x + 7, y);
      c.ellipse(x, y, 7 + 3 * azar(k + s), largo, 0, 0, TAU);
    });
    c.fillStyle = color;
    c.fill();
  }
}
