/* Keeps the painting of the ground up to date: only the squares where something is not as it was painted. */
import { limitar } from '../../../../drawings/azar';
import { CP, CZ, G, N, O, en } from '../suelo';
import type { Caja, Campo, Losas, Peldano, Plaza } from '../tipos';
import { LADO, X0 } from './pedazo';
import type { Pintura, PorPintar } from './pintura';

/** The side of a square, and how many there are in a row. */
const Q = 118,
  QN = Math.ceil(LADO / Q);
/** Under these, nobody sees that a sample changed: its height, how long its grass is, and how far a path is. */
const SE_VE_Z = 0.3,
  SE_VE_L = 0.03,
  SE_VE_D = 0.7,
  LEJOS_DEL_CAMINO = 30;
/** A hill that is being pulled is painted this often: more is not seen. */
const CADA_MS = 42;
/** How many squares that nobody sees yet are painted in one frame, and in one go. */
const POR_CUADRO = 9,
  DE_UNA = 3;
/** What was already painted can wait: each frame paints for this long, in pieces of this many squares a side. */
const UN_RATO_MS = 4,
  PIEZA = 2;

/** What is painted again little by little, and seen all at once. */
interface Tanda {
  readonly que: PorPintar;
  /** The room of all of it, its squares, and the boxes in which it is painted. */
  readonly todo: Caja;
  readonly cuadros: readonly number[];
  readonly cajas: readonly Caja[];
  listas: number;
}

export type AlDia = ReturnType<typeof crearAlDia>;
export function crearAlDia(pintura: Pick<Pintura, 'pintar' | 'pintarAparte' | 'pasar'>) {
  const sucios = new Uint8Array(QN * QN).fill(1),
    bocetos = new Uint8Array(QN * QN),
    /** The ones that were painted some time. */
    pintados = new Uint8Array(QN * QN),
    /** Each sample as it was when its squares were painted: many small changes add up to a big one. */
    visto = { z: new Float32Array(N * N), d: new Float32Array(N * N), l: new Float32Array(N * N) };
  let hecho: PorPintar | null = null,
    pintadoEn = -Infinity,
    tanda: Tanda | null = null,
    /** Some height is not the one of the painting. Everything that stands is already on the new one. */
    seMueve = false,
    /** How long a square took the last time. */
    porCuadro = 0,
    pinto = false;

  const cuadroDe = (x: number): number => limitar(Math.floor((x - X0) / Q), 0, QN - 1);
  function manchar(x0: number, y0: number, x1: number, y1: number): void {
    const i1 = cuadroDe(x1),
      j1 = cuadroDe(y1);
    for (let j = cuadroDe(y0); j <= j1; j++)
      for (let i = cuadroDe(x0); i <= i1; i++) sucios[j * QN + i] = 1;
  }
  function compararMuestras({ z, d, l }: PorPintar): void {
    const poner = (de: Campo, a: Campo, k: number): void => {
      a[k] = de[k];
    };
    for (let k = 0; k < N * N; k++) {
      // A pull moves a few hundreds of them, and all the others are as they were.
      if (z[k] === visto.z[k] && d[k] === visto.d[k] && l[k] === visto.l[k]) continue;
      const cambiaElCamino =
        Math.abs(d[k] - visto.d[k]) >= SE_VE_D && Math.min(d[k], visto.d[k]) <= LEJOS_DEL_CAMINO;
      if (
        Math.abs(z[k] - visto.z[k]) < SE_VE_Z &&
        Math.abs(l[k] - visto.l[k]) < SE_VE_L &&
        !cambiaElCamino
      )
        continue;
      const x = O + (k % N) * G,
        y = O + Math.floor(k / N) * G,
        seVe = y - z[k] * CZ,
        seVeia = y - visto.z[k] * CZ;
      manchar(x - 26, Math.min(seVe, seVeia) - 32, x + 26, Math.max(seVe, seVeia) + 24);
      if (Math.abs(z[k] - visto.z[k]) >= SE_VE_Z) seMueve = true;
      poner(z, visto.z, k);
      poner(d, visto.d, k);
      poner(l, visto.l, k);
    }
  }
  /** Calls `fn` with the ones that are only in one of the two lists. */
  function distintas<T>(
    a: readonly T[],
    b: readonly T[],
    clave: (o: T) => string,
    fn: (o: T) => void,
  ): void {
    const quedan = new Map(b.map((o) => [clave(o), o]));
    for (const o of a) if (!quedan.delete(clave(o))) fn(o);
    quedan.forEach(fn);
  }
  function comparar(ahora: PorPintar, antes: PorPintar): void {
    compararMuestras(ahora);
    distintas(plazasDe(ahora), plazasDe(antes), claveDePlaza, ({ x, y, z, r }) => {
      const seVe = y - z * CZ;
      manchar(x - r - 16, seVe - r * CP - 16, x + r + 16, seVe + r * CP + 16);
    });
    distintas(ahora.peldanos, antes.peldanos, claveDePeldano, ({ x, y, z }) =>
      manchar(x - 32, y - z * CZ - 32, x + 32, y - z * CZ + 32),
    );
    if (ahora.losas !== antes.losas)
      distintas(piedrasDe(ahora.losas), piedrasDe(antes.losas), String, ([x, y]) => {
        const seVe = y - en(ahora.z, x, y) * CZ;
        manchar(x - 20, seVe - 20, x + 20, seVe + 20);
      });
  }

  type Vale = (k: number, i: number, j: number) => boolean;
  /** The squares that `vale` says, joined in pieces that are as big as they can be, up to `tope` squares a side. */
  function juntar(vale: Vale, tope = QN): number[][] {
    const libres = Array.from({ length: QN * QN }, (_, k) => vale(k, k % QN, Math.floor(k / QN))),
      piezas: number[][] = [];
    const caben = (i0: number, i1: number, j: number): boolean => {
      if (i1 >= QN || j >= QN) return false;
      for (let i = i0; i <= i1; i++) if (!libres[j * QN + i]) return false;
      return true;
    };
    for (let j = 0; j < QN; j++)
      for (let i = 0; i < QN; i++) {
        if (!libres[j * QN + i]) continue;
        let i1 = i,
          j1 = j;
        while (i1 - i + 1 < tope && caben(i1 + 1, i1 + 1, j)) i1++;
        while (j1 - j + 1 < tope && caben(i, i1, j1 + 1)) j1++;
        const pieza: number[] = [];
        for (let q = j; q <= j1; q++)
          for (let p = i; p <= i1; p++) {
            libres[q * QN + p] = false;
            pieza.push(q * QN + p);
          }
        piezas.push(pieza);
      }
    return piezas;
  }
  /** The box around some squares, that are in order. */
  function cajaDe(cuadros: readonly number[]): Caja {
    const columnas = cuadros.map((k) => k % QN),
      fila = (k: number): number => X0 + Math.floor(k / QN) * Q;
    return [
      X0 + Math.min(...columnas) * Q,
      fila(cuadros[0]),
      X0 + (Math.max(...columnas) + 1) * Q,
      fila(cuadros[cuadros.length - 1]) + Q,
    ];
  }
  function quedaron(cuadros: readonly number[], boceto: boolean): void {
    for (const k of cuadros) {
      sucios[k] = 0;
      bocetos[k] = boceto ? 1 : 0;
      pintados[k] = 1;
    }
  }
  /** Says whether there was something to paint. With `rapido`, what would take too long is only a sketch. */
  function pintarYa(que: PorPintar, vale: Vale, boceto: boolean, rapido = false): boolean {
    const piezas = juntar(vale),
      cuantos = piezas.flat().length,
      empezo = performance.now(),
      esBoceto = boceto || (rapido && cuantos * porCuadro > UN_RATO_MS);
    for (const pieza of piezas) {
      pintura.pintar(que, cajaDe(pieza), esBoceto);
      quedaron(pieza, esBoceto);
    }
    if (cuantos && !esBoceto) porCuadro = (performance.now() - empezo) / cuantos;
    return cuantos > 0;
  }
  /**
   * The first ones take longer than the others: the time of a square is the one of the last that were painted. But one
   * where nothing grows takes no time, and does not say how long the others do.
   */
  function cronometrar(cuantos: number, f: () => void): void {
    const empezo = performance.now();
    f();
    porCuadro = Math.max((performance.now() - empezo) / cuantos, porCuadro / 2);
  }
  function empezarTanda(que: PorPintar, vale: Vale): void {
    const piezas = juntar(vale, PIEZA),
      cuadros = piezas.flat().sort((a, b) => a - b);
    if (!piezas.length) return;
    // They are clean from now on. What changes in the meantime is compared when all of them are shown.
    quedaron(cuadros, false);
    tanda = { que, todo: cajaDe(cuadros), cuadros, cajas: piezas.map(cajaDe), listas: 0 };
  }
  function seguirTanda({ que, todo, cajas }: Tanda, desde: number): void {
    const porCaja = tanda!.cuadros.length / cajas.length;
    do cronometrar(porCaja, () => pintura.pintarAparte(que, cajas[tanda!.listas++], todo));
    while (tanda!.listas < cajas.length && performance.now() - desde < UN_RATO_MS);
    if (tanda!.listas < cajas.length) return;
    pintura.pasar(cajas, todo);
    tanda = null;
  }
  /** A few of the ones that are not seen, so that they are ready when the camera gets there. */
  function adelantar(que: PorPintar): void {
    let quedan = POR_CUADRO;
    const falta = (k: number): boolean => k < QN * QN && (sucios[k] === 1 || bocetos[k] === 1);
    for (let k = 0; k < QN * QN && quedan > 0; k++) {
      if (!falta(k)) continue;
      const pieza = [k];
      while (pieza.length < DE_UNA && (k + pieza.length) % QN && falta(k + pieza.length))
        pieza.push(k + pieza.length);
      // Not timed: the last ones are the corners, out of the planet.
      pintura.pintar(que, cajaDe(pieza), false);
      quedaron(pieza, false);
      quedan -= pieza.length;
    }
  }

  return {
    /** Whether something had to be painted at once in this frame. */
    pinto: () => pinto,
    /**
     * What was never painted, or has another height, is painted now: something stands on it. The rest of what is
     * seen is painted aside and changes all at once, and what is not seen goes last. While the hand is
     * `tirando`, what is painted now is a sketch. Says whether something is still to be done.
     */
    poner(que: PorPintar, [x0, y0, x1, y1]: Caja, tirando: boolean, ms: number): boolean {
      pinto = false;
      if (tirando && que !== hecho && ms - pintadoEn < CADA_MS) return true;
      if (tanda && que.z !== hecho?.z) {
        for (const k of tanda.cuadros) sucios[k] = 1;
        tanda = null;
      }
      if (que !== hecho && !tanda) {
        if (hecho) comparar(que, hecho);
        else {
          visto.z.set(que.z);
          visto.d.set(que.d);
          visto.l.set(que.l);
        }
        hecho = que;
        pintadoEn = ms;
      }
      const ahora = hecho!,
        [i0, i1, j0, j1] = [x0, x1, y0, y1].map(cuadroDe),
        seVe: Vale = (_k, i, j) => i >= i0 && i <= i1 && j >= j0 && j <= j1,
        nuevas = pintarYa(ahora, (k, i, j) => !pintados[k] && seVe(k, i, j), tirando),
        movidas =
          (tirando || seMueve) &&
          pintarYa(ahora, (k, i, j) => sucios[k] === 1 && seVe(k, i, j), tirando, true);
      seMueve = false;
      pinto = nuevas || movidas;
      if (!nuevas && !movidas && !tirando) {
        if (!tanda) empezarTanda(ahora, (k, i, j) => !!(sucios[k] || bocetos[k]) && seVe(k, i, j));
        if (tanda) seguirTanda(tanda, performance.now());
        else adelantar(ahora);
      }
      return (
        nuevas ||
        movidas ||
        !!tanda ||
        que !== ahora ||
        sucios.includes(1) ||
        (!tirando && bocetos.includes(1))
      );
    },
  };
}
/** Which stone of which house is where: all of it changes how it is painted. */
const piedrasDe = (losas: readonly Losas[]) =>
  losas.flatMap(({ id, puntos }) => puntos.map(([x, y], k) => [x, y, k, id] as const));
/** A square is painted in one piece: all of it goes up and down with its middle, however far the hill is from its edge. */
const plazasDe = ({ plazas, z }: PorPintar) => plazas.map((p) => ({ ...p, z: en(z, p.x, p.y) }));
const claveDePlaza = ({ x, y, z, r, brazos }: Plaza & { readonly z: number }): string =>
  [Math.trunc(x), Math.trunc(y), Math.round(z / SE_VE_Z), r, brazos].join();
const claveDePeldano = ({ x, y, z }: Peldano): string => [x, y, z].map(Math.trunc).join();
