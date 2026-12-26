/*
 * The net of the town: an irregular grid of soft quadrilaterals. Triangles, some of them joined in pairs, all
 * of them cut in four-sided pieces, and then relaxed until each one is nearly a square. Nothing repeats.
 */
import { A, B } from './mapa';
import type { Punto } from './tipos';

type Vertice = [x: number, y: number];
type Cara = readonly number[];
/** The side of a triangle of the beginning. A piece has half of it. */
const PASO = 200,
  LADO = PASO / 2,
  FILAS = 4,
  COLUMNAS = 7,
  VUELTAS = 160,
  TAU = Math.PI * 2;

/** The same numbers always come out of the same seed. */
export function crearDado(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The edge of the planet: round, but not made with a compass. */
export function orilla(a: number): Vertice {
  const r = 1 + 0.022 * Math.sin(3 * a + 0.6) + 0.018 * Math.sin(5 * a + 2.1);
  return [Math.cos(a) * A * r, Math.sin(a) * B * r];
}
const angulo = ([x, y]: Punto): number => Math.atan2(y / B, x / A);

/** One number for the side between two corners, whichever goes first. */
const MUCHOS = 4096;
const lado = (a: number, b: number): number => Math.min(a, b) * MUCHOS + Math.max(a, b);

function triangulos(V: Vertice[]): Cara[] {
  const enRed = new Map<string, number>(),
    out: Cara[] = [];
  for (let f = -FILAS; f <= FILAS; f++)
    for (let c = -COLUMNAS; c <= COLUMNAS; c++) {
      const x = (c + (f & 1) / 2) * PASO,
        y = f * PASO * 0.866;
      if ((x / A) ** 2 + (y / B) ** 2 > 0.97) continue;
      enRed.set(`${c},${f}`, V.length);
      V.push([x, y]);
    }
  for (let f = -FILAS; f <= FILAS; f++)
    for (let c = -COLUMNAS; c <= COLUMNAS; c++)
      for (const abajo of [1, -1]) {
        const t = [`${c},${f}`, `${c + 1},${f}`, `${c + (f & 1)},${f + abajo}`].map((l) =>
          enRed.get(l),
        );
        if (t.every((v) => v !== undefined)) out.push(t);
      }
  return out;
}

/** Joins triangles two by two, in any order: the ones that stay alone give the grid its odd corners. */
function juntar(tri: readonly Cara[], dado: () => number): Cara[] {
  const deLado = new Map<number, number[]>();
  tri.forEach((t, i) =>
    t.forEach((v, k) => {
      const l = lado(v, t[(k + 1) % 3]);
      deLado.set(l, [...(deLado.get(l) ?? []), i]);
    }),
  );
  const juntas = [...deLado]
    .filter(([, t]) => t.length === 2)
    .map(([l, t]) => ({ l, t, suerte: dado() }))
    .sort((a, b) => a.suerte - b.suerte);
  const usado = new Set<number>(),
    out: Cara[] = [];
  for (const { l, t } of juntas) {
    if (t.some((i) => usado.has(i))) continue;
    const a = Math.floor(l / MUCHOS),
      b = l % MUCHOS,
      [enFrente, delOtroLado] = t.map((i) => tri[i].find((v) => v !== a && v !== b)!);
    for (const i of t) usado.add(i);
    out.push([a, enFrente, b, delOtroLado]);
  }
  tri.forEach((t, i) => void (usado.has(i) || out.push(t)));
  return out;
}

/** From the middle of each face to the middle of its sides: whatever it was, now it is made of quadrilaterals. */
function cortar(V: Vertice[], caras: readonly Cara[]): Cara[] {
  const medios = new Map<number, number>();
  const medio = (a: number, b: number): number => {
    const l = lado(a, b);
    let m = medios.get(l);
    if (m === undefined) {
      medios.set(l, (m = V.length));
      V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2]);
    }
    return m;
  };
  const area = (q: Cara): number =>
    q.reduce((s, v, k) => {
      const w = q[(k + 1) % q.length];
      return s + V[v][0] * V[w][1] - V[w][0] * V[v][1];
    }, 0);
  const quads = caras.flatMap((c) => {
    const n = c.length,
      m = V.length;
    V.push([c.reduce((s, v) => s + V[v][0], 0) / n, c.reduce((s, v) => s + V[v][1], 0) / n]);
    return c.map((v, k) => [v, medio(v, c[(k + 1) % n]), m, medio(c[(k + n - 1) % n], v)]);
  });
  // All of them turn the same way: the outside is always on the same hand.
  return quads.map((q) => (area(q) < 0 ? q.reverse() : q));
}

/** The corners of the edge, one after the other. */
function borde(quads: readonly Cara[]): number[] {
  const cuenta = new Map<number, number>(),
    sigue = new Map<number, number>(),
    lados = quads.flatMap((q) => q.map((v, k) => [v, q[(k + 1) % 4]] as const));
  for (const [v, w] of lados) cuenta.set(lado(v, w), (cuenta.get(lado(v, w)) ?? 0) + 1);
  for (const [v, w] of lados) {
    if (cuenta.get(lado(v, w)) !== 1) continue;
    if (sigue.has(v)) throw new Error('A part of the planet hangs from a corner');
    sigue.set(v, w);
  }
  const out: number[] = [],
    primero = sigue.keys().next().value!;
  for (let v = primero; !out.length || v !== primero; v = sigue.get(v)!) out.push(v);
  return out;
}

/** (x, y) after `k` quarters of a turn. They are two and not a list: this runs many thousands of times. */
const giradaX = (x: number, y: number, k: number) =>
  k === 0 ? x : k === 1 ? -y : k === 2 ? -x : y;
const giradaY = (x: number, y: number, k: number) =>
  k === 0 ? y : k === 1 ? x : k === 2 ? -y : -x;

/** In `suma`, how each corner is pulled for every piece to be a square of its size: x, y and how many pull. */
function tirar(suma: Float64Array, V: readonly Vertice[], quads: readonly Cara[]): void {
  suma.fill(0);
  for (const q of quads) {
    let [cx, cy, sx, sy] = [0, 0, 0, 0];
    for (const v of q) {
      cx += V[v][0];
      cy += V[v][1];
    }
    cx /= 4;
    cy /= 4;
    // The four corners turned to the same place: their average is the corner of the square that fits best.
    for (let k = 0; k < 4; k++) {
      const x = V[q[k]][0] - cx,
        y = V[q[k]][1] - cy;
      sx += giradaX(x, y, (4 - k) % 4);
      sy += giradaY(x, y, (4 - k) % 4);
    }
    const largo = Math.hypot(sx, sy) || 1,
      r = (largo / 4) * 0.6 + LADO * 0.7071 * 0.4;
    sx = (sx / largo) * r;
    sy = (sy / largo) * r;
    for (let k = 0; k < 4; k++) {
      const v = q[k];
      suma[v * 3] += cx + giradaX(sx, sy, k) - V[v][0];
      suma[v * 3 + 1] += cy + giradaY(sx, sy, k) - V[v][1];
      suma[v * 3 + 2]++;
    }
  }
}

export interface Reja {
  readonly V: readonly Punto[];
  /** The four corners of each piece. */
  readonly quads: readonly Cara[];
  /** For the corners of the edge, their angle from the center of the planet. */
  readonly giro: ReadonlyMap<number, number>;
}

export function crearReja(semilla = 107): Reja {
  const V: Vertice[] = [],
    quads = cortar(V, juntar(triangulos(V), crearDado(semilla))),
    orla = borde(quads),
    n = orla.length,
    enOrla = new Set(orla),
    tira = new Float64Array(V.length * 3),
    giro = orla.map((v) => angulo(V[v]));
  for (let k = 1; k < n; k++) while (giro[k] < giro[k - 1] - Math.PI) giro[k] += TAU;

  for (let vuelta = 0; vuelta < VUELTAS; vuelta++) {
    tirar(tira, V, quads);
    V.forEach((p, v) => {
      if (enOrla.has(v)) return;
      const cuantas = tira[v * 3 + 2];
      p[0] += (tira[v * 3] / cuantas) * 0.34;
      p[1] += (tira[v * 3 + 1] / cuantas) * 0.34;
    });
    // The ones of the edge only slide along it, and keep apart from each other.
    orla.forEach((v, k) => {
      const d = angulo([V[v][0] + tira[v * 3] * 0.3, V[v][1] + tira[v * 3 + 1] * 0.3]) - giro[k],
        a = giro[(k + n - 1) % n] - (k ? 0 : TAU),
        b = giro[(k + 1) % n] + (k < n - 1 ? 0 : TAU);
      giro[k] += (d - Math.round(d / TAU) * TAU) * 0.4 + ((a + b) / 2 - giro[k]) * 0.18;
    });
    orla.forEach((v, k) => {
      V[v] = orilla(giro[k]);
    });
  }
  return { V, quads, giro: new Map(orla.map((v, k) => [v, giro[k]])) };
}
