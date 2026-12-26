/* The light of the hills: each place gets the one of its slope and the long shadow of the hill beside it. */
import { limitar } from '../../../../drawings/azar';
import { crearHoja, soltarHoja } from '../lienzo';
import { mez } from '../numeros';
import { CP, CZ, G, N, NIVEL } from '../suelo';
import type { Campo } from '../tipos';

/** It is as wide as the grid, and has two rows for each one of it. */
const ALTO = 2 * N,
  FILA = (N * G) / ALTO;
/** How many samples a shadow reaches, and how much lower it is on each one. */
const LARGO = 13,
  BAJA = 0.46;
/** How much light a flat place has. */
const LLANO = 0.715;

export function crearRelieve() {
  const hoja = crearHoja(N, ALTO),
    pixeles = hoja.ctx.createImageData(N, ALTO),
    luces = new Float32Array(N * N);
  let de: Campo | null = null;

  /** The columns that changed, with the ones that their shadow reaches. */
  function columnas(z: Campo, antes: Campo): readonly [number, number] | null {
    let i0 = N,
      i1 = -1;
    for (let k = 0; k < z.length; k++)
      if (z[k] !== antes[k]) {
        i0 = Math.min(i0, k % N);
        i1 = Math.max(i1, k % N);
      }
    return i1 < 0 ? null : [Math.max(1, i0 - 1), Math.min(N - 2, i1 + LARGO)];
  }
  /** From -1, all in the shade, to 1. */
  function luzEn(z: Campo, i: number, j: number): number {
    const k = j * N + i,
      gx = (z[k + 1] - z[k - 1]) / (2 * G),
      gy = ((z[k + N] - z[k - N]) / (2 * G)) * CP;
    let tapa = 0;
    for (let s = 1; s < LARGO; s++) {
      const fila = j - (s >> 1),
        columna = i - s;
      if (fila < 0 || columna < 0) break;
      tapa = Math.max(tapa, z[fila * N + columna] - z[k] - s * G * BAJA);
    }
    if (z[k] < NIVEL) return -Math.min(0.12, tapa / 90);
    const ladera = (gx * 0.6 + gy * 0.36 + LLANO) / Math.hypot(gx, gy, 1) - LLANO;
    return (
      limitar(ladera * 1.25, -0.6, 0.4) * (1 - Math.min(1, tapa / 20)) - Math.min(0.42, tapa / 34)
    );
  }
  function pintarPixel(o: number, luz: number): void {
    const { data } = pixeles;
    if (luz < 0) {
      data[o] = 26;
      data[o + 1] = 40;
      data[o + 2] = 92;
      data[o + 3] = -luz * 235;
    } else {
      data[o] = 255;
      data[o + 1] = 243;
      data[o + 2] = 160;
      data[o + 3] = luz * 215;
    }
  }

  return {
    tela: hoja.tela,
    mirar(z: Campo): void {
      if (de === z) return;
      const cambian = de ? columnas(z, de) : ([1, N - 2] as const);
      de = z;
      if (!cambian) return;
      const [i0, i1] = cambian;
      for (let j = 1; j < N - 1; j++)
        for (let i = i0; i <= i1; i++) luces[j * N + i] = luzEn(z, i, j);
      for (let f = 0; f < ALTO; f++) pixeles.data.fill(0, (f * N + i0) * 4, (f * N + i1 + 1) * 4);
      // Each sample goes where it is seen, and what is closer covers what is behind.
      for (let i = i0; i <= i1; i++)
        for (let j = 0; j < N - 1; j++) {
          const k = j * N + i,
            a = (j * G - z[k] * CZ) / FILA,
            b = ((j + 1) * G - z[k + N] * CZ) / FILA;
          for (let f = Math.max(0, Math.ceil(a)); f < b && f < ALTO; f++)
            pintarPixel((f * N + i) * 4, mez(luces[k], luces[k + N], (f - a) / (b - a)));
        }
      hoja.ctx.putImageData(pixeles, 0, 0);
    },
    destruir: () => soltarHoja(hoja),
  };
}
