/*
 * The questions that a piece asks to the ones around it. All of them are pure: with the same neighbours, the
 * same answer. In which order they are asked is in `mundo.ts`.
 */
import { azar } from '../../../drawings/azar';
import { LADOS, PISO, altura, tope } from './mapa';
import { alrededor, contraria } from './tablero';
import type { Arco, Brote, Pieza, Trato, Volumen } from './tipos';

/** A courtyard has at most this many pieces. */
const PATIO = 4;
/** From this level up it is a mountain: it has pines, and its water comes down. */
export const MONTANA = 3;
/** How far two towers can be and still be tied together, and how many ropes each one holds. */
const ALCANCE = 640,
  CUERDAS = 2;

/** Where the feet are: on the water, on the boards that go over it. */
export const pieDe = (nivel: number): number => altura(Math.max(1, nivel));

/**
 * How `a` takes what is beside it. Both sides of a wall ask, and their answers have to match. Two floors and three
 * levels are 4 apart: each house keeps its roof, because in one for both that step would be seen as a crack.
 */
export function trato(a: Volumen | null, b: Volumen | null | undefined): Trato {
  if (!a || !b) return 0;
  if (tope(b) > tope(a) + 4) return 2;
  return a.estilo === b.estilo && Math.abs(tope(a) - tope(b)) < 4 ? 1 : 3;
}

/** The houses that a path has at both sides, at its height. Over it there is room for as much as the lower one. */
export function entreCasas(yo: Pieza): Arco | null {
  const hasta = yo.agua() ? 1 : 0;
  for (const k of [0, 1]) {
    const a = yo.lados[k],
      b = yo.lados[k + 2];
    if (!a?.casa() || !b?.casa() || a.nivel() !== b.nivel()) continue;
    if (Math.abs(a.nivel() - yo.nivel()) <= hasta)
      return { k, pisos: Math.min(a.pisos(), b.pisos()) };
  }
  return null;
}
/** What a piece fills in the air. The room over a path copies the house at its side. */
export function loQueLlena(yo: Pieza): Volumen | null {
  const { estilo, pisos } = yo.mano(),
    arco = yo.arco();
  if (yo.casa()) return { nivel: Math.max(1, yo.nivel()), base: 0, pisos, estilo };
  if (!arco || arco.pisos < 2) return null;
  const casa = yo.lados[arco.k]!.mano();
  return { nivel: Math.max(1, casa.nivel), base: 1, pisos: arco.pisos, estilo: casa.estilo };
}

/** Whatever is beside it ends more than one floor lower. What counts is how high it gets, hill and all. */
export function sobresale(yo: Pieza): boolean {
  const alto = tope(yo.volumen()!);
  return yo.vecinas.every((v) => {
    const suyo = v.volumen();
    return !suyo || tope(suyo) < alto - PISO;
  });
}
/** Of the houses under one roof, the one with the lowest number: no two that touch have what only one needs. */
export const laPrimera = (yo: Pieza): boolean =>
  yo.lados.every((v, k) => yo.techo()[k] !== 1 || !v!.casa() || v!.id > yo.id);

/** An empty place, of some pieces at most, with houses all around. A house on the water closes it too. */
export function encerrada(yo: Pieza): boolean {
  const vistas = new Set([yo]),
    cola = [yo];
  for (const p of cola)
    for (const v of p.lados) {
      if (!v) return false;
      if (v.casa() || vistas.has(v)) continue;
      if (!v.vacia() || v.agua() || vistas.size >= PATIO) return false;
      vistas.add(v);
      cola.push(v);
    }
  return true;
}

/** Nobody is beside that wall, and the ground there does not cover it. */
export const alAire = (yo: Pieza, k: number): boolean =>
  !yo.lados[k]?.volumen() && (yo.lados[k]?.suela() ?? 0) <= yo.suela();
/** Without a path in sight, the widest wall. In a long house only some pieces have a door: one always does. */
export function otraPuerta(yo: Pieza, libres: readonly number[]): number {
  const conPuerta = !yo.techo().includes(1) || yo.chimenea() || azar(yo.id * 3.1) < 0.4;
  return conPuerta ? (libres[0] ?? -1) : -1;
}

/** A path goes on in another path, in the floor of a building, or in the house whose door looks at it. */
export function seUne(yo: Pieza, k: number): boolean {
  const v = yo.lados[k];
  if (!v) return false;
  if (v.casa()) return v.puerta() === contraria(yo.c, k);
  // Steps are always on the lower side, and the floor of a building has none.
  return v.camino() || (v.obra() && v.suela() >= yo.suela());
}
/** Corners that share a piece are of the same square. The one with the lowest number has the fountain. */
export function tieneFuente(yo: Pieza, k: number): boolean {
  const v = yo.c.v[k],
    cerca = yo.esquinas[k];
  // Only one of the pieces around draws it: the one that is in front.
  if (cerca.some((p) => p.c.turno > yo.c.turno)) return false;
  return cerca.every((p) => p.plaza().every((z) => p.c.v[z] >= v));
}

/** A courtyard has its garden, sown or not. Anywhere else the hand sows, and the place decides. */
export const loQueBrota = (yo: Pieza): Brote =>
  yo.patio() ? 'jardin' : yo.semilla() ? queCrece(yo) : '';
function queCrece(yo: Pieza): Brote {
  const { vecinas } = yo;
  if (yo.casa()) return 'enredadera';
  if (yo.agua())
    return yo.camino() || vecinas.filter((v) => !v.agua()).length > 1 ? 'juncos' : 'nenufares';
  if (yo.camino()) return 'macetas';
  if (yo.nivel() >= MONTANA) return 'pinos';
  if (vecinas.some((v) => v.agua())) return 'sauce';
  if (vecinas.some((v) => v.casa())) return 'huerto';
  if (vecinas.filter((v) => v.semilla() && v.vacia()).length >= 2) return 'bosque';
  return azar(yo.id * 7.3) < 0.45 ? 'cerezo' : 'manzano';
}

/** Towers that are near each other, two by two, the nearest first. */
export function parejas(torres: readonly Pieza[]): readonly (readonly [a: number, b: number])[] {
  const cuerdas = new Map<Pieza, number>(),
    libre = (p: Pieza) => (cuerdas.get(p) ?? 0) < CUERDAS;
  return torres
    .flatMap((a, i) =>
      torres.slice(i + 1).map((b) => ({ a, b, d: Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y) })),
    )
    .filter(({ d }) => d < ALCANCE)
    .sort((p, q) => p.d - q.d)
    .filter(({ a, b }) => {
      if (!libre(a) || !libre(b)) return false;
      for (const p of [a, b]) cuerdas.set(p, (cuerdas.get(p) ?? 0) + 1);
      return true;
    })
    .map(({ a, b }) => [a.id, b.id]);
}

/** The pieces around each corner, as pieces. */
export const enLasEsquinas = (yo: Pieza, piezas: readonly Pieza[]): Pieza[][] =>
  LADOS.map((k) => alrededor[yo.c.v[k]].map((j) => piezas[j]));
