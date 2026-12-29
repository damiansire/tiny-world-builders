/* The ground: what the strokes of the hand leave, and what comes out of it. No drawing here. */
import { limitar } from '../../../drawings/azar';
import type { Caja, Campo, Isla, Linea, Loma, Paso, Punto, Suelo, Toque } from './tipos';

/** How flat the ground looks: a circle on it is an ellipse this much lower. */
export const K = 0.56;
/** How high a terrace is over the ground of its island. */
export const ALTO = 60;
/** How far from the edge of a terrace its stairs arrive to the ground. */
export const LARGO = 78;
const C = 16,
  X0 = -2000,
  Y0 = -1520,
  NX = 251,
  NY = 191,
  N = NX * NY;
const TOPE = 60;

export function hash(i: number, j: number, s: number): number {
  let h =
    Math.imul(i | 0, 374761393) +
    Math.imul(j | 0, 668265263) +
    Math.imul(s | 0, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise from 0 to 1. With a period, it repeats. */
export function ruido(x: number, y: number, s = 0, px = 0, py = 0): number {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j;
  const m = (a: number, b: number) =>
    hash(px ? ((a % px) + px) % px : a, py ? ((b % py) + py) % py : b, s);
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  const a = m(i, j),
    b = m(i + 1, j),
    c = m(i, j + 1),
    d = m(i + 1, j + 1);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

/** A stroke of any kind: with `signo` -1 it takes away. */
export interface Pincelada {
  readonly puntos: readonly Toque[];
  readonly signo?: 1 | -1;
}
/** The grid of a field. */
interface Malla {
  readonly nx: number;
  readonly ny: number;
  readonly cx: number;
  readonly cy: number;
  readonly x0: number;
  readonly y0: number;
}

/** The shore is never the circle of the brush: this is what it goes in and out. */
const ORILLA = new Float32Array(N);
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const x = X0 + i * C,
      y = Y0 + j * C;
    ORILLA[j * NX + i] =
      (ruido(x / 150, y / 170, 3) - 0.5) * 52 + (ruido(x / 62, y / 70, 8) - 0.5) * 24;
  }

/** The most that `ORILLA` can move a shore: half of 52 and half of 24. */
const VAIVEN = 38;

const suyo = new Float32Array(N);
/** What a stroke covers: inside it is more than 0. Its points are [x, y, radius]. */
function cubre(
  trazo: Pincelada,
  orilla: number,
): { i0: number; i1: number; j0: number; j1: number } {
  let i0 = NX,
    i1 = -1,
    j0 = NY,
    j1 = -1;
  const p = trazo.puntos;
  const tramos: [Toque, Toque][] =
    p.length === 1 ? [[p[0], p[0]]] : p.slice(1).map((b, k) => [p[k], b]);
  for (const [a, b] of tramos) {
    const r = Math.max(a[2], b[2]) + TOPE;
    i0 = Math.min(i0, Math.floor((Math.min(a[0], b[0]) - r - X0) / C));
    i1 = Math.max(i1, Math.ceil((Math.max(a[0], b[0]) + r - X0) / C));
    j0 = Math.min(j0, Math.floor((Math.min(a[1], b[1]) - r - Y0) / C));
    j1 = Math.max(j1, Math.ceil((Math.max(a[1], b[1]) + r - Y0) / C));
  }
  i0 = Math.max(1, i0);
  j0 = Math.max(1, j0);
  i1 = Math.min(NX - 2, i1);
  j1 = Math.min(NY - 2, j1);
  for (let j = j0; j <= j1; j++) suyo.fill(-1e6, j * NX + i0, j * NX + i1 + 1);
  for (const [a, b] of tramos) {
    const r = Math.max(a[2], b[2]) + TOPE,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l2 = dx * dx + dy * dy || 1;
    const ia = Math.max(i0, Math.floor((Math.min(a[0], b[0]) - r - X0) / C)),
      ib = Math.min(i1, Math.ceil((Math.max(a[0], b[0]) + r - X0) / C));
    const ja = Math.max(j0, Math.floor((Math.min(a[1], b[1]) - r - Y0) / C)),
      jb = Math.min(j1, Math.ceil((Math.max(a[1], b[1]) + r - Y0) / C));
    for (let j = ja; j <= jb; j++)
      for (let i = ia; i <= ib; i++) {
        const x = X0 + i * C - a[0],
          y = Y0 + j * C - a[1];
        const t = limitar((x * dx + y * dy) / l2, 0, 1);
        const v = a[2] + (b[2] - a[2]) * t - Math.hypot(x - dx * t, y - dy * t);
        const n = j * NX + i;
        if (v > suyo[n]) suyo[n] = v;
      }
  }
  if (orilla)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) suyo[j * NX + i] += ORILLA[j * NX + i] * orilla;
  return { i0, i1, j0, j1 };
}
const juntaSuave = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

/** One picture of the pile every so many strokes, and the last few: any other is done again from there. */
const CADA = 24,
  ULTIMAS = 4;
/**
 * The strokes one over the other. Those that did not change since the last time are not done again: while the
 * hand draws, only its stroke is. Each picture takes 190 kB, so a world with hundreds of strokes keeps a few.
 */
export function capas(orilla: number, k: number): (trazos: readonly Pincelada[]) => Campo {
  let antes: readonly Pincelada[] = [];
  const hechas = new Map<number, Campo>();
  const nada = new Float32Array(N).fill(-TOPE);
  return (trazos) => {
    let n = 0;
    while (n < trazos.length && n < antes.length && trazos[n] === antes[n]) n++;
    antes = trazos;
    for (const t of hechas.keys()) if (t >= n) hechas.delete(t);
    let desde = n - 1;
    while (desde >= 0 && !hechas.has(desde)) desde--;
    let campo = hechas.get(desde) ?? nada;
    for (let t = desde + 1; t < trazos.length; t++) {
      campo = campo.slice();
      apilar(campo, trazos[t], orilla, k);
      if (t % CADA === CADA - 1 || t >= trazos.length - ULTIMAS) hechas.set(t, campo);
    }
    for (const t of hechas.keys())
      if (t % CADA !== CADA - 1 && t < trazos.length - ULTIMAS) hechas.delete(t);
    return campo;
  };
}
function apilar(campo: Campo, trazo: Pincelada, orilla: number, k: number): void {
  const { i0, i1, j0, j1 } = cubre(trazo, orilla);
  const quita = (trazo.signo ?? 1) < 0;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const c = j * NX + i;
      const v = quita ? -juntaSuave(-campo[c], suyo[c], 18) : juntaSuave(campo[c], suyo[c], k);
      campo[c] = limitar(v, -TOPE, TOPE);
    }
}

/** The world has an end: the land that gets there finds a shore, not the edge of the grid. */
const ORILLA_DEL_MUNDO = new Float32Array(N);
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const c = j * NX + i;
    ORILLA_DEL_MUNDO[c] = Math.min(i, NX - 1 - i, j, NY - 1 - j) * C - 100 + ORILLA[c];
  }
export const hastaElBorde = (campo: Campo): Campo =>
  campo.map((v, c) => Math.min(v, ORILLA_DEL_MUNDO[c]));
export const cabeEnElMundo = (x: number, y: number): boolean =>
  enCampo(ORILLA_DEL_MUNDO, x, y) > 24;

export const enCampo = (f: Campo, x: number, y: number): number => {
  const a = (x - X0) / C,
    b = (y - Y0) / C,
    i = Math.floor(a),
    j = Math.floor(b);
  if (i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1) return -TOPE;
  const u = a - i,
    v = b - j,
    n = j * NX + i;
  return (f[n] * (1 - u) + f[n + 1] * u) * (1 - v) + (f[n + NX] * (1 - u) + f[n + NX + 1] * u) * v;
};

/**
 * Where the nearest ground is from a place, as a direction, or null when there is none at `r` or less. The field
 * cannot say it: around what a bite took away it still slopes up to the shore that was there.
 *
 * `r` is as far as a shore can be where the field says -44, the edge for the hand: 44 and `VAIVEN`.
 */
export function haciaTierra(f: Campo, x: number, y: number, r = 44 + VAIVEN): Punto | null {
  const celdas = Math.ceil(r / C),
    i = Math.round((x - X0) / C),
    j = Math.round((y - Y0) / C);
  const hay: { dx: number; dy: number; d: number }[] = [];
  for (let b = Math.max(0, j - celdas); b <= Math.min(NY - 1, j + celdas); b++)
    for (let a = Math.max(0, i - celdas); a <= Math.min(NX - 1, i + celdas); a++) {
      const dx = X0 + a * C - x,
        dy = Y0 + b * C - y,
        d = Math.hypot(dx, dy);
      if (f[b * NX + a] > 0 && d <= r) hay.push({ dx, dy, d });
    }
  if (!hay.length) return null;
  // The grid is coarse, so one place would give a crooked direction: the closest ones give it together.
  const cerca = Math.min(...hay.map((p) => p.d)) + C * 1.5,
    juntas = hay.filter((p) => p.d <= cerca);
  return [juntas.reduce((s, p) => s + p.dx, 0), juntas.reduce((s, p) => s + p.dy, 0)];
}

const SIGUE: (string[] | null)[] = [
  [],
  ['TL'],
  ['RT'],
  ['RL'],
  ['BR'],
  null,
  ['BT'],
  ['BL'],
  ['LB'],
  ['TB'],
  null,
  ['RB'],
  ['LR'],
  ['TR'],
  ['LT'],
  [],
];
/** The closed lines where a field is `iso`. Clockwise around what is inside; around a hole, the other way. */
export function contornos(
  f: Campo,
  iso = 0,
  { nx = NX, ny = NY, cx = C, cy = C, x0 = X0, y0 = Y0 }: Partial<Malla> = {},
): Linea[] {
  const sigue = new Map<number, number>();
  const lado = (l: string, i: number, j: number): number =>
    l === 'T'
      ? (j * nx + i) * 2
      : l === 'B'
        ? ((j + 1) * nx + i) * 2
        : l === 'L'
          ? (j * nx + i) * 2 + 1
          : (j * nx + i + 1) * 2 + 1;
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0, n = j * nx; i < nx - 1; i++, n++) {
      const a = f[n] > iso,
        b = f[n + 1] > iso,
        c = f[n + nx + 1] > iso,
        d = f[n + nx] > iso;
      const caso = (a ? 1 : 0) + (b ? 2 : 0) + (c ? 4 : 0) + (d ? 8 : 0);
      if (!caso || caso === 15) continue;
      let pasos = SIGUE[caso];
      if (!pasos) {
        const lleno = f[n] + f[n + 1] + f[n + nx] + f[n + nx + 1] > 4 * iso;
        pasos =
          caso === 5 ? (lleno ? ['TR', 'BL'] : ['TL', 'BR']) : lleno ? ['LT', 'RB'] : ['RT', 'LB'];
      }
      for (const p of pasos) sigue.set(lado(p[0], i, j), lado(p[1], i, j));
    }
  const punto = (e: number): Punto => {
    const n = e >> 1,
      i = n % nx,
      j = (n - i) / nx,
      v = e & 1;
    const a = f[n],
      b = f[v ? n + nx : n + 1],
      t = (iso - a) / (b - a || 1);
    return v ? [x0 + i * cx, y0 + (j + t) * cy] : [x0 + (i + t) * cx, y0 + j * cy];
  };
  const lineas: Linea[] = [];
  while (sigue.size) {
    const [primero] = sigue.keys();
    const linea: Linea = [];
    for (let e: number | undefined = primero; e !== undefined;) {
      linea.push(punto(e));
      const s: number | undefined = sigue.get(e);
      sigue.delete(e);
      e = s === primero ? undefined : s;
    }
    if (linea.length > 3) lineas.push(linea);
  }
  return lineas;
}

export function areaDe(l: Linea): number {
  let a = 0;
  for (let k = 0, n = l.length; k < n; k++) {
    const p = l[k],
      q = l[(k + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
/** The same closed line with a point every `paso`, and its corners softened. */
export function parejo(l: Linea, paso: number, veces = 2): Linea {
  const n = l.length;
  let largo = 0;
  const acum = [0];
  for (let k = 0; k < n; k++) {
    const p = l[k],
      q = l[(k + 1) % n];
    largo += Math.hypot(q[0] - p[0], q[1] - p[1]);
    acum.push(largo);
  }
  const m = Math.max(8, Math.round(largo / paso));
  let r: Linea = [];
  for (let k = 0, t = 0; k < m; k++) {
    const s = (k / m) * largo;
    while (acum[t + 1] < s) t++;
    const u = (s - acum[t]) / (acum[t + 1] - acum[t] || 1),
      p = l[t],
      q = l[(t + 1) % n];
    r.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
  }
  for (let v = 0; v < veces; v++)
    r = r.map((p, k) => {
      const a = r[(k + m - 1) % m],
        b = r[(k + 1) % m];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  return r;
}
/** The sides of a line by the height where they are: only the ones that cross a row are looked at. */
interface Franjas {
  readonly desde: number;
  readonly lados: number[][];
}
const FRANJA = 16;
const franjas = new WeakMap<Linea, Franjas>();
function franjasDe(l: Linea): Franjas {
  const ya = franjas.get(l);
  if (ya) return ya;
  const fila = (y: number) => Math.floor(y / FRANJA),
    desde = fila(l.reduce((m, p) => Math.min(m, p[1]), Infinity)),
    lados: number[][] = [];
  l.forEach((a, k) => {
    const b = l[k ? k - 1 : l.length - 1],
      hasta = fila(Math.max(a[1], b[1])) - desde;
    for (let f = fila(Math.min(a[1], b[1])) - desde; f <= hasta; f++) (lados[f] ??= []).push(k);
  });
  const r = { desde, lados };
  franjas.set(l, r);
  return r;
}
/** Whether a place is inside a closed line. A line that was asked about must not change afterwards. */
export function dentro(l: Linea, x: number, y: number): boolean {
  const { desde, lados } = franjasDe(l);
  let d = false;
  for (const k of lados[Math.floor(y / FRANJA) - desde] ?? []) {
    const a = l[k],
      b = l[k ? k - 1 : l.length - 1];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) d = !d;
  }
  return d;
}
export const cajaDe = (l: Linea): Caja =>
  l.reduce(
    (c, [x, y]) => ({
      x0: Math.min(c.x0, x),
      y0: Math.min(c.y0, y),
      x1: Math.max(c.x1, x),
      y1: Math.max(c.y1, y),
    }),
    { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 },
  );

/** What is smaller than `area` is not an island, or not a terrace. `paso` is how its line is drawn. */
export const ISLA = { area: 5200, paso: 15 },
  LOMA = { area: 3400, paso: 13 };
/** A smaller hole is not drawn, in an island or in a terrace. */
const HOYO = 900;
/**
 * The lines of a field are asked for twice, to clean it and to draw it, and most of the times it was clean. So a
 * field whose lines were asked for never changes: who cleans it works on a copy.
 */
const yaHechas = new WeakMap<Campo, Linea[]>();
const lineasDe = (campo: Campo): Linea[] => {
  const l = yaHechas.get(campo) ?? contornos(campo);
  yaHechas.set(campo, l);
  return l;
};
/** Every place of the grid in the box of a line, and `mas` cells around it. */
function alrededor(l: Linea, mas: number, cada: (i: number, j: number, n: number) => void): void {
  const { x0, y0, x1, y1 } = cajaDe(l),
    i1 = Math.min(NX - 1, Math.ceil((x1 - X0) / C) + mas),
    j1 = Math.min(NY - 1, Math.ceil((y1 - Y0) / C) + mas);
  for (let j = Math.max(0, Math.floor((y0 - Y0) / C) - mas); j <= j1; j++)
    for (let i = Math.max(0, Math.floor((x0 - X0) / C) - mas); i <= i1; i++) cada(i, j, j * NX + i);
}
/** Writes the same number in what a line has inside. */
const llenar = (campo: Campo, l: Linea, v: number): void =>
  alrededor(l, 0, (i, j, n) => {
    if (dentro(l, X0 + i * C, Y0 + j * C)) campo[n] = v;
  });
/** How far the nearest void is from a place of the grid, or Infinity when it is further than `TOPE`. */
function alVacio(campo: Campo, i: number, j: number): number {
  const celdas = Math.ceil(TOPE / C) + 1;
  let d2 = Infinity;
  for (let b = Math.max(0, j - celdas); b <= Math.min(NY - 1, j + celdas); b++)
    for (let a = Math.max(0, i - celdas); a <= Math.min(NX - 1, i + celdas); a++)
      if (campo[b * NX + a] <= 0) d2 = Math.min(d2, (a - i) * (a - i) + (b - j) * (b - j));
  return Math.sqrt(d2) * C;
}
/**
 * The same field without what is too small to be drawn: nothing holds on to ground, or to void, that nobody sees.
 * What is small is measured on the line that is drawn, as `separar` does. That is slow, so the raw one goes first.
 */
export function sinMigas(campo: Campo, { area, paso }: typeof ISLA): Campo {
  const esChica = (cruda: number, l: Linea, signo: 1 | -1, tope: number): boolean =>
    cruda > 0 && cruda < tope * 2 && areaDe(parejo(l, paso)) * signo <= tope;
  // First the holes: a crumb with a hole in it would leave a speck.
  const hoyos = lineasDe(campo).filter((l) => esChica(-areaDe(l), l, -1, HOYO));
  let limpio = campo;
  if (hoyos.length) {
    limpio = campo.slice();
    for (const l of hoyos) llenar(limpio, l, 1);
    // It is ground now, there and around, and how far the shore is has to be measured again. A place next to a real
    // shore is one cell away from the void: with one cell less it keeps its value, and no line moves.
    for (const l of hoyos)
      alrededor(l, Math.ceil((TOPE + VAIVEN) / C) + 1, (i, j, n) => {
        if (limpio[n] > 0 && limpio[n] < TOPE)
          limpio[n] = Math.max(limpio[n], Math.min(TOPE, alVacio(limpio, i, j) - C));
      });
  }
  const migas = lineasDe(limpio).filter((l) => esChica(areaDe(l), l, 1, area));
  if (!migas.length) return limpio;
  limpio = limpio.slice();
  for (const l of migas) llenar(limpio, l, -TOPE);
  return limpio;
}
/** Of the pieces of ground that a line is inside of, the smallest. */
const deQuien = <T extends { readonly puntos: Linea; readonly area: number }>(
  todas: readonly T[],
  l: Linea,
): T | undefined =>
  todas.filter((s) => dentro(s.puntos, l[0][0], l[0][1])).sort((a, b) => a.area - b.area)[0];
/** One island for each piece of ground that does not touch another, the ones in front last. */
export function separar({ tierra, loma }: Suelo): Isla[] {
  const lineas = lineasDe(tierra).map((l) => parejo(l, ISLA.paso));
  const islas = lineas
    .filter((l) => areaDe(l) > ISLA.area)
    .map((puntos) => {
      const caja = cajaDe(puntos),
        area = areaDe(puntos);
      let x = 0,
        y = 0;
      for (const p of puntos) {
        x += p[0];
        y += p[1];
      }
      return {
        puntos,
        caja,
        area,
        centro: [x / puntos.length, y / puntos.length] as Punto,
        hoyos: [] as Linea[],
        lomas: [] as Loma[],
        fondo: 58 + 0.21 * Math.sqrt(area),
      };
    });
  for (const l of lineas) if (areaDe(l) < -HOYO) deQuien(islas, l)?.hoyos.push(l);
  const deLomas = lineasDe(loma).map((l) => parejo(l, LOMA.paso));
  for (const l of deLomas) {
    const a = areaDe(l);
    if (a > LOMA.area)
      deQuien(islas, l)?.lomas.push({ puntos: l, caja: cajaDe(l), area: a, hoyos: [] });
  }
  const lomas = islas.flatMap((s) => s.lomas);
  for (const l of deLomas) if (areaDe(l) < -HOYO) deQuien(lomas, l)?.hoyos.push(l);
  return islas.sort((a, b) => a.caja.y1 - b.caja.y1);
}
export const islaEn = (islas: readonly Isla[], x: number, y: number): number =>
  islas.findIndex(
    (s) =>
      x > s.caja.x0 &&
      x < s.caja.x1 &&
      y > s.caja.y0 &&
      y < s.caja.y1 &&
      dentro(s.puntos, x, y) &&
      !s.hoyos.some((h) => dentro(h, x, y)),
  );

/** The last one of a list that has something. */
export const ultimo = <T>(l: readonly T[]): T => l[l.length - 1];

/** Points every `paso` along a stroke, with where each one looks. */
export function recorrer(puntos: readonly (readonly number[])[], paso = 9): Paso[] {
  const r: Paso[] = [];
  let falta = 0,
    s = 0;
  for (let k = 1; k < puntos.length; k++) {
    const a = puntos[k - 1],
      b = puntos[k],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    const dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l;
    for (; falta <= l; falta += paso)
      r.push({ x: a[0] + dx * falta, y: a[1] + dy * falta, dx, dy, s: s + falta });
    falta -= l;
    s += l;
  }
  const u = ultimo(puntos),
    v = puntos.at(-2) ?? u,
    l = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1;
  if (r.length && Math.hypot(ultimo(r).x - u[0], ultimo(r).y - u[1]) > 1)
    r.push({ x: u[0], y: u[1], dx: (u[0] - v[0]) / l, dy: (u[1] - v[1]) / l, s });
  return r;
}
export const largoDe = (p: readonly (readonly number[])[]): number =>
  p.reduce((n, q, k) => (k ? n + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0), 0);
/** What the hand drew, without its trembling. */
export function alisar(puntos: Linea, paso = 30): Linea {
  if (puntos.length < 3) return puntos;
  let p = recorrer(puntos, paso).map((q): Punto => [q.x, q.y]);
  for (let v = 0; v < 3; v++)
    p = p.map((q, k) =>
      k && k < p.length - 1
        ? [(p[k - 1][0] + 2 * q[0] + p[k + 1][0]) / 4, (p[k - 1][1] + 2 * q[1] + p[k + 1][1]) / 4]
        : q,
    );
  return p;
}
