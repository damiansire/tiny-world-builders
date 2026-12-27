/* The planet that is given: hills, a river that falls from one of them, a square and its first houses. */
import type { Casa, Escrito, Semilla } from './tipos';
import { C, N, celda, mezcla } from './mapa';

type Par = readonly [i: number, j: number];

/** Every cell inside an ellipse. */
function cada(ci: number, cj: number, ri: number, rj: number, fn: (c: number) => void): void {
  for (let j = Math.floor(cj - rj); j <= cj + rj; j++)
    for (let i = Math.floor(ci - ri); i <= ci + ri; i++)
      if (((i + 0.5 - ci) / ri) ** 2 + ((j + 0.5 - cj) / rj) ** 2 < 1) fn(celda(i, j));
}

const LOMAS: readonly (readonly [ci: number, cj: number, ri: number, rj: number, nivel: number])[] =
  [
    [22, 22.6, 15, 6, 1],
    [20, 24.4, 8.4, 3.5, 2],
    [15.6, 25.2, 3.8, 2.1, 3],
    [46, 17.6, 5.6, 3.6, 1],
    [1, 18, 5, 3, 1],
    [11, 38, 8, 4.2, 1],
    [10, 39, 4.4, 2.4, 2],
    [50, 36, 7, 3.4, 1],
    [52, 36.6, 3.4, 1.8, 2],
  ];
function relieve(): Int8Array {
  const tierra = new Int8Array(N);
  for (const [ci, cj, ri, rj, nivel] of LOMAS) cada(ci, cj, ri, rj, (c) => (tierra[c] = nivel));
  return tierra;
}

const RIO: readonly Par[] = [
  [25, 24],
  [25, 20.4],
  [27, 19.6],
  [29, 18.6],
  [29, 16.2],
  [30.4, 15.2],
  [32, 13.4],
  [32, 11],
  [33, 9],
  [36, 7.4],
];
function aguas(): Uint8Array {
  const fuentes = new Uint8Array(N),
    moja = (c: number) => (fuentes[c] = 1);
  cada(23.4, 24.4, 2.4, 1.3, moja);
  for (let k = 1; k < RIO.length; k++)
    for (let q = 0; q <= 12; q++) {
      const [x0, y0] = RIO[k - 1],
        [x1, y1] = RIO[k];
      cada(mezcla(x0, x1, q / 12), mezcla(y0, y1, q / 12), 1.05, 1.05, moja);
    }
  cada(41.6, 6.4, 7.4, 3.4, moja);
  cada(10, 32.4, 4, 2, moja);
  // A small island in the lake.
  cada(43, 6.6, 1.9, 1.1, (c) => (fuentes[c] = 0));
  return fuentes;
}

const SENDAS: readonly (readonly Par[])[] = [
  // prettier-ignore
  [[24, 11], [20, 11], [17, 10], [8, 10], [3, 12]],
  // prettier-ignore
  [[26, 14], [26, 18], [32, 18]],
  // prettier-ignore
  [[26, 18], [14, 18], [12, 19]],
  // prettier-ignore
  [[28, 12], [42, 12], [44, 13], [44, 15]],
  // prettier-ignore
  [[26, 10], [26, 8], [24, 5], [24, 0], [24, -4], [29, -6], [34, -9], [36, -16], [39, -21], [39, -27], [37, -32]],
  // prettier-ignore
  [[44, 12], [54, 11]],
];
function caminos(): Uint8Array {
  const camino = new Uint8Array(N);
  for (let j = 10; j <= 14; j++) for (let i = 24; i <= 28; i++) camino[celda(i, j)] = 1;
  for (const [desde, ...resto] of SENDAS) {
    let [i, j] = desde;
    camino[celda(i, j)] = 1;
    for (const [a, b] of resto)
      while (i !== a || j !== b) {
        if (Math.abs(a - i) > Math.abs(b - j)) i += Math.sign(a - i);
        else j += Math.sign(b - j);
        camino[celda(i, j)] = 1;
      }
  }
  return camino;
}

const casa = (
  id: number,
  [i, j]: Par,
  an: number,
  ancho: number,
  pisos: number,
  estilo: Casa['estilo'],
): Casa => ({ id, i, j, an, ancho, pisos, estilo, c: id * 7 + 1 });

// prettier-ignore
const PLANTAS: readonly Par[] = [
  // The wood on the left, and in front.
  [2.5, 9.2], [5.6, 7.6], [8, 8.4], [10.6, 6.8], [5.6, 4.6], [8.4, 4], [12, 4.6], [2.6, 5.2], [10.2, 1.6], [6.2, 1.2],
  [13.6, 1.4],
  // Around the square.
  [22.7, 15.4], [22.4, 8.8],
  // By the water.
  [39.8, 10.6], [45.4, 10.6], [49.6, 6.4], [43, 6.7], [36.4, 3.2], [42.4, 2.4], [40, 7.6], [38.4, 5.4], [45.4, 4.6],
  [47, 7.4], [33.8, 17.4],
  // The hill.
  [9, 21.4], [10, 23.4], [12.6, 23.6], [13.4, 25.4], [14.8, 26.2], [16.6, 25.4], [18.4, 26.4], [19.8, 24.4],
  [28.6, 24.6], [30.4, 23.8], [18.4, 20.6], [16.4, 21.4], [21.2, 19.8],
  // The right: a wood that gets thicker.
  [41.4, 16.8], [47.4, 17], [48.8, 18.6], [51.4, 15], [53.4, 13.4], [55.6, 16], [57.8, 13.6], [59.6, 16.8],
  [54.8, 19], [57.2, 20.4], [60.8, 11.4], [52.6, 8.6], [56.4, 6.4], [59.2, 8], [61.4, 5], [54.4, 3.4], [47.2, 23.4],
  [50.6, 22], [52, 24.4],
  // Between them.
  [38.6, 17.6], [40.2, 20.6], [20.4, 1.8], [33.4, 1], [34.6, 13.8], [38.4, 13.9], [14.8, 8.8], [20.7, 6.3],
  [9.2, 15.6], [15.7, 6.2],
  // The other side of the planet.
  [27.6, 31.4], [29.6, 34], [43.6, 31.4], [36.4, 33.6], [22, 31.4], [20.4, 34], [17.8, 31.6], [14, 35], [8, 40],
  [12, 40.6], [6, 36.4], [47, 33], [47, 37], [54, 37.6], [51, 38.4], [57, 34], [60, 30], [55, 29], [4, 28], [1.6, 32],
  [6, 30.6], [14.4, 31], [18, 41], [30, 41.4], [35.6, 40], [40, 41], [45, 41.6],
  // Flowers beside the paths.
  [22.6, 10.4], [15.6, 11.4], [10.6, 9.3], [34, 11.3], [40.4, 11.3], [41.6, 13.3], [25, 7.4], [27.4, 8.6],
  [23.2, 3.6], [24.9, 17.4], [18.4, 17.3], [46, 11.2],
];

export const INICIO: Escrito = {
  tierra: relieve(),
  fuentes: aguas(),
  camino: caminos(),
  casas: [
    casa(1, [16, 6], 4, 150, 2, 'hongo'),
    casa(2, [31, 20], 3, 132, 1, 'gema'),
    casa(3, [35, 14], 3, 136, 1, 'taller'),
    casa(4, [11, 20], 3, 118, 2, 'gema'),
    casa(5, [4, 14], 3, 112, 1, 'hongo'),
    casa(6, [40, 30], 3, 132, 2, 'taller'),
  ],
  semillas: PLANTAS.map(([i, j], k): Semilla => ({ id: k + 1, u: i * C, v: j * C })),
};
/** The number of the last thing that is given: the ones that the hand makes go on from here. */
export const ULTIMO = 1000;
