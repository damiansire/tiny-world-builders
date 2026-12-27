/* The way round: a ring of path that cuts the planet in two, so that neither part is small. */
import { CELDAS, celda, vecinas } from './malla';
import type { Celdas } from './tipos';
import { cruz, dot } from './vector';

/** What each side of the ring needs, at least: a ring around a hill is not one around the planet. */
const PARTE = CELDAS * 0.2;

/** The shortest ring of path that goes all the way round, or null. */
export function daLaVuelta(camino: Celdas): readonly number[] | null {
  const { pieza, cuantas } = piezas(camino),
    dos = dosGrandes(pieza, cuantas);
  if (!dos) return null;
  // What is left of the path is only what goes between two pieces.
  const via = new Set([...camino].filter((c) => vecinas[c].some((v) => pieza[v] !== pieza[c]))),
    anillo = entre(deUnaAOtra(pieza, dos, via), via);
  if (!anillo) return null;
  // It always begins at the same cell and goes the same way: the train does not jump when another path is made.
  const suyas = new Set(anillo),
    k = anillo.indexOf([...camino].find((c) => suyas.has(c))!),
    [primera, ...resto] = [...anillo.slice(k), ...anillo.slice(0, k)];
  return [primera, ...(resto[0] > resto[resto.length - 1] ? resto.reverse() : resto)];
}

/**
 * The pieces of planet that the path leaves, and how big they are. The path is shared out too, each cell to the
 * nearest piece: it does not matter how wide it is.
 */
function piezas(camino: Celdas) {
  const pieza = new Int16Array(CELDAS).fill(-1),
    cuantas: number[] = [],
    todas: number[] = [];
  const extender = (cola: number[], porElCamino: boolean): void => {
    for (const x of cola)
      for (const v of vecinas[x])
        if (pieza[v] < 0 && camino.has(v) === porElCamino) {
          pieza[v] = pieza[x];
          cola.push(v);
        }
  };
  for (let c = 0; c < CELDAS; c++) {
    if (pieza[c] >= 0 || camino.has(c)) continue;
    pieza[c] = cuantas.length;
    const suyas = [c];
    extender(suyas, false);
    cuantas.push(0);
    todas.push(...suyas);
  }
  extender(todas, true);
  for (const k of pieza) if (k >= 0) cuantas[k]++;
  return { pieza, cuantas };
}
/**
 * Two pieces that are big enough, or null. Other paths may cross the ring and leave only small ones: then they are
 * joined again, the smallest first.
 */
function dosGrandes(pieza: Int16Array, cuantas: number[]): readonly number[] | null {
  for (;;) {
    const orden = [...cuantas.keys()]
        .filter((k) => cuantas[k])
        .sort((p, q) => cuantas[q] - cuantas[p]),
      [a, b] = orden,
      chica = orden[orden.length - 1];
    if (b === undefined || cuantas[a] > CELDAS - PARTE) return null;
    if (cuantas[b] >= PARTE) return [a, b];
    const borde = new Map<number, number>();
    for (let c = 0; c < CELDAS; c++)
      if (pieza[c] === chica)
        for (const v of vecinas[c])
          if (pieza[v] !== chica) borde.set(pieza[v], (borde.get(pieza[v]) ?? 0) + 1);
    // With the one it touches most, and only with a big one when there is no other.
    const [[con]] = [...borde].sort(
      ([p, x], [q, y]) => +(cuantas[p] >= PARTE) - +(cuantas[q] >= PARTE) || y - x,
    );
    for (let c = 0; c < CELDAS; c++) if (pieza[c] === chica) pieza[c] = con;
    cuantas[con] += cuantas[chica];
    cuantas[chica] = 0;
  }
}
/** The cell of a piece that is farthest from the others. */
function honda(pieza: Int16Array, k: number): number {
  const ya = pieza.map((p) => +(p !== k)),
    cola = celda.flatMap((_, c) => (ya[c] ? [c] : []));
  for (const x of cola)
    for (const v of vecinas[x])
      if (!ya[v]) {
        ya[v] = 1;
        cola.push(v);
      }
  return cola[cola.length - 1];
}
/** A line of cells from the depths of a piece to the depths of another, over as little path as it can. */
function deUnaAOtra(pieza: Int16Array, [a, b]: readonly number[], via: Celdas): readonly number[] {
  const de = new Int16Array(CELDAS).fill(-1),
    inicio = honda(pieza, a),
    fin = honda(pieza, b);
  de[inicio] = inicio;
  for (let cola = [inicio]; de[fin] < 0;) {
    const delCamino: number[] = [];
    for (const x of cola)
      for (const v of vecinas[x])
        if (de[v] < 0) {
          de[v] = x;
          (via.has(v) ? delCamino : cola).push(v);
        }
    cola = delCamino;
  }
  const raya = [fin];
  for (let x = fin; x !== inicio; x = de[x]) raya.push(de[x]);
  return raya;
}
/** The shortest ring that leaves one end of the line at each side: it crosses it an odd number of times. */
function entre(raya: readonly number[], via: Celdas): number[] | null {
  const alLado = new Array<readonly number[]>(CELDAS).fill([]);
  raya.forEach((c, i) => {
    if (!i || i === raya.length - 1) return;
    const [p, n, q] = [celda[raya[i - 1]], celda[c], celda[raya[i + 1]]],
      dobla = dot(cruz(p, n), q) > 0;
    // The cells on the left of the line. In a bend, only the ones inside of both parts, or in any of them.
    alLado[c] = vecinas[c].filter((v) => {
      const antes = dot(cruz(p, n), celda[v]) > 0,
        despues = dot(cruz(n, q), celda[v]) > 0;
      return !raya.includes(v) && (dobla ? antes && despues : antes || despues);
    });
  });
  let mejor: number[] | null = null;
  for (const c of raya) {
    if (!via.has(c)) continue;
    // Each cell can be reached twice: having crossed the line, it is counted after all the others.
    const de = new Int16Array(2 * CELDAS).fill(-1),
      fin = c + CELDAS,
      cola = [c];
    de[c] = c;
    for (const s of cola) {
      if (de[fin] >= 0) break;
      const x = s % CELDAS;
      for (const v of vecinas[x]) {
        if (!via.has(v)) continue;
        const cruza = alLado[x].includes(v) || alLado[v].includes(x),
          t = cruza === s < CELDAS ? v + CELDAS : v;
        if (de[t] >= 0) continue;
        de[t] = s;
        cola.push(t);
      }
    }
    if (de[fin] < 0) continue;
    const anillo: number[] = [];
    for (let s = fin; s !== c; s = de[s]) anillo.push(s % CELDAS);
    if (!mejor || anillo.length < mejor.length) mejor = anillo;
  }
  return mejor;
}
