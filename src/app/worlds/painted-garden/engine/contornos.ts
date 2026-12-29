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

/** For each height, the closed lines around everything that is lower. */
export function contornos(campo: Campo, niveles: readonly number[]): Punto[][][] {
  const celdas = cortadas(campo, niveles);
  return niveles.map((nivel, cual) => vueltasDe(campo, nivel, celdas[cual]));
}
/** For each height, the squares with some corners under it and some over it. All of them are looked at once. */
function cortadas(campo: Campo, niveles: readonly number[]): number[][] {
  const porNivel: number[][] = niveles.map(() => []),
    alta = Math.max(...niveles);
  for (let j = 0; j < N - 1; j++) {
    // The corners of a square, from the first one and clockwise. The two on its right are on the left of the next.
    let a = campo[j * N],
      d = campo[(j + 1) * N];
    for (let k = j * N; k < j * N + N - 1; k++) {
      const b = campo[k + 1],
        c = campo[k + N + 1];
      // Most of the ground is dry.
      if (a < alta || b < alta || c < alta || d < alta) {
        const menos = Math.min(a, b, c, d),
          mas = Math.max(a, b, c, d);
        for (let i = 0; i < niveles.length; i++)
          if (menos < niveles[i] && mas >= niveles[i]) porNivel[i].push(k);
      }
      a = b;
      d = c;
    }
  }
  return porNivel;
}
function vueltasDe(campo: Campo, nivel: number, celdas: readonly number[]): Punto[][] {
  /** Each cut goes to the next one. A cut is the number of the side of the square where it is. */
  const sigue = new Map<number, number>();
  /** Where a side is cut: the odd ones go down, and the others to the right. */
  function corte(lado: number): Punto {
    const k = lado >> 1,
      i = k % N,
      j = (k - i) / N,
      a = campo[k],
      t = (nivel - a) / (campo[lado & 1 ? k + N : k + 1] - a);
    return lado & 1 ? [O + i * G, O + (j + t) * G] : [O + (i + t) * G, O + j * G];
  }
  for (const k of celdas) {
    const caso =
        (campo[k] < nivel ? 1 : 0) |
        (campo[k + 1] < nivel ? 2 : 0) |
        (campo[k + N + 1] < nivel ? 4 : 0) |
        (campo[k + N] < nivel ? 8 : 0),
      lados = { sup: 2 * k, inf: 2 * (k + N), izq: 2 * k + 1, der: 2 * (k + 1) + 1 };
    for (const [de, a] of LADOS[caso]) sigue.set(lados[de], lados[a]);
  }
  const vueltas: Punto[][] = [];
  for (const [desde] of sigue) {
    const vuelta: Punto[] = [];
    for (let e: number | undefined = desde; e !== undefined && sigue.has(e);) {
      vuelta.push(corte(e));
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
