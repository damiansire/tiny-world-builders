/* Lines: the closed ones around what is lower than a height, and the ones of the hand without their corners. */
import { mez } from './numeros';
import { G, N, O, lejos } from './suelo';
import type { Campo, Linea, Punto } from './tipos';

/** For each way in which the four corners of a square can be under or over: from which side to which side. */
const LADOS: Readonly<Record<number, readonly (readonly [Lado, Lado])[]>> = {
  1: [['izq', 'sup']],
  2: [['sup', 'der']],
  3: [['izq', 'der']],
  4: [['der', 'inf']],
  5: [
    ['izq', 'sup'],
    ['der', 'inf'],
  ],
  6: [['sup', 'inf']],
  7: [['izq', 'inf']],
  8: [['inf', 'izq']],
  9: [['inf', 'sup']],
  10: [
    ['sup', 'der'],
    ['inf', 'izq'],
  ],
  11: [['inf', 'der']],
  12: [['der', 'izq']],
  13: [['der', 'sup']],
  14: [['sup', 'izq']],
};
type Lado = 'izq' | 'der' | 'sup' | 'inf';

/** The closed lines around everything that is lower than `nivel`. */
export function contornos(campo: Campo, nivel: number): Punto[][] {
  /** Each cut goes to the next one. A cut is the number of the side of the square where it is. */
  const sigue = new Map<number, number>(),
    cortes = new Map<number, Punto>();
  function corte(i: number, j: number, baja: boolean): number {
    const lado = 2 * (j * N + i) + (baja ? 1 : 0);
    if (!cortes.has(lado)) {
      const a = campo[j * N + i],
        b = campo[baja ? (j + 1) * N + i : j * N + i + 1],
        t = (nivel - a) / (b - a);
      cortes.set(lado, baja ? [O + i * G, O + (j + t) * G] : [O + (i + t) * G, O + j * G]);
    }
    return lado;
  }
  for (let j = 0; j < N - 1; j++) {
    /** The two corners on the right of a square are the ones on the left of the next. */
    let izquierda = (campo[j * N] < nivel ? 1 : 0) | (campo[(j + 1) * N] < nivel ? 8 : 0);
    for (let i = 0; i < N - 1; i++) {
      const k = j * N + i,
        arriba = campo[k + 1] < nivel,
        abajo = campo[k + N + 1] < nivel,
        caso = izquierda | (arriba ? 2 : 0) | (abajo ? 4 : 0);
      izquierda = (arriba ? 1 : 0) | (abajo ? 8 : 0);
      if (caso === 0 || caso === 15) continue;
      const donde = (l: Lado): number =>
        l === 'sup'
          ? corte(i, j, false)
          : l === 'inf'
            ? corte(i, j + 1, false)
            : corte(l === 'izq' ? i : i + 1, j, true);
      for (const [de, a] of LADOS[caso]) sigue.set(donde(de), donde(a));
    }
  }
  const vueltas: Punto[][] = [];
  for (const [desde] of sigue) {
    const vuelta: Punto[] = [];
    for (let e: number | undefined = desde; e !== undefined && sigue.has(e);) {
      vuelta.push(cortes.get(e)!);
      const proximo: number | undefined = sigue.get(e);
      sigue.delete(e);
      e = proximo;
    }
    if (vuelta.length > 2) vueltas.push(vuelta);
  }
  return vueltas;
}

/** Closed lines as one soft shape, moved `dy` down. */
export function curva(vueltas: readonly (readonly Punto[])[], dy = 0): Path2D {
  const p = new Path2D();
  for (const v of vueltas) {
    const [x0, y0] = v[0],
      [xn, yn] = v[v.length - 1];
    p.moveTo((xn + x0) / 2, (yn + y0) / 2 + dy);
    v.forEach(([x, y], k) => {
      const [x2, y2] = v[(k + 1) % v.length];
      p.quadraticCurveTo(x, y + dy, (x + x2) / 2, (y + y2) / 2 + dy);
    });
    p.closePath();
  }
  return p;
}

const entre = ([ax, ay]: Punto, [bx, by]: Punto, t: number): Punto => [
  mez(ax, bx, t),
  mez(ay, by, t),
];

/** A line drawn by hand, without its corners, as points each `cada` units. */
export function suave(puntos: readonly Punto[], cada = 8): Punto[] {
  let q = puntos;
  for (let vez = 0; vez < 2 && q.length > 2; vez++) {
    const cortada: Punto[] = [q[0]];
    for (let k = 0; k < q.length - 1; k++)
      cortada.push(entre(q[k], q[k + 1], 0.25), entre(q[k], q[k + 1], 0.75));
    cortada.push(q[q.length - 1]);
    q = cortada;
  }
  const r: Punto[] = [q[0]];
  let falta = cada;
  for (let k = 0; k < q.length - 1; k++) {
    const a = q[k],
      b = q[k + 1],
      d = lejos(...a, ...b);
    let s = falta;
    for (; s <= d; s += cada) r.push(entre(a, b, s / d));
    falta = s - d;
  }
  const fin = q[q.length - 1];
  if (lejos(...fin, ...r[r.length - 1]) > cada * 0.5) r.push(fin);
  return r;
}

/** Whether some point of a path is closer than `r`. */
export function pasaCerca({ caja, puntos }: Linea, x: number, y: number, r: number): boolean {
  const [x0, y0, x1, y1] = caja;
  if (x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r) return false;
  return puntos.some((p) => lejos(...p, x, y) < r);
}
/** The point of the path that is the nearest one, when there is one closer than `r`. */
export function masCerca(
  { caja, puntos }: Linea,
  x: number,
  y: number,
  r: number,
): { readonly k: number; readonly d: number } | null {
  const [x0, y0, x1, y1] = caja;
  if (x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r) return null;
  let d = r,
    cual = -1;
  puntos.forEach((p, k) => {
    const suya = lejos(x, y, ...p);
    if (suya < d) {
      d = suya;
      cual = k;
    }
  });
  return cual < 0 ? null : { k: cual, d };
}
