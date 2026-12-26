/* The plants of each piece: what the seed became, and what grows alone where there is room. */
import { azar } from '../../../drawings/azar';
import { altura } from './mapa';
import type { NombreDePlanta } from './plantas';
import { punto, type Celda } from './tablero';
import type { Brote, Dibujo } from './tipos';

export interface Adorno {
  readonly planta: NombreDePlanta;
  readonly x: number;
  readonly y: number;
  readonly h: number;
  /** Its size, and which one of its kind it is. */
  readonly e: number;
  readonly v: number;
}
/** Puts a plant at (u, v) of the piece. */
type Pone = (planta: NombreDePlanta, u: number, v: number, e?: number, cual?: number) => void;
/** A number of this piece, between 0 and 1, and the same one as something that goes to both sides. */
type Suerte = (k: number) => number;

const BROTES: Readonly<
  Partial<Record<Brote, (pon: Pone, a: Suerte, j: Suerte, d: Dibujo) => void>>
> = {
  bosque(pon, a, j) {
    pon(a(9) < 0.5 ? 'alamo' : 'redondo', 0.3 + j(1), 0.24 + j(2), 0.95);
    pon(a(8) < 0.25 ? 'ambar' : 'redondo', 0.74 + j(3), 0.44 + j(4));
    pon(a(7) < 0.4 ? 'cerezo' : 'manzano', 0.36 + j(5), 0.76 + j(6), 0.92);
    pon('arbusto', 0.78, 0.84, 0.9);
  },
  pinos(pon, _, j, d) {
    const pino = d.nivel >= 5 ? 'nevado' : 'pino';
    pon(pino, 0.3 + j(1), 0.3 + j(2), 0.9);
    pon(pino, 0.72 + j(3), 0.42 + j(4), 0.75);
    pon(pino, 0.46 + j(5), 0.76 + j(6));
  },
  manzano: (pon, _, j) => frutal('manzano', pon, j),
  cerezo: (pon, _, j) => frutal('cerezo', pon, j),
  sauce(pon, _, j) {
    pon('sauce', 0.5 + j(1), 0.5 + j(2), 0.95);
    pon('pasto', 0.2, 0.8);
    pon('flores', 0.8, 0.82);
  },
  jardin(pon) {
    pon('flores', 0.2, 0.25);
    pon('grande', 0.5, 0.5, 1, 0);
    pon('flores', 0.8, 0.6);
    pon('arbusto', 0.24, 0.8, 0.8, 3);
    pon('flores', 0.62, 0.86);
  },
  juncos(pon, _a, _j, d) {
    if (d.puente) {
      // The boards go through the middle: what grows there stays in the corners.
      pon('junco', 0.1, 0.12, 0.95);
      pon('junco', 0.9, 0.1, 0.85);
      pon('junco', 0.12, 0.9, 0.9);
      return;
    }
    pon('nenufar', 0.55, 0.5, 0.8);
    pon('junco', 0.2, 0.3);
    pon('junco', 0.82, 0.62, 0.9);
    pon('junco', 0.32, 0.74, 1.1);
  },
  nenufares(pon) {
    pon('nenufar', 0.36, 0.4, 0.95);
    pon('nenufar', 0.68, 0.68, 0.8);
  },
  macetas(pon) {
    pon('maceta', 0.14, 0.2);
    pon('maceta', 0.86, 0.8);
  },
};
function frutal(planta: 'manzano' | 'cerezo', pon: Pone, j: Suerte): void {
  pon(planta, 0.5 + j(1), 0.46 + j(2), 1.06);
  pon('flores', 0.2, 0.7);
  pon('pasto', 0.78, 0.78);
  pon('arbusto', 0.82, 0.3 + j(4), 0.75);
}

function loQueSaleSolo(pon: Pone, a: Suerte, d: Dibujo): void {
  if (d.nivel === 0) {
    if (a(1) < 0.3) pon('nenufar', 0.3 + a(2) * 0.4, 0.3 + a(3) * 0.4, 0.7);
    return;
  }
  const nieve = d.nivel === 5,
    piedra = nieve ? 0.6 : d.nivel > 2 ? 0.5 : 0.1;
  if (!nieve) {
    if (a(1) < 0.62) pon('pasto', 0.18 + a(2) * 0.6, 0.18 + a(3) * 0.6, 0.8 + a(4) * 0.4);
    if (a(5) < 0.5) pon('pasto', 0.18 + a(6) * 0.6, 0.3 + a(7) * 0.5, 0.7 + a(8) * 0.4);
    if (a(9) < 0.42 && d.nivel < 4) pon('flores', 0.2 + a(10) * 0.6, 0.2 + a(11) * 0.6);
    if (a(12) < 0.16) pon('arbusto', 0.3 + a(13) * 0.4, 0.3 + a(14) * 0.4, 0.8);
  }
  if (a(15) < piedra) pon('piedra', 0.2 + a(16) * 0.6, 0.2 + a(17) * 0.6);
}
/** A path that only goes through has some grass at its sides. */
function alBordeDelCamino(pon: Pone, a: Suerte, d: Dibujo): void {
  if (d.escaleras.length || d.plaza.length || d.conecta.length > 2 || d.brota) return;
  if (a(20) < 0.6) pon('pasto', 0.08 + a(21) * 0.1, 0.12 + a(22) * 0.7, 0.75);
  if (a(23) < 0.4) pon('flores', 0.9, 0.2 + a(24) * 0.6, 0.8);
}

export function adornosDe(c: Celda, d: Dibujo): readonly Adorno[] {
  const out: Adorno[] = [],
    h = altura(d.nivel),
    a: Suerte = (k) => azar(c.id * 13.7 + k * 3.1),
    j: Suerte = (k) => (a(k) - 0.5) * 0.16;
  const pon: Pone = (planta, u, v, e = 1, cual = Math.floor(a(u * 9 + v * 5) * 12)) => {
    const [x, y] = punto(c, u, v);
    out.push({ planta, x, y, h, e, v: cual });
  };
  BROTES[d.brota]?.(pon, a, j, d);
  if (d.que === '' && !d.brota) loQueSaleSolo(pon, a, d);
  if (d.farol) pon('farol', 0.24, 0.3, 0.95);
  if (d.que === 'camino' && !d.puente) alBordeDelCamino(pon, a, d);
  // From the back to the front: they are stamped in this order.
  return out.sort((p, q) => p.y - q.y);
}
