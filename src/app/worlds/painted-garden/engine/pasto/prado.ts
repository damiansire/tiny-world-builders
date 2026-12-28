/*
 * Every tuft of the planet: where it is and what it is like. They are in rows from the back to the front, to
 * paint a piece without looking at all of them, and in cells, to find the ones that move.
 */
import { limitar } from '../../../../drawings/azar';
import { escalon } from '../../../../drawings/pincel';
import { azar, mez, ruido } from '../numeros';
import { CP, NIVEL, R, en } from '../suelo';
import type { Campo, Medidas } from '../tipos';
import { FLUJOS, VARIOS } from './matas';
import { PETALOS, TONOS } from './tintas';

/** Between one tuft and the next, and between one row and the next. */
const DX = 12.5,
  DY = 8.2;
export const NADA = 0,
  LARGA = 1,
  CORTA = 2;

/** The cells, of W × H units each. */
export const W_CELDA = 48,
  H_CELDA = 32,
  COLUMNAS = Math.ceil((2 * R) / W_CELDA) + 1,
  FILAS = Math.ceil((2 * R) / H_CELDA) + 1;
export const columnaDe = (x: number): number => Math.floor((x + R) / W_CELDA);
export const filaDe = (y: number): number => Math.floor((y + R) / H_CELDA);

/** The ground as the grass sees it. */
export interface Suelo extends Medidas {
  readonly z: Campo;
}
/** How much the ground climbs there. */
export const cuestaEn = (z: Campo, x: number, y: number): number =>
  Math.hypot(en(z, x + 8, y) - en(z, x - 8, y), (en(z, x, y + 8) - en(z, x, y - 8)) * CP) / 16;
/** How light the green of a place is: the big patches, the side of the hill and how high it is. */
export function claridad(z: Campo, x: number, y: number, alto: number): number {
  const gx = en(z, x + 9, y) - en(z, x - 9, y),
    gy = en(z, x, y + 9) - en(z, x, y - 9);
  return (
    2.9 +
    (ruido(x / 230, y / 170, 1) - 0.5) * 3.6 +
    (ruido(x / 62, y / 48, 2) - 0.5) * 1.7 +
    ((gx * 0.62 + gy * 0.5) / 18) * 4.5 +
    alto * 0.014
  );
}

/** What each tuft is like. */
export interface Matas {
  readonly Z: Float32Array;
  readonly clase: Uint8Array;
  readonly tono: Uint8Array;
  readonly flujo: Uint8Array;
  readonly talla: Float32Array;
  readonly giro: Float32Array;
  /** The color of its flower, or -1. */
  readonly flor: Int8Array;
}
const crearMatas = (cuantas: number): Matas => ({
  Z: new Float32Array(cuantas),
  clase: new Uint8Array(cuantas),
  tono: new Uint8Array(cuantas),
  flujo: new Uint8Array(cuantas),
  talla: new Float32Array(cuantas),
  giro: new Float32Array(cuantas),
  flor: new Int8Array(cuantas).fill(-1),
});
export type Prado = ReturnType<typeof crearPrado>;
export function crearPrado() {
  const xs: number[] = [],
    ys: number[] = [],
    /** The first tuft of each row. */
    filas: number[] = [];
  for (let j = 0, y = -R; y < R + DY; j++, y += DY) {
    filas.push(xs.length);
    for (let i = 0, x = -R + (j % 2) * DX * 0.5; x < R; i++, x += DX) {
      const px = x + (azar(i, j, 1) - 0.5) * 9,
        py = y + (azar(i, j, 2) - 0.5) * 5;
      if (Math.hypot(px, py) >= R - 3) continue;
      xs.push(px);
      ys.push(py);
    }
  }
  const cuantas = xs.length,
    X = Float32Array.from(xs),
    Y = Float32Array.from(ys),
    variante = Uint8Array.from(xs, (_, k) => Math.floor(azar(k, 3) * VARIOS)),
    /** As they are seen now. */
    matas = crearMatas(cuantas),
    celdas: number[][] = Array.from({ length: COLUMNAS * FILAS }, () => []);
  for (let k = 0; k < cuantas; k++) celdas[filaDe(Y[k]) * COLUMNAS + columnaDe(X[k])].push(k);

  /** Over the edge of a path and over the rim of the planet, the blades fall outwards. */
  function caer(d: Campo, x: number, y: number, camino: number): number {
    const ro = Math.hypot(x, y);
    if (ro > R - 80) return Math.atan2(x, -y) * escalon(R - 80, R - 6, ro);
    if (camino >= 15) return 0;
    const ax = en(d, x + 5, y) - en(d, x - 5, y),
      ay = en(d, x, y + 5) - en(d, x, y - 5),
      deLado = ay < 0 || Math.abs(ax) > Math.abs(ay);
    return limitar(Math.atan2(-ax, ay), -2.4, 2.4) * (1 - camino / 17) * (deLado ? 0.72 : 0.3);
  }
  /** In patches of one color, with some lost ones in between. */
  function florecer(k: number, x: number, y: number, suerte: number): number {
    const enMancha = ruido(x / 95, y / 70, 4) > 0.64;
    if (suerte <= (enMancha ? 0.62 : 0.985)) return -1;
    if (!enMancha || azar(k, 13) > 0.82) return Math.floor(azar(k, 14) * PETALOS.length);
    const cual = Math.trunc(ruido(x / 260 + 9, y / 200, 5) * 6.4 - 0.7);
    return limitar(cual, 0, PETALOS.length - 1);
  }

  return {
    cuantas,
    X,
    Y,
    variante,
    ...matas,
    matas,
    celdas,
    /** Others, for what is painted before anybody sees it. */
    aparte: (): Matas => crearMatas(cuantas),
    /** From now on those tufts are seen as they are in `de`. One array after another: a long path has thousands. */
    mostrar(cuales: Iterable<number>, de: Matas): void {
      const ks = Uint32Array.from(cuales);
      for (const que of Object.keys(matas) as (keyof Matas)[]) {
        const [a, b] = [matas[que], de[que]];
        for (const k of ks) a[k] = b[k];
      }
    },
    /** From which tuft to which one are the rows between two places. */
    entre(y0: number, y1: number): readonly [number, number] {
      const fila = (y: number): number =>
        filas[limitar(Math.floor((y + R) / DY), 0, filas.length)] ?? cuantas;
      return [fila(y0 - DY), fila(y1 + 2 * DY)];
    },
    /** Looks at the ground again and decides what that tuft is like now. */
    mirar(k: number, { z, d, l }: Suelo, donde: Matas = matas): void {
      const { Z, clase, tono, flujo, talla, giro, flor } = donde,
        x = X[k],
        y = Y[k],
        alto = en(z, x, y);
      Z[k] = alto;
      clase[k] = NADA;
      flor[k] = -1;
      if (alto < NIVEL + 0.6) return;
      const camino = en(d, x, y),
        a = azar(k, 11),
        b = azar(k, 12),
        largo = en(l, x, y);
      if (camino < 1 + a * 4 || largo < 0.03) return;
      if (cuestaEn(z, x, y) > 1 && a > 0.1) return;
      const corta = largo < 0.42 + (a - 0.5) * 0.16,
        corriente = 2 + (ruido(x / 190, y / 120, 3) - 0.42) * 5.4 + (b - 0.5) * 1.1;
      clase[k] = corta ? CORTA : LARGA;
      tono[k] = limitar(Math.round(claridad(z, x, y, alto) + (b - 0.5) * 1.3), 0, TONOS - 1);
      flujo[k] = limitar(Math.round(corriente), 0, FLUJOS - 1);
      talla[k] = corta ? 0.9 + a * 0.25 : mez(0.66, 1.16, limitar(largo, 0, 1)) * (0.86 + a * 0.28);
      giro[k] = caer(d, x, y, camino);
      if (camino > 7) flor[k] = florecer(k, x, y, b);
    },
    /** The longest grass around a place: `NADA`, `CORTA` or `LARGA`. */
    hayEn(x: number, y: number): number {
      const suyas = celdas[filaDe(y) * COLUMNAS + columnaDe(x)] ?? [];
      if (suyas.some((k) => matas.clase[k] === LARGA)) return LARGA;
      return suyas.some((k) => matas.clase[k] === CORTA) ? CORTA : NADA;
    },
  };
}
