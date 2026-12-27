/* Stones, and the peaks of the mountains: cut in facets, and the same few used again and again. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { solido, type Solido } from './solido';
import type { V3 } from './vector';
import { partes } from './piezas';
import type { Volumen } from './volumen';

/** The faces between a ring of `n` corners that begins at `o` and the next one. */
const entreAnillos = (o: number, n: number): number[][] =>
  Array.from({ length: n }, (_, i) => {
    const j = (i + 1) % n;
    return [
      [o + i, o + j, o + n + i],
      [o + n + i, o + n + j, o + j],
    ];
  }).flat();
/** The faces from the last ring up to one point. */
const hastaLaPunta = (o: number, n: number): number[][] =>
  Array.from({ length: n }, (_, i) => [o + i, o + ((i + 1) % n), o + n]);
const base = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

function hacerPiedra(k: number): Solido {
  const N = 6,
    vs: V3[] = [];
  for (const [e, y, giro] of [
    [1, -4, 0],
    [0.86, 12, 0.5],
  ])
    for (let i = 0; i < N; i++) {
      const a = ((i + giro) / N) * TAU,
        r = 19 * e * (0.8 + azar(k * 9 + i + y) * 0.4);
      vs.push([Math.cos(a) * r, y + azar(k + i * 3 + y) * 5, Math.sin(a) * r * 0.85]);
    }
  vs.push([2, 23 + azar(k) * 8, -1]);
  return solido(vs, [...entreAnillos(0, N), ...hastaLaPunta(N, N), base(N)]);
}
const N = 7;
function verticesDelPico(k: number): V3[] {
  const vs: V3[] = [];
  for (const [e, y, giro, j] of [
    [52, -4, 0, 0.22],
    [33, 32, 0.5, 0.2],
    [15, 70, 0, 0.3],
  ])
    for (let i = 0; i < N; i++) {
      const a = ((i + giro) / N) * TAU,
        r = e * (1 - j / 2 + azar(k * 9 + i * 3 + y) * j);
      vs.push([Math.cos(a) * r, y + (y > 0 ? azar(k + i * 5 + y) * 14 - 7 : 0), Math.sin(a) * r]);
    }
  return [...vs, [4, 100, -2]];
}
const CARAS_DEL_PICO = [
  ...entreAnillos(0, N),
  ...entreAnillos(N, N),
  ...hastaLaPunta(N * 2, N),
  base(N),
];
/** Rock below, snow above. */
function deQueEs(cara: number): string {
  if (cara < N * 2) return cara % 3 === 1 ? '#f4f4fc' : '#a99cc4';
  return cara < N * 4 && cara % 4 === 0 ? '#b9add1' : '#fdfdff';
}
/** Where the small peak beside the big one is. */
const HOMBROS = [1.1, 3.6, 5.2];

export const piedra = (v: Volumen, k: number): void =>
  v.pintar(
    v.guardar(`piedra${k % 5}`, () => hacerPiedra(k % 5)),
    '#b3aac4',
  );
export function pico(v: Volumen, k: number): void {
  const cual = k % 3,
    a = HOMBROS[cual],
    dx = Math.cos(a) * 34,
    dz = Math.sin(a) * 34;
  const grande = v.guardar(`pico${cual}`, () => solido(verticesDelPico(cual), CARAS_DEL_PICO)),
    hombro = v.guardar(`hombro${cual}`, () =>
      solido(
        verticesDelPico((cual + 1) % 3).map(([x, y, z]) => [
          x * 0.62 + dx,
          y * 0.62 - 1,
          z * 0.62 + dz,
        ]),
        CARAS_DEL_PICO,
      ),
    );
  partes(v, [
    [0, 40, 0, () => v.pintar(grande, deQueEs)],
    [dx * 1.5, 20, dz * 1.5, () => v.pintar(hombro, deQueEs)],
  ]);
}
