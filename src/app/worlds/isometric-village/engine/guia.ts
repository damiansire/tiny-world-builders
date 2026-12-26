/*
 * What is seen on the ground while there is a tool in the hand. A dot in each corner, and the squares only near
 * the hand: a whole chess board would hide the grass.
 */
import { TAU } from '../../../drawings/pincel';
import type { Ser } from './cosa';
import type { Cosas } from './cosas';
import { lugar, nivelDeCasa } from './derivar';
import { ESCALON, NIVEL_DEL_AGUA, P, U, type Punto } from './iso';
import { CELDAS, EN_OBRA, alto, bloque, celda, xDe, yDe } from './mapa';
import type { Mundo } from './mundo';
import type { Recuadro } from './suelo';
import type { Lienzo, Lugar } from './tipos';
import { alturaDelPuente } from './dibujo/pasos';
import { linea, pintar, trazo } from './dibujo/trazos';

const CREMA = '#fffdec',
  ALREDEDOR = 3,
  /** An order that nothing on the ground has. */
  DELANTE = 1000;
/** Where the hand is over the ground, in squares: `x` and `y` are its square, and `fx` and `fy` its point. */
export interface Apuntado extends Lugar {
  readonly fx: number;
  readonly fy: number;
}
export type Guia = ReturnType<typeof crearGuia>;

/** The top of a square, or the water in it. */
export const superficie = (mundo: Mundo, c: number): number => {
  const h = alto(mundo.terreno(), c);
  return h < 0 ? NIVEL_DEL_AGUA : h * ESCALON;
};
/** Leaves open the shape of `n` by `n` squares, with round corners and `margen` inside of its edge. */
function rombo(c: Lienzo, { x, y }: Lugar, n: number, z: number, margen: number): void {
  const en = (a: number, b: number): Punto => P((x + a) * U, (y + b) * U, z),
    [i, f] = [margen, n - margen],
    esquinas = [en(i, i), en(f, i), en(f, f), en(i, f)],
    medio = (a: Punto, b: Punto): Punto => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    hacia = (a: Punto, b: Punto): Punto => {
      const t = 0.72 / n;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
  c.beginPath();
  esquinas.forEach((q, k) => {
    const antes = medio(q, esquinas[(k + 3) % 4]),
      despues = medio(q, esquinas[(k + 1) % 4]);
    c.lineTo(...hacia(q, antes));
    c.quadraticCurveTo(...q, ...hacia(q, despues));
  });
  c.closePath();
}
/** How long a square jumps. */
const BRINCO = 0.42;
interface Brinco {
  readonly en: Lugar;
  readonly z: number;
  readonly desde: number;
}
export function crearGuia(mundo: Mundo, { delSuelo }: Cosas, quieto: () => boolean) {
  /** From 0 to 1, how much of the grid is seen. */
  let seVe = 0,
    brincos: Brinco[] = [];
  /** Right over the ground of `n` by `n` squares, and under all that stands on it or nearer. */
  const sobreElSuelo = (donde: Lugar, n: number, dibujar: (c: Lienzo) => void): Ser => ({
    en: [0, 0],
    orden: Math.max(...bloque(donde, n).map(delSuelo())) + 0.005,
    dibujar,
  });
  const punto = (c: Lienzo, s: number): void => {
    const [x, y] = P(xDe(s) * U, yDe(s) * U, superficie(mundo, s));
    c.moveTo(x + 3.6, y);
    c.ellipse(x, y, 3.6, 2, 0, 0, TAU);
  };
  const pintarPuntos = (c: Lienzo): void => {
    c.globalAlpha = 0.75 * seVe;
    pintar(c, CREMA);
    c.globalAlpha = 1;
  };
  const cuadros = ({ x: cx, y: cy, fx, fy }: Apuntado): Ser[] =>
    bloque({ x: cx - ALREDEDOR, y: cy - ALREDEDOR }, ALREDEDOR * 2 + 1).flatMap((s) => {
      const donde = lugar(s),
        lejos = Math.hypot(donde.x + 0.5 - fx, donde.y + 0.5 - fy);
      if (!CELDAS.has(s) || EN_OBRA.has(s) || lejos > 3.2) return [];
      const dibujar = (c: Lienzo): void => {
        rombo(c, donde, 1, superficie(mundo, s), 0.06);
        c.globalAlpha = 0.8 * seVe * (1 - lejos / 3.4);
        trazo(c, 1.8, CREMA);
      };
      return [sobreElSuelo(donde, 1, dibujar)];
    });
  const brinco = ({ en, z, desde }: Brinco, t: number): Ser =>
    sobreElSuelo(en, 1, (c) => {
      const q = (t - desde) / BRINCO;
      rombo(c, en, 1, z + Math.sin(q * Math.PI) * 13, 0.05 + 0.1 * q);
      c.globalAlpha = 1 - q;
      pintar(c, 'rgba(255,250,225,.55)');
      trazo(c, 2.4, '#fffdf0');
    });
  /** `n` by `n` squares. With `mal`, that it cannot be. */
  const marca = (
    donde: Lugar,
    n: number,
    z: number,
    { mal = false, color = 'rgba(255,250,225,.5)' } = {},
  ): Ser =>
    sobreElSuelo(donde, n, (c) => {
      rombo(c, donde, n, z, 0.04);
      pintar(c, mal ? 'rgba(255,110,96,.42)' : color);
      trazo(c, 3, mal ? '#d8433f' : '#fffdf0');
    });
  return {
    marca,
    /** The square under the hand or, when it is of a house, all the ground of that house. */
    cuadro(p: Lugar, como?: Parameters<typeof marca>[3]): Ser {
      const c = celda(p.x, p.y),
        casa = mundo.ocupadas().get(c),
        puente = mundo.puentes().get(c);
      if (casa) return marca(casa, 2, nivelDeCasa(mundo.terreno(), casa) * ESCALON, como);
      // Of a bridge, its boards.
      const z = puente ? alturaDelPuente(puente.n, (puente.j + 0.5) * U) : superficie(mundo, c);
      return marca(p, 1, z, como);
    },
    /** Up or down, over the middle of a square. */
    flecha: ({ x, y }: Lugar, z: number, sube: boolean, t: number): Ser => ({
      en: P((x + 0.5) * U, (y + 0.5) * U, z + (sube ? 8 : 4) + 4 * Math.sin(t * 5)),
      orden: DELANTE,
      dibujar(c) {
        const s = sube ? 5 : -5,
          puntos: readonly Punto[] = [[-9, s], [0, -s], [9, s]]; // prettier-ignore
        linea(c, puntos, 7);
        linea(c, puntos, 3.6, '#ffe08a');
      },
    }),
    /** A square answers to the hand with a little jump. */
    brincar(c: number, t: number): void {
      if (quieto()) return;
      brincos.push({ en: lugar(c), z: superficie(mundo, c), desde: t });
      if (brincos.length > 40) brincos.shift();
    },
    avanzar(t: number, dt: number, conHerramienta: boolean): void {
      const quiere = conHerramienta ? 1 : 0;
      seVe += (quiere - seVe) * (quieto() ? 1 : Math.min(1, dt * 9));
      if (Math.abs(quiere - seVe) < 0.02) seVe = quiere;
      brincos = brincos.filter((b) => t - b.desde < BRINCO);
    },
    ocupada: () => brincos.length > 0 || (seVe > 0 && seVe < 1),
    /** The corners of all the squares that are seen. */
    puntos(c: Lienzo, { x0, x1, y0, y1 }: Recuadro): void {
      if (!seVe) return;
      c.beginPath();
      for (const s of CELDAS) {
        const [x, y] = P(xDe(s) * U, yDe(s) * U);
        if (EN_OBRA.has(s) || x < x0 - 50 || x > x1 + 50 || y < y0 - 40 || y > y1 + 100) continue;
        punto(c, s);
      }
      pintarPuntos(c);
    },
    /** The same for one that was just painted again over the others. */
    sobreTapa(c: Lienzo, s: number): void {
      if (!seVe || EN_OBRA.has(s)) return;
      c.beginPath();
      punto(c, s);
      pintarPuntos(c);
    },
    seres: (t: number, en: Apuntado | null): Ser[] => [
      ...(seVe && en ? cuadros(en) : []),
      ...brincos.map((b) => brinco(b, t)),
    ],
  };
}
