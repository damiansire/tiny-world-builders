/* What comes out of what the hand wrote. Nothing here keeps or changes anything. */
import { azar } from '../../../drawings/azar';
import { R, lejos, mapa, medio, mas, unidad, ir, por, ronda, type V3 } from './esfera';
import { crearIndice, type Indice } from './indice';
import { OBRAS } from './inicio';
import { lugarDe, salidaDe } from './contornos';
import { ANCHO, pasosDe } from './partir';
import { ALTURA, ES_ARENA, ES_BAJO, altoEn, altoEnIsla, estaEn, nivelDe, nivelEn } from './suelo';
import type {
  Banda,
  Casa,
  CasaEnPie,
  Isla,
  Luz,
  NombreDePlanta,
  Planta,
  Plaza,
  Semilla,
  Tramos,
  Trazo,
  Vecino,
} from './tipos';

/** A place of a path, and which path it is. */
export interface Pisada {
  readonly p: V3;
  readonly id: number;
}
export type Pisadas = Indice<Pisada>;
export type Casas = Indice<Casa>;
export const huellas = (camino: readonly Trazo[]): Pisadas =>
  crearIndice(
    camino.flatMap((t) => t.pts.map((p) => ({ p, id: t.id }))),
    (q) => q.p,
  );
export const vecindario = (casas: readonly Casa[]): Casas => crearIndice(casas, (c) => c.p);

/** The nearest of some places. */
export function masCerca<T extends { readonly p: V3 }>(p: V3, de: readonly T[]): T | null {
  let mejor: T | null = null,
    d = Infinity;
  for (const q of de) {
    const e = lejos(q.p, p);
    if (e < d) {
      d = e;
      mejor = q;
    }
  }
  return mejor;
}

// --- Squares ----------------------------------------------------------------------------------------
/** How far a crossing looks for paths, and where it counts how many arms leave. */
const CRUCE = 92,
  VUELTA = 62,
  MIRADAS = 30;
/** How many paths leave `p`, going around it. */
function brazosEn(p: V3, cerca: readonly Pisada[]): number {
  const hay = ronda(p, VUELTA, MIRADAS).map((q) => cerca.some((x) => lejos(x.p, q) < 15));
  return hay.filter((si, k) => si && !hay.at(k - 1)).length;
}
/** Three paths or more that leave the same place make a square. With four it has a fountain. */
export function encuentros(
  camino: readonly Trazo[],
  pisadas: Pisadas,
  islas: readonly Isla[],
): Plaza[] {
  const hechas: Plaza[] = [];
  for (const { id, pts, fin = id, mordido = [] } of camino)
    for (const [punta, p, cortada] of [
      [`${id}a`, pts[0], mordido[0]],
      [`${fin}b`, pts[pts.length - 1], mordido[1]],
    ] as const) {
      // The eraser does not open squares.
      if (cortada) continue;
      const nivel = nivelEn(p, islas);
      if (nivel < 2 || hechas.some((h) => lejos(h.p, p) < 120)) continue;
      const cerca = pisadas.todos(p, CRUCE);
      if (!cerca.some((q) => q.id !== id)) continue;
      const brazos = brazosEn(p, cerca);
      if (brazos > 2)
        hechas.push({ id: `z${punta}`, p, brazos, radio: brazos > 3 ? 84 : 46, nivel });
    }
  return hechas;
}
export const conFuente = (z: Plaza): boolean => z.brazos > 3;

// --- Houses -----------------------------------------------------------------------------------------
/** Over the water, a house stands this high on its stilts. */
export const SOBRE_PILOTES = 24;
export function apoyar(c: Casa, islas: readonly Isla[]): CasaEnPie {
  const nivel = nivelEn(c.p, islas);
  return { ...c, nivel, alto: nivel ? ALTURA[nivel] : SOBRE_PILOTES, pilotes: !nivel };
}
/** From each door to the nearest path, if it is close by and on the same ground. */
export function aLaPuerta(
  casas: readonly Casa[],
  pisadas: Pisadas,
  islas: readonly Isla[],
): Banda[] {
  return casas.flatMap((c) => {
    const nivel = nivelEn(c.p, islas),
      cerca = nivel ? masCerca(c.p, pisadas.todos(c.p, 150)) : null;
    if (!cerca || lejos(cerca.p, c.p) < ANCHO + 6) return [];
    const pts = [0, 0.25, 0.5, 0.75, 1].map((s) => medio(c.p, cerca.p, s));
    if (pts.some((q) => nivelEn(q, islas) !== nivel)) return [];
    return [{ id: `p${c.id}`, nivel, w: 11, pasos: pasosDe(pts) }];
  });
}
/** Somebody lives in each house. */
export const quienVive = (casa: Casa): Vecino => ({ id: casa.id, casa });

// --- Plants -----------------------------------------------------------------------------------------
/** What grows from a seed is up to the place where it fell. Its number only says which one of them. */
export function brotar(s: Semilla, islas: readonly Isla[], plazas: readonly Plaza[]): Planta {
  const f = altoEn(s.p, islas),
    nivel = nivelDe(f),
    z = azar(s.id * 3.3);
  const enLaOrilla = () => ronda(s.p, 52, 6).some((q) => altoEn(q, islas) < ES_ARENA),
    junto = () => plazas.some((p) => lejos(p.p, s.p) < p.radio + 90);
  function que(): NombreDePlanta {
    if (nivel === 0) return f < ES_BAJO ? 'coral' : f < 0.2 ? 'nenufar' : 'junco';
    if (nivel === 1) return 'palmera';
    if (nivel === 5) return 'pino';
    if (nivel > 2) return z < 0.8 ? 'pino' : 'arbusto';
    if (enLaOrilla()) return z < 0.42 ? 'sauce' : z < 0.75 ? 'palmera' : 'arbusto';
    if (junto()) return 'cerezo';
    return z < 0.5 ? 'manzano' : z < 0.72 ? 'arbusto' : z < 0.86 ? 'cerezo' : 'pino';
  }
  return { ...s, que: que(), nivel, e: 0.86 + azar(s.id * 7.1) * 0.34 };
}
export const brotes = (
  semillas: readonly Semilla[],
  islas: readonly Isla[],
  plazas: readonly Plaza[],
): Planta[] => semillas.map((s) => brotar(s, islas, plazas));

// --- Lights -----------------------------------------------------------------------------------------
/** From one lamp to the next. */
const ENTRE_FAROLES = 120;
/** A lamp at the end of each pier, around the squares and along the paths. */
export function luces(
  { suelo, sobreAgua }: Tramos,
  plazas: readonly Plaza[],
  casas: Casas,
  islas: readonly Isla[],
): Luz[] {
  const q: Luz[] = [],
    puestos = crearIndice<Luz>([], (l) => l.p),
    pon = (l: Luz) => {
      q.push(l);
      puestos.sumar(l);
    };
  for (const m of sobreAgua)
    if (m.tipo === 'muelle') pon({ id: `f${m.id}`, p: m.pasos[m.pasos.length - 1].p, alto: 16 });
  for (const z of plazas.filter(conFuente))
    for (const a of [0.62, 2.35]) {
      const r = z.radio + 6,
        p = mapa(z.p, [0, 1, 0]).p(Math.cos(a) * r, Math.sin(a) * r);
      if (nivelEn(p, islas) === z.nivel) pon({ id: `f${z.id}${a}`, p, alto: ALTURA[z.nivel] });
    }
  for (const { id, nivel, pasos } of suelo)
    for (let i = 9; i < pasos.length - 3; i += 15) {
      const p = ir(pasos[i].p, por(pasos[i].l, i % 2 ? 1 : -1), ANCHO + 12);
      if (
        !puestos.hay(p, ENTRE_FAROLES) &&
        nivelEn(p, islas) === nivel &&
        !casas.hay(p, 100, (c) => lejos(c.p, p) < c.ancho * 0.7) &&
        OBRAS.every((o) => lejos(o.p, p) > o.radio)
      )
        pon({ id: `f${id}-${i}`, p, alto: ALTURA[nivel] });
    }
  return q;
}
/** An island where somebody lives, and that has no light yet, gets a lighthouse far from the houses. */
export function torres(islas: readonly Isla[], casas: readonly Casa[]): Luz[] {
  return islas.flatMap((i) => {
    const suyas = casas.filter((c) => estaEn(c.p, i) && altoEnIsla(i, c.p) >= ES_BAJO);
    if (!suyas.length || OBRAS.some((o) => estaEn(o.p, i))) return [];
    let mejor: V3 | null = null,
      d = 70;
    for (const l of i.pasto)
      for (let k = 0; k < l.n; k += 3) {
        const p = unidad(mas(lugarDe(l, k), salidaDe(l, k), -26 / R)),
          e = Math.min(...suyas.map((c) => lejos(c.p, p)));
        if (e > d) {
          d = e;
          mejor = p;
        }
      }
    if (!mejor) return [];
    return [{ id: `faro${i.nombre}`, p: mejor, alto: ALTURA[nivelDe(altoEnIsla(i, mejor))] }];
  });
}
