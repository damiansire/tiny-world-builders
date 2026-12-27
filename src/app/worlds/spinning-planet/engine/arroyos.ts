/* The streams as they are drawn: a band that gets wider, and a fall where the ground goes down. */
import { azar, limitar } from '../../../drawings/azar';
import { banda, medio } from './cintas';
import { CELDAS, celda, finaEntre } from './malla';
import type { Region } from './region';
import { ALTURA, HUNDE, alturaDe, escalonDe } from './relieve';
import type { Rio } from './tipos';
import { redondel, type Pedazos } from './trazo';
import { angulo, cruz, dot, haciaDesde, norma, por, resta, suma, type V3 } from './vector';

export interface Caida {
  /** The cell it falls from, the place where it falls, and where to. */
  readonly c: number;
  readonly n: V3;
  readonly f: V3;
  /** How far it falls, and half of its width. */
  readonly alto: number;
  readonly ancho: number;
}
export interface Arroyos {
  /** What there is on each step of the ground. */
  readonly pedazos: readonly Pedazos[];
  readonly caidas: readonly Caida[];
}

/** Where a step of the ground crosses the way from `a` to `b`, from 0 to 1. `A` and `B`: where they are drawn. */
export function corte(
  { campo, umbral, finos }: Region,
  a: number,
  b: number,
  A: V3,
  B: V3,
): number {
  const [va, vm, vb] = [campo[a], campo[finaEntre(a, b)], campo[b]],
    en = (x: number, y: number): number => (umbral - x) / (y - x || 1);
  let casi = 0.5;
  if ((va - umbral) * (vm - umbral) <= 0) casi = en(va, vm) / 2;
  else if ((vm - umbral) * (vb - umbral) <= 0) casi = 0.5 + en(vm, vb) / 2;

  // The outline was softened after that: the true crossing is on the ring itself, a bit before or after.
  const N = norma(cruz(A, B)),
    D = cruz(N, A),
    w = angulo(A, B);
  let mejor = casi,
    lejos = 0.75;
  for (const an of finos)
    for (let i = 0; i < an.length; i += 3) {
      const j = (i + 3) % an.length,
        p: V3 = [an[i], an[i + 1], an[i + 2]];
      if (dot(p, A) < 0.99) continue;
      const q: V3 = [an[j], an[j + 1], an[j + 2]],
        s = dot(p, N),
        r = dot(q, N);
      if (s * r > 0) continue;
      const x = suma(p, por(resta(q, p), s / (s - r || 1))),
        y = Math.atan2(dot(x, D), dot(x, A)) / w;
      if (Math.abs(y - casi) < lejos) {
        lejos = Math.abs(y - casi);
        mejor = y;
      }
    }
  return limitar(mejor, 0, 1);
}

export function encauzar(
  rios: readonly Rio[],
  tierra: Int8Array,
  pisos: readonly Region[],
): Arroyos {
  const pedazos: Float32Array[][] = [[], [], [], []],
    caidas: Caida[] = [];
  for (const { celdas, laguna } of rios) {
    const q = suave(celdas, tierra);
    celdas.forEach((c, i) => {
      const nivel = tierra[c],
        antes = i ? tierra[celdas[i - 1]] : nivel,
        sigue = celdas[i + 1];
      // On the summit there is only snow, until the last cell of it.
      if (nivel > 2 && i && antes > 2 && sigue !== undefined && tierra[sigue] > 2) return;
      const n = q[i],
        w = 9 + Math.min(8, i * 0.9);
      let desde = n,
        hasta = n;
      if (i) desde = antes > nivel ? q[i - 1] : medio(n, q[i - 1]);
      if (sigue !== undefined) hasta = medio(n, q[i + 1]);
      if (sigue !== undefined && escalonDe(tierra, sigue) < nivel) {
        const x = corte(pisos[nivel - 1], c, sigue, n, q[i + 1]),
          abajo = tierra[sigue] < 0 ? -HUNDE : alturaDe(tierra, sigue);
        hasta = norma(suma(por(n, 1 - x), por(q[i + 1], x)));
        caidas.push({
          c,
          n: hasta,
          f: haciaDesde(hasta, q[i + 1]),
          alto: ALTURA[nivel as 1] - abajo,
          ancho: w + 2,
        });
      }
      if (dot(desde, hasta) < 0.9999999)
        pedazos[escalonDe(tierra, c)].push(banda(desde, n, hasta, Math.max(5, w - 1), w));
    });
    const fin = celdas[celdas.length - 1];
    if (laguna)
      pedazos[escalonDe(tierra, fin)].push(
        redondel(q[q.length - 1], 40, 18, (k) => (azar(k * 3.3 + fin / CELDAS) - 0.5) * 0.3),
      );
  }
  return { pedazos, caidas };
}
/** The zigzag of the mesh, softened wherever it does not change level. */
function suave(celdas: readonly number[], tierra: Int8Array): V3[] {
  let q = celdas.map((c) => celda[c]);
  const llano = (i: number): boolean =>
    i > 0 &&
    i < celdas.length - 1 &&
    tierra[celdas[i - 1]] === tierra[celdas[i]] &&
    tierra[celdas[i + 1]] === tierra[celdas[i]];
  for (let k = 0; k < 2; k++)
    q = q.map((p, i) => (llano(i) ? norma(suma(por(p, 1.6), suma(q[i - 1], q[i + 1]))) : p));
  return q;
}
