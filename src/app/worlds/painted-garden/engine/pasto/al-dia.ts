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

export function crearAlDia(pintura: Pick<Pintura, 'pintar'>) {
  const sucios = new Uint8Array(QN * QN).fill(1),
    bocetos = new Uint8Array(QN * QN),
    /** Each sample as it was when its squares were painted: many small changes add up to a big one. */
    visto = { z: new Float32Array(N * N), d: new Float32Array(N * N), l: new Float32Array(N * N) };
  let hecho: PorPintar | null = null,
    pintadoEn = -Infinity;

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

  /** Paints the squares that `vale` says, joined in the biggest pieces. */
  function pintar(que: PorPintar, vale: (i: number, j: number) => boolean, boceto: boolean): void {
    const falta = (i: number, j: number): boolean => sucios[j * QN + i] === 1 && vale(i, j);
    for (let j = 0; j < QN; j++)
      for (let i = 0; i < QN; i++) {
        if (!falta(i, j)) continue;
        let i1 = i,
          j1 = j;
        while (i1 + 1 < QN && falta(i1 + 1, j)) i1++;
        const entera = (fila: number): boolean => {
          for (let q = i; q <= i1; q++) if (!falta(q, fila)) return false;
          return true;
        };
        while (j1 + 1 < QN && entera(j1 + 1)) j1++;
        limpiar(que, i, j, i1, j1, boceto);
      }
  }
  function limpiar(
    que: PorPintar,
    i0: number,
    j0: number,
    i1: number,
    j1: number,
    boceto: boolean,
  ): void {
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        sucios[j * QN + i] = 0;
        bocetos[j * QN + i] = boceto ? 1 : 0;
      }
    const caja: Caja = [X0 + i0 * Q, X0 + j0 * Q, X0 + (i1 + 1) * Q, X0 + (j1 + 1) * Q];
    pintura.pintar(que, caja, boceto);
  }
  /** A few of the ones that are not seen, so that they are ready when the camera gets there. */
  function adelantar(que: PorPintar): boolean {
    let quedan = POR_CUADRO;
    for (let j = 0; j < QN && quedan > 0; j++)
      for (let i = 0; i < QN && quedan > 0; i++) {
        if (!sucios[j * QN + i]) continue;
        let i1 = i;
        while (i1 - i + 1 < DE_UNA && i1 + 1 < QN && sucios[j * QN + i1 + 1]) i1++;
        limpiar(que, i, j, i1, j, false);
        quedan -= i1 - i + 1;
      }
    return quedan < POR_CUADRO;
  }

  return {
    /**
     * What is seen is painted now, and the rest little by little. With `tirando`, as a sketch: it is painted
     * well when the hand lets go. Says whether something is still to be done.
     */
    poner(que: PorPintar, [x0, y0, x1, y1]: Caja, tirando: boolean, ms: number): boolean {
      if (tirando && que !== hecho && ms - pintadoEn < CADA_MS) return true;
      if (que !== hecho) {
        if (hecho) comparar(que, hecho);
        else {
          visto.z.set(que.z);
          visto.d.set(que.d);
          visto.l.set(que.l);
        }
        hecho = que;
        pintadoEn = ms;
      }
      if (!tirando)
        bocetos.forEach((es, k) => {
          if (es) sucios[k] = 1;
        });
      if (!sucios.includes(1)) return false;
      const [i0, i1, j0, j1] = [x0, x1, y0, y1].map(cuadroDe);
      pintar(que, (i, j) => i >= i0 && i <= i1 && j >= j0 && j <= j1, tirando);
      return tirando || adelantar(que);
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
