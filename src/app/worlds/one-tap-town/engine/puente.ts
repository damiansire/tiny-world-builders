/* Bridges and piers: the same boards, that lean on the ground or on another bridge. */
import { azar } from '../../../drawings/azar';
import { alturaDelPuente, deLargo, tramos } from './camino';
import { pata } from './casa';
import { ver } from './mapa';
import type { Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { cara, cinta, entre, tintar, type Linea } from './trazos';

/** Half as wide as the bridge. */
const ANCHO = 21;
const TABLAS = ['#dba567', '#cf9557', '#e3b176'],
  CANTO = '#8a5a3c',
  CLARA = '#e9b878';

/** A place along the bridge: how high it is, and its two edges. */
interface Corte {
  readonly h: number;
  readonly orillas: readonly [Punto, Punto];
}
type Largo = readonly Corte[];
const enLaOrilla = (o: Corte, cual: 0 | 1, sube = 0): Punto => ver(...o.orillas[cual], o.h + sube);

function cortar(l: readonly Punto[], d: Dibujo, i: number): Largo {
  const n = l.length - 1;
  return l.map((p, k) => {
    const [ax, ay] = l[Math.max(0, k - 1)],
      [bx, by] = l[Math.min(n, k + 1)],
      largo = Math.hypot(bx - ax, by - ay) || 1,
      nx = (-(by - ay) / largo) * ANCHO,
      ny = ((bx - ax) / largo) * ANCHO;
    const orillas: Corte['orillas'] = [
      [p[0] + nx, p[1] + ny],
      [p[0] - nx, p[1] - ny],
    ];
    return { h: alturaDelPuente(d, k / n, i), orillas };
  });
}

function baranda(ctx: Lienzo, l: Largo, cual: 0 | 1): void {
  const palos = l.filter((_, k) => k % 3 === 0 || k === l.length - 1),
    arriba = l.map((o) => enLaOrilla(o, cual, 17));
  for (const [ancho, color] of [
    [5, undefined],
    [2.2, '#c98d52'],
  ] as const)
    for (const o of palos) cinta(ctx, [enLaOrilla(o, cual), enLaOrilla(o, cual, 20)], ancho, color);
  cinta(ctx, arriba, 5.4);
  cinta(ctx, arriba, 2.4, CLARA);
}
/** The boards, one by one, from the back to the front. */
function tablas(ctx: Lienzo, l: Largo, semilla: number, separa: number): void {
  const n = l.length - 1,
    medio = ([a, b]: Corte['orillas']) => entre(a, b, 0.5);
  let largo = 0;
  for (let k = 1; k <= n; k++) {
    const a = medio(l[k - 1].orillas),
      b = medio(l[k].orillas);
    largo += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const cuantas = Math.round(largo / 8.5);
  const en = (t: number, cual: 0 | 1): Punto => {
    const f = Math.min(n - 0.0001, t * n),
      k = Math.floor(f);
    return entre(enLaOrilla(l[k], cual), enLaOrilla(l[k + 1], cual), f - k);
  };
  const orden = Array.from({ length: cuantas }, (_, k) => k);
  if (medio(l[0].orillas)[1] > medio(l[n].orillas)[1]) orden.reverse();
  for (const k of orden) {
    const [a, b] = [k / cuantas, (k + 0.86) / cuantas],
      color = TABLAS[Math.floor(azar(semilla + k * separa) * 3)];
    cara(ctx, [en(a, 0), en(b, 0), en(b, 1), en(a, 1)], color, null);
  }
}
/** Both edges of the floor and what is seen of its side. The ends are open: the next piece goes on from there. */
function tintaDelPiso(l: Largo): Linea[] {
  const lineas: Linea[] = [];
  for (const cual of [0, 1] as const)
    for (let k = 1; k < l.length; k++)
      for (const baja of [0, -6])
        lineas.push([
          enLaOrilla(l[k - 1], cual, baja),
          enLaOrilla(l[k], cual, baja),
          k === 1 || k === l.length - 1,
        ]);
  return lineas;
}

export function dibujarPuente(ctx: Lienzo, c: Celda, d: Dibujo): void {
  const todos = tramos(c, d).map((l, i) => cortar(l, d, i)),
    [primero] = todos,
    // Where nobody goes on: the middle of a pier, or both ends of the one that is alone.
    fines = d.muelle ? (d.conecta.length ? [primero[0]] : primero) : [];
  for (const l of todos)
    for (const k of d.muelle ? [0, l.length - 1] : [3, l.length - 4])
      for (const p of l[Math.max(0, k)].orillas) pata(ctx, p, l[Math.max(0, k)].h - 3, -19, 8);
  for (const l of todos) tintar(ctx, tintaDelPiso(l), 4.8);
  for (const fin of fines) {
    const [a, b] = [enLaOrilla(fin, 0), enLaOrilla(fin, 1)],
      [e, f] = [enLaOrilla(fin, 0, -6), enLaOrilla(fin, 1, -6)];
    tintar(ctx, [[a, b], [e, f], [a, e], [b, f]], 4.8); // prettier-ignore
  }
  for (const l of todos)
    for (const baja of [-6, 0]) {
      const ida = l.map((o) => enLaOrilla(o, 0, baja)),
        vuelta = l.map((o) => enLaOrilla(o, 1, baja)).reverse();
      cara(ctx, [...ida, ...vuelta], CANTO);
    }
  for (const l of todos) tablas(ctx, l, c.id, todos.length > 1 ? 1.5 : 1);
  for (const fin of fines)
    for (const cual of [0, 1] as const) {
      const poste = [enLaOrilla(fin, cual, -2), enLaOrilla(fin, cual, 13)];
      cinta(ctx, poste, 9.5);
      cinta(ctx, poste, 5.2, CLARA);
    }
  if (conBaranda(d)) baranda(ctx, primero, laDeAtras(primero));
}
/** The rail that goes in front of whoever is on the bridge. */
export function dibujarBaranda(ctx: Lienzo, c: Celda, d: Dibujo): void {
  const l = cortar(tramos(c, d)[0], d, 0);
  baranda(ctx, l, laDeAtras(l) ? 0 : 1);
}
/** Only where it goes from one side to the other: in a crossing they would be in the way. */
export const conBaranda = (d: Dibujo): boolean => d.puente && deLargo(d);
function laDeAtras(l: Largo): 0 | 1 {
  const y = (cual: 0 | 1) => l.reduce((s, o) => s + o.orillas[cual][1], 0);
  return y(0) < y(1) ? 0 : 1;
}
