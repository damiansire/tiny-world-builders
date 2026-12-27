/* The shape of a house: its floors, its roof, and the opening of each one of its rooms. */
import type { Casa, Estilo, Punto } from './tipos';

/** One floor, how deep a room is, the thickness of a wall, a column of windows. */
export const H = 150,
  D = 130,
  G = 16,
  MOD = 122;
/** The step under the house, and the floor between two rooms. */
export const PLINTO = 18,
  LOSA = 14;
export const PISOS_TOPE = 3,
  COLS_TOPE = 7,
  /** As narrow as the narrowest one of the beginning: it can always lose what was added to it. */
  COLS_MINIMO = 4;
const GROSOR_TECHO = 20;

export const anchoDe = (casa: Casa): number => casa.cols * MOD;
/** Its middle is the 0: this is how far its walls are. */
export const mitadDe = (casa: Casa): number => anchoDe(casa) / 2;
/** From the ground to the top of its walls. */
export const altoDe = (casa: Casa): number => PLINTO + casa.pisos * H;

const ALTO_TECHO: Readonly<Record<Estilo, (ancho: number) => number>> = {
  gema: (w) => 104 + w * 0.1,
  hongo: (w) => 112 + w * 0.17,
  taller: () => 78,
};
export const altoTecho = (casa: Casa): number => ALTO_TECHO[casa.estilo](anchoDe(casa));

/** The outside of the roof, from left to right. Up is positive, from the top of the walls. */
export function siluetaTecho(casa: Casa): readonly Punto[] {
  const T = altoTecho(casa),
    pared = mitadDe(casa) + G;
  if (casa.estilo === 'gema') {
    const e = pared + 34;
    return [
      [-e, 0],
      [-e * 0.8, T * 0.44],
      [-e * 0.44, T],
      [e * 0.44, T],
      [e * 0.8, T * 0.44],
      [e, 0],
    ];
  }
  if (casa.estilo === 'taller') {
    const e = pared + 30;
    return [
      [-e, -6],
      [-e * 0.84, T],
      [e * 0.84, T],
      [e, -6],
    ];
  }
  const e = pared + 46;
  return Array.from({ length: 41 }, (_, k) => {
    const t = k / 40,
      u = 1 - t;
    return [-e * u ** 3 - 3 * e * u * u * t + 3 * e * u * t * t + e * t ** 3, 4 * T * u * t];
  });
}
/** How high a line is at `x`. */
export function alturaDe(linea: readonly Punto[], x: number): number {
  for (let k = 1; k < linea.length; k++) {
    const [ax, ay] = linea[k - 1],
      [bx, by] = linea[k];
    if (x >= ax && x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return 0;
}
/** The opening of a room, from its floor on the left, over its ceiling, to its floor on the right. */
export function perfil(casa: Casa, p: number): readonly Punto[] {
  const m = mitadDe(casa);
  if (p < casa.pisos - 1)
    return [
      [-m, 0],
      [-m, H - LOSA],
      [m, H - LOSA],
      [m, 0],
    ];
  const techo = siluetaTecho(casa),
    borde = H + alturaDe(techo, -m) - GROSOR_TECHO,
    adentro = techo
      .filter(([x]) => Math.abs(x) < m - 4)
      .map(([x, y]): Punto => [x, H + y - GROSOR_TECHO]);
  return [[-m, 0], [-m, borde], ...adentro, [m, borde], [m, 0]];
}
/** How high the ceiling is at `x`. */
export function cielorraso(casa: Casa, p: number, x: number): number {
  if (p < casa.pisos - 1) return H - LOSA;
  return H + alturaDe(siluetaTecho(casa), x) - GROSOR_TECHO;
}

export const ESCALERA = { largo: 152, fondo: 42, pasos: 10 } as const;

const columnaDeLaPuerta = (casa: Casa): number => Math.floor(casa.cols / 2);
export const xDeLaPuerta = (casa: Casa): number =>
  (columnaDeLaPuerta(casa) + 0.5 - casa.cols / 2) * MOD;
/** A window of the front, in column `k` of floor `p`. */
export interface Vano {
  readonly x: number;
  readonly y: number;
  readonly p: number;
  readonly k: number;
}
/** One in each column of each floor, but where the door is. */
export function ventanasDelFrente(casa: Casa): readonly Vano[] {
  return Array.from({ length: casa.pisos * casa.cols }, (_, n) => {
    const p = Math.floor(n / casa.cols),
      k = n % casa.cols;
    return { x: (k + 0.5 - casa.cols / 2) * MOD, y: -PLINTO - p * H - 82, p, k };
  }).filter(({ p, k }) => p > 0 || k !== columnaDeLaPuerta(casa));
}

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** The box of everything that is painted of a house. Down is positive here, as on the screen. */
export function cajaDe(casa: Casa): Caja {
  const b = mitadDe(casa) + G + 74,
    alto = altoDe(casa) + altoTecho(casa) + 84;
  return { x: -b, y: -alto, w: 2 * b, h: alto + 26 };
}
