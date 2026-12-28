/*
 * The islands that come out of the pushes of the hand. Each one is a flat grid of heights that lies on the ball, and
 * the lines where those heights go through some numbers.
 */
import { escalon } from '../../../drawings/pincel';
import { contornos, porPiezas } from './contornos';
import {
  alcance,
  lejos,
  mapa,
  mas,
  por,
  punto,
  ronda,
  ruido,
  unidad,
  R,
  type Mapa,
  type V3,
} from './esfera';
import { crearNombres } from './nombres';
import { ES_ARENA, ES_BAJO, ES_CLARO, ES_LOMA, ES_PASTO, nivelDe, type Nivel } from './suelo';
import type { Empuje, Isla } from './tipos';

const UMBRALES = [ES_BAJO, ES_CLARO, ES_ARENA, ES_PASTO, ...ES_LOMA];
/** The shore is not a circle: the noise takes a push this many times farther, at most. */
const LLEGA = 1.17;
/** How much farther than it is each place feels from a push. */
const costaEn = (p: V3): number => ruido(p, 34) * 0.1 + ruido(p, 95) * 0.045;
/** Two pushes that are this near make one island. */
const JUNTA = 0.95;
/** The distance between two places of a grid, and how many it has on a side. */
const PASO = 12.5,
  MINIMO = 21,
  MAXIMO = 113;
/** The middle of a grid and its size go by steps like this: it is the same one while the hand pulls. */
const SALTO = 40;
/** What has this many places of the grid or less is a crumb. */
const MIGA = 3;

/** Where an island is worked out, with what does not change there: its places and their noise. */
interface Grilla {
  readonly c: V3;
  readonly rad: number;
  readonly mapa: Mapa;
  readonly n: number;
  readonly paso: number;
  readonly P: Float32Array;
  readonly costa: Float32Array;
  readonly manchas: Float32Array;
}
function tender(c: V3, rad: number): Grilla {
  const m = mapa(c, Math.abs(c[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]),
    n = Math.max(MINIMO, Math.min(MAXIMO, Math.ceil((2 * rad) / PASO) + 1)),
    paso = (2 * rad) / (n - 1),
    P = new Float32Array(n * n * 3),
    costa = new Float32Array(n * n),
    manchas = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) {
    const p = m.p(-rad + (k % n) * paso, -rad + Math.floor(k / n) * paso);
    P.set(p, k * 3);
    costa[k] = costaEn(p);
    manchas[k] = ruido(p, 60);
  }
  return { c, rad, mapa: m, n, paso, P, costa, manchas };
}

/** What a height becomes with a push, at `t` from its middle, where it is 0, to where it gets, that is 1. */
const empujado = (f: number, alto: number, baja: boolean, t: number): number =>
  f + ((baja ? Math.min(f, alto) : Math.max(f, alto)) - f) * (1 - escalon(0.45, 1, t));
/** A push pulls the ground to its own height, less and less from the middle out. It only looks where it gets. */
function empujar(F: Float32Array, { mapa: m, rad, n, paso, P, costa }: Grilla, b: Empuje): void {
  const { p, r, alto, baja } = b,
    [x, y] = m.xy(p),
    // Far from its middle the map is stretched.
    a = Math.min(2.6, (rad + r) / R),
    llega = (r * LLEGA * a) / Math.sin(a),
    desde = (v: number) => Math.max(1, Math.floor((v - llega + rad) / paso)),
    hasta = (v: number) => Math.min(n - 2, Math.ceil((v + llega + rad) / paso));
  const [i0, i1, j0, j1] = [desde(x), hasta(x), desde(y), hasta(y)];
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * n + i,
        dx = P[k * 3] - p[0],
        dy = P[k * 3 + 1] - p[1],
        dz = P[k * 3 + 2] - p[2],
        t = (Math.sqrt(dx * dx + dy * dy + dz * dz) * R * (1 + costa[k])) / r;
      if (t >= 1) continue;
      F[k] = empujado(F[k], alto, baja, t);
    }
}

/** From one corner of a cell of the grid to the other. */
const CELDA = PASO * Math.SQRT2;
/** The level of the ground at `p`, from the pushes and not from a grid: land that is far away does not change it. */
export function empujadoEn(p: V3, empujes: readonly Empuje[]): Nivel {
  const [x, y, z] = p,
    lejania = (R * (1 + costaEn(p))) ** 2;
  let f = 0;
  for (const { p: q, r, alto, baja } of empujes) {
    // Most of them are far away: the square is enough to know it.
    const t2 = (((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2) * lejania) / (r * r);
    if (t2 < 1) f = empujado(f, alto, baja, Math.sqrt(t2));
  }
  return nivelDe(f);
}
/**
 * The same, and 0 if it is another one less than a cell away: beside a border the grid is the one that knows where the
 * ground is, and it moves a bit when its island grows, also far from there. Anywhere else, both say the same.
 */
export function firmeEn(p: V3, empujes: readonly Empuje[]): Nivel {
  const nivel = empujadoEn(p, empujes);
  return ronda(p, CELDA, 6).every((q) => empujadoEn(q, empujes) === nivel) ? nivel : 0;
}

/** The places that touch `k` and are at the same side of `u`; null when they are too many to be a crumb. */
function miga(F: Float32Array, n: number, k: number, u: number): number[] | null {
  const alta = F[k] >= u,
    // The lines never join two high places by their corners, so two low ones are joined there.
    lados = alta ? [-1, 1, -n, n] : [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1],
    grupo = [k];
  for (const c of grupo)
    for (const d of lados) {
      const o = c + d;
      if (F[o] >= u !== alta || grupo.includes(o)) continue;
      if (grupo.length === MIGA || F[o] === undefined) return null;
      grupo.push(o);
    }
  return grupo;
}
/**
 * A rock or a puddle that is too small to be drawn is taken out of the heights too. Without this, a path
 * finds land in the middle of the sea where nobody sees any.
 */
function barrer(F: Float32Array, n: number): void {
  for (const u of UMBRALES)
    for (let k = n + 1; k < F.length - n - 1; k++) {
      const alta = F[k] >= u;
      // Every crumb has one place like this: the first one of its first row.
      if (F[k - 1] >= u === alta || F[k - n] >= u === alta) continue;
      for (const c of miga(F, n, k, u) ?? []) F[c] = u + (alta ? -0.01 : 0.01);
    }
}

function levantarUna(g: Grilla, nombre: string, id: number, empujes: readonly Empuje[]): Isla {
  const { c, rad, mapa: m, n, paso, manchas } = g,
    F = new Float32Array(n * n),
    luz = new Float32Array(n * n).fill(-1),
    sombra = new Float32Array(n * n).fill(-1);
  for (const b of empujes) empujar(F, g, b);
  barrer(F, n);
  for (let k = 0; k < F.length; k++) {
    const f = F[k];
    if (f < ES_BAJO) continue;
    const dentro = f - ES_PASTO,
      [l1, l2, l3] = ES_LOMA,
      escalones = Math.min(Math.abs(f - l1), Math.abs(f - l2), Math.abs(f - l3));
    luz[k] = Math.min(dentro * 4, 1) + manchas[k] * 0.9 - 0.9;
    sombra[k] = Math.min(dentro * 6, escalones * 5, 1) - manchas[k] * 0.95 - 1.05;
  }
  const lugar = (i: number, j: number) => m.p(-rad + i * paso, -rad + j * paso),
    [bajo, claro, arena, pasto, ...lomas] = contornos(F, n, UMBRALES, lugar);
  return {
    id,
    nombre,
    c,
    rad,
    cos: alcance(rad),
    mapa: m,
    n,
    paso,
    F,
    bajo,
    claro,
    arena,
    pasto,
    lomas: lomas.map(porPiezas),
    luz: contornos(luz, n, [0], lugar)[0],
    sombra: contornos(sombra, n, [0], lugar)[0],
  };
}

/** The pushes that touch each other, in the order in which they were made. */
function agrupar(altos: readonly Empuje[]): Empuje[][] {
  const de = altos.map((_, i) => i),
    raiz = (i: number): number => (de[i] === i ? i : (de[i] = raiz(de[i])));
  for (let i = 0; i < altos.length; i++)
    for (let j = 0; j < i; j++) {
      const a = altos[i],
        b = altos[j];
      if (punto(a.p, b.p) > alcance((a.r + b.r) * JUNTA)) de[raiz(i)] = raiz(j);
    }
  const grupos = new Map<number, Empuje[]>();
  altos.forEach((b, i) => {
    const g = grupos.get(raiz(i));
    if (g) g.push(b);
    else grupos.set(raiz(i), [b]);
  });
  return [...grupos.values()];
}
/** Around where the grid of some pushes goes, and how far it gets. */
function sitio(g: readonly Empuje[]): { readonly c: V3; readonly rad: number } {
  const [x, y, z] = unidad(g.reduce((s: V3, b) => mas(s, b.p, b.r * b.r), por(g[0].p, 0))),
    salta = (v: number) => Math.round((v * R) / SALTO),
    c = unidad([salta(x), salta(y), salta(z)]),
    rad = Math.max(...g.map((b) => lejos(c, b.p) + b.r * LLEGA)),
    // The first and the last places are always water: they have to be out of it, also when they are far apart.
    borde = Math.max(PASO, (2 * rad) / (MAXIMO - 3));
  return { c, rad: Math.ceil((rad + borde) / SALTO) * SALTO };
}

/** The islands of some pushes. The ones that nobody touched are the same objects as the last time. */
export function crearLevantar(): (empujes: readonly Empuje[]) => readonly Isla[] {
  const nombrar = crearNombres();
  let hechas = new Map<string, Isla>(),
    grillas = new Map<string, Grilla>(),
    numero = 0;
  return (empujes) => {
    const antes = hechas,
      tendidas = grillas;
    hechas = new Map();
    grillas = new Map();
    const planes = agrupar(empujes.filter((b) => !b.baja)).map((g) => {
      const { c, rad } = sitio(g),
        suyos = empujes.filter((b) => (b.baja ? lejos(c, b.p) < rad + b.r * LLEGA : g.includes(b))),
        clave = suyos.map((b) => `${b.id}:${b.alto.toFixed(3)}:${b.r.toFixed(1)}`).join(),
        donde = [...c, rad].join();
      return { g, c, rad, suyos, clave, donde, ya: antes.get(clave) };
    });
    const nombres = nombrar(
      planes.filter(({ ya }) => !ya).map(({ g }) => ({ letra: 'i', lugares: g.map((b) => b.p) })),
      new Set(planes.flatMap(({ ya }) => ya?.nombre ?? [])),
    );
    let n = 0;
    for (const { c, rad, suyos, clave, donde, ya } of planes) {
      const grilla = tendidas.get(donde) ?? tender(c, rad);
      grillas.set(donde, grilla);
      hechas.set(clave, ya ?? levantarUna(grilla, nombres[n++], ++numero, suyos));
    }
    return [...hechas.values()];
  };
}
