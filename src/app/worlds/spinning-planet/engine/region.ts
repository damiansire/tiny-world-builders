/* Areas of the ground: a number for each cell, softened, and the rings where it crosses a threshold. */
import {
  ARISTAS,
  ARISTAS_DE,
  CELDAS,
  FINOS,
  PADRES,
  PUNTOS,
  R,
  TRIANGULOS,
  VECINAS_FINAS,
} from './malla';
import type { V3 } from './vector';

/** A number for each corner of the fine mesh. */
export type Campo = Float32Array;
/** Rings with the inside on the left, as x, y, z one after another. */
export type Anillos = readonly Float32Array[];
export interface Region {
  readonly campo: Campo;
  readonly umbral: number;
  readonly finos: Anillos;
  /** With half of the points. */
  readonly gruesos: Anillos;
}

const MADRES = Int16Array.from(PADRES, ([a]) => a),
  OTRAS = Int16Array.from(PADRES, ([, b]) => b);
/** A value for each cell, taken to the fine mesh and softened: its outlines come out round. */
export function campoDe(valor: (c: number) => number, pasadas = 1): Campo {
  let f: Campo = new Float32Array(FINOS);
  for (let c = 0; c < CELDAS; c++) f[c] = valor(c);
  for (let i = CELDAS; i < FINOS; i++) f[i] = (f[MADRES[i]] + f[OTRAS[i]]) / 2;
  for (let k = 0; k < pasadas; k++) {
    const g = new Float32Array(FINOS),
      v = VECINAS_FINAS;
    for (let i = 0, j = 0; i < FINOS; i++, j += 6) {
      const cinco = f[v[j]] + f[v[j + 1]] + f[v[j + 2]] + f[v[j + 3]] + f[v[j + 4]],
        otra = v[j + 5];
      g[i] = f[i] * 0.45 + (otra < 0 ? cinco / 5 : (cinco + f[otra]) / 6) * 0.55;
    }
    f = g;
  }
  return f;
}
/** The same, for something that is only a formula of the place. */
export const campoLibre = (valor: (p: V3) => number): Campo => Float32Array.from(PUNTOS, valor);

/** For each edge that an outline comes in by, the one it leaves by. It is always left as it was: all -1. */
const SIGUE = new Int32Array(ARISTAS.length).fill(-1);
/** Fills it, and gives the edges that are crossed. */
function salidas(campo: Campo, umbral: number): number[] {
  const cruzadas: number[] = [],
    dentro = new Uint8Array(FINOS);
  for (let i = 0; i < FINOS; i++) dentro[i] = campo[i] >= umbral ? 1 : 0;
  for (let t = 0; t < TRIANGULOS.length; t += 3) {
    const a = dentro[TRIANGULOS[t]],
      b = dentro[TRIANGULOS[t + 1]],
      c = dentro[TRIANGULOS[t + 2]];
    if (a === b && b === c) continue;
    const ab = ARISTAS_DE[t],
      bc = ARISTAS_DE[t + 1],
      ca = ARISTAS_DE[t + 2];
    // The corner that is alone, and the two edges that touch it.
    const [sola, de, a_] =
        a !== b && a !== c ? [a, ab, ca] : b !== c && b !== a ? [b, bc, ab] : [c, ca, bc],
      entra = sola ? de : a_;
    SIGUE[entra] = sola ? a_ : de;
    cruzadas.push(entra);
  }
  return cruzadas;
}
// From here on, a ring is x, y, z one after another: with an object for each point it takes ten times as long.
function redondear(p: Float64Array): Float64Array {
  const n = p.length,
    r = new Float64Array(n);
  for (let i = 0; i < n; i += 3) {
    const a = (i + n - 3) % n,
      b = (i + 3) % n,
      x = p[i] * 2 + p[a] + p[b],
      y = p[i + 1] * 2 + p[a + 1] + p[b + 1],
      z = p[i + 2] * 2 + p[a + 2] + p[b + 2],
      l = Math.sqrt(x * x + y * y + z * z);
    r[i] = x / l;
    r[i + 1] = y / l;
    r[i + 2] = z / l;
  }
  return r;
}
/** Two crossings on edges that touch can be almost the same point. */
function sinPegados(p: Float64Array): Float32Array {
  const r: number[] = [],
    lejos = Math.cos(7 / R);
  for (let i = 0; i < p.length; i += 3)
    if (i % 2 === 0 || p[i] * p[i - 3] + p[i + 1] * p[i - 2] + p[i + 2] * p[i - 1] < lejos)
      r.push(p[i], p[i + 1], p[i + 2]);
  return Float32Array.from(r);
}
/** Each point becomes two, a quarter of the way to each side. */
function partir(p: Float32Array): Float32Array {
  const n = p.length,
    an = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const q = p[(i + 3) % n],
      j = (i - (i % 3)) * 2 + (i % 3);
    an[j] = p[i] * 0.75 + q * 0.25;
    an[j + 3] = p[i] * 0.25 + q * 0.75;
  }
  return an;
}
/** Where the field crosses the threshold, as closed rings. */
export function region(campo: Campo, umbral: number): Region {
  const finos: Float32Array[] = [],
    gruesos: Float32Array[] = [];
  for (const primera of salidas(campo, umbral)) {
    if (SIGUE[primera] < 0) continue;
    const pts: number[] = [];
    for (let e = primera; SIGUE[e] >= 0;) {
      const [p, q] = ARISTAS[e],
        t = (umbral - campo[p]) / (campo[q] - campo[p]),
        [ax, ay, az] = PUNTOS[p],
        [bx, by, bz] = PUNTOS[q];
      pts.push(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t);
      const sigue = SIGUE[e];
      SIGUE[e] = -1;
      e = sigue;
    }
    if (pts.length < 15) continue;
    const an = sinPegados(redondear(redondear(Float64Array.from(pts))));
    finos.push(partir(an));
    gruesos.push(an);
  }
  return { campo, umbral, finos, gruesos };
}
