/* What has volume: boxes, walls and round towers. */
import { poligono } from '../../../../drawings/pincel';
import { P, R2, type Punto } from '../iso';
import { TAU, cara, linea, luz, pintar, recortar, sombra, trazo, type Lienzo } from './trazos';

/** From one corner to the other. */
export type Caja = readonly [
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z0: number,
  z1: number,
];
interface OpcionesDeCaja {
  readonly tinta?: number;
  readonly tapa?: string;
  readonly izq?: string;
  readonly der?: string;
}
/** Only the three faces that are seen. The left one has the sun. */
export function caja(
  c: Lienzo,
  [x0, y0, x1, y1, z0, z1]: Caja,
  color: string,
  o: OpcionesDeCaja = {},
): void {
  const { tinta = 1.6, tapa = luz(color, 0.36), izq = color, der = sombra(color, 0.26) } = o,
    a = P(x0, y1, z0),
    b = P(x1, y1, z0),
    d = P(x1, y0, z0),
    A = P(x0, y1, z1),
    B = P(x1, y1, z1),
    D = P(x1, y0, z1),
    fondo = P(x0, y0, z1);
  if (tinta) {
    poligono(c, [a, b, d, D, fondo, A]);
    trazo(c, tinta * 2);
  }
  cara(c, [a, b, B, A], izq);
  cara(c, [b, d, D, B], der);
  cara(c, [fondo, D, B, A], tapa);
  if (!tinta) return;
  linea(c, [A, B, D], tinta * 0.55, sombra(color, 0.55));
  linea(c, [B, b], tinta * 0.55, sombra(color, 0.55));
}

/** Which way a wall looks: to the left, where the sun is, or to the right. */
export type Lado = 'i' | 'd';
/** A plane that somebody can draw on as if it was a sheet of paper: u to the right, and -z up. */
export interface Lamina {
  tono(color: string, t?: number): string;
  en(c: Lienzo, dibujar: () => void): void;
}
/** A wall that is seen. `u` goes to the right along it, `z` up, and `d` out of the wall. */
export class Pared implements Lamina {
  constructor(
    readonly lado: Lado,
    private readonly x: number,
    private readonly y: number,
    private readonly z: number,
    readonly largo: number,
  ) {}
  p(u: number, z = 0, d = 0): Punto {
    return this.lado === 'i'
      ? P(this.x + u, this.y + d, this.z + z)
      : P(this.x + d, this.y - u, this.z + z);
  }
  tono(color: string, t = 0.24): string {
    return this.lado === 'i' ? color : sombra(color, t);
  }
  en(c: Lienzo, dibujar: () => void): void {
    c.save();
    c.transform(1, this.lado === 'i' ? 0.5 : -0.5, 0, 1, ...this.p(0));
    dibujar();
    c.restore();
  }
  /** A box that sticks out of the wall. */
  caja(
    c: Lienzo,
    [u0, u1, z0, z1, d0, d1]: readonly [number, number, number, number, number, number],
    color: string,
    o?: OpcionesDeCaja,
  ): void {
    const { x, y, z } = this;
    caja(
      c,
      this.lado === 'i'
        ? [x + u0, y + d0, x + u1, y + d1, z + z0, z + z1]
        : [x + d0, y - u1, x + d1, y - u0, z + z0, z + z1],
      color,
      o,
    );
  }
}
/** The two walls that are seen of a block that goes `a` to each side of (x, y). */
export const dosParedes = (a: number, z: number, x = 0, y = 0): readonly [Pared, Pared] => [
  new Pared('i', x - a, y + a, z, a * 2),
  new Pared('d', x + a, y + a, z, a * 2),
];

/** Where a cylinder is on the canvas: the middle of its top and of its foot, and how wide it gets. */
export interface Redondo {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly R: number;
}
interface OpcionesDeCilindro {
  readonly tinta?: number;
  /** How much its belly sticks out. */
  readonly panza?: number;
  /** The color of its top. With null there is no top. */
  readonly tapa?: string | null;
  readonly dentro?: (q: Redondo) => void;
}
/** A round body that stands at (x, y): `r0` below and `r1` above. */
export function cilindro(
  c: Lienzo,
  [x, y]: Punto,
  [r0, r1]: readonly [abajo: number, arriba: number],
  [z0, z1]: readonly [number, number],
  color: string,
  { tinta = 2.2, panza = 0, tapa = luz(color, 0.36), dentro }: OpcionesDeCilindro = {},
): void {
  const [bx, by] = P(x, y, z0),
    [ax, ay] = P(x, y, z1),
    medio = (ay + by) / 2,
    ancho = ((r0 + r1) / 2) * R2 + panza,
    R = Math.max(r0, r1) * R2 + panza,
    alto = by - ay + R;
  const forma = (): void => {
    c.beginPath();
    c.moveTo(ax - r1 * R2, ay);
    c.quadraticCurveTo(ax - ancho, medio, bx - r0 * R2, by);
    c.ellipse(bx, by, r0 * R2, r0 / R2, 0, Math.PI, 0, true);
    c.quadraticCurveTo(ax + ancho, medio, ax + r1 * R2, ay);
    c.ellipse(ax, ay, r1 * R2, r1 / R2, 0, 0, Math.PI, false);
    c.closePath();
  };
  forma();
  if (tinta) trazo(c, tinta * 2);
  pintar(c, color);
  recortar(c, forma, () => {
    c.beginPath();
    c.moveTo(ax - R * 0.72, ay - R);
    c.quadraticCurveTo(ax - R * 0.66 - panza, medio, bx - R * 0.72, ay + alto + 9);
    c.lineTo(bx - R * 0.4, ay + alto + 9);
    c.quadraticCurveTo(ax - R * 0.4, medio, ax - R * 0.4, ay - R);
    pintar(c, luz(color, 0.4));
    c.fillStyle = sombra(color, 0.2);
    c.fillRect(ax + R * 0.22, ay - R, R, alto + R * 2);
    c.fillStyle = sombra(color, 0.36);
    c.fillRect(ax + R * 0.66, ay - R, R, alto + R * 2);
    dentro?.({ ax, ay, bx, by, R });
  });
  if (tapa === null) return;
  c.beginPath();
  c.ellipse(ax, ay, r1 * R2, r1 / R2, 0, 0, TAU);
  pintar(c, tapa);
  if (tinta) trazo(c, tinta * 0.55, sombra(color, 0.6));
}
/** The lines between the stones of a round foot. */
export function juntas(
  c: Lienzo,
  { bx, ay, R }: Redondo,
  n: number,
  alto: number,
  color: string,
): void {
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI,
      x = bx + Math.cos(a) * R,
      y = ay + (Math.sin(a) * R) / 2;
    linea(
      c,
      [
        [x, y],
        [x, y + alto],
      ],
      1,
      color,
    );
  }
}
/** Draws on a round wall, where it looks to `grados`: 45 is to the front. */
export function enCilindro(
  c: Lienzo,
  r: number,
  grados: number,
  z: number,
  dibujar: () => void,
): void {
  const a = (grados * Math.PI) / 180,
    seno = Math.sin(a),
    coseno = Math.cos(a);
  c.save();
  // Divided, so that a door keeps its width wherever it looks.
  c.transform((seno + coseno) / 1.28, (seno - coseno) / 2.56, 0, 1, ...P(r * coseno, r * seno, z));
  dibujar();
  c.restore();
}
