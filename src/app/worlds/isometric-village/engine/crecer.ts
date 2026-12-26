/* What grows by itself: peaks, gardens with their fence, and what each seed becomes. All pure, too. */
import { azar } from '../../../drawings/azar';
import { enOrden, lugar, type Ocupadas } from './derivar';
import type { NombreDePlanta } from './dibujo/plantas';
import { TOPE } from './iso';
import { EN_OBRA, LADOS, alto, bloque, celda, vecinas, xDe, yDe } from './mapa';
import type { Borde, Celdas, Lugar, Terreno } from './tipos';

/** The highest ground, two by two squares with nothing on them: a peak with snow. */
export function loMasAlto(t: Terreno, calles: Celdas, ocupadas: Ocupadas): readonly Lugar[] {
  const usadas = new Set<number>(),
    picos: Lugar[] = [];
  const libre = (c: number): boolean =>
    alto(t, c) >= TOPE && !usadas.has(c) && !calles.has(c) && !ocupadas.has(c) && !EN_OBRA.has(c);
  for (const c of enOrden(t.keys())) {
    const suyas = bloque(lugar(c), 2);
    if (!suyas.every(libre)) continue;
    for (const q of suyas) usadas.add(q);
    picos.push(lugar(c));
  }
  return picos;
}

/** The seeds that are not under a path, a house or a peak. The others wait. */
export function conLugar(
  semillas: Celdas,
  calles: Celdas,
  ocupadas: Ocupadas,
  picos: readonly Lugar[],
): Celdas {
  const enPico = new Set(picos.flatMap((p) => bloque(p, 2)));
  return new Set([...semillas].filter((c) => !calles.has(c) && !ocupadas.has(c) && !enPico.has(c)));
}

/** Seeds in a block of two by two, or more, on dry and level ground: a kitchen garden. */
export function dosPorDos(brotes: Celdas, t: Terreno): Celdas {
  const huertos = new Set<number>();
  for (const c of brotes) {
    const nivel = alto(t, c),
      suyas = bloque(lugar(c), 2);
    if (nivel >= 0 && suyas.every((q) => brotes.has(q) && alto(t, q) === nivel))
      for (const q of suyas) huertos.add(q);
  }
  return huertos;
}

/** A fence around each garden, with one way in: where it touches a path, or on the side that looks to us. */
export function rodear(huertos: Celdas, t: Terreno, calles: Celdas): readonly Borde[] {
  const cercas: Borde[] = [],
    vistos = new Set<number>();
  for (const ini of huertos) {
    if (vistos.has(ini)) continue;
    const grupo = new Set([ini]),
      bordes: Borde[] = [];
    // It goes on with what is added to the set while it is walked.
    for (const c of grupo) {
      vistos.add(c);
      const { x, y } = lugar(c);
      for (const [a, b] of LADOS) {
        const q = celda(x + a, y + b);
        if (huertos.has(q) && alto(t, q) === alto(t, c)) grupo.add(q);
        else bordes.push({ x, y, a, b });
      }
    }
    const frente = bordes.filter((e) => e.b === 1),
      entrada =
        bordes.find((e) => calles.has(celda(e.x + e.a, e.y + e.b))) ?? frente[frente.length >> 1];
    cercas.push(...bordes.filter((e) => e !== entrada));
  }
  return cercas;
}

/** What can grow in a place, each one up to its part of the luck. */
type Bosque = readonly (readonly [hasta: number, planta: NombreDePlanta])[];
const EN_LO_ALTO: Bosque = [[0.8, 'pino'], [1, 'piedra']]; // prettier-ignore
const EN_LA_ORILLA: Bosque = [[0.36, 'sauce'], [1, 'junco']]; // prettier-ignore
const JUNTO_AL_CAMINO: Bosque = [[0.42, 'flores'], [0.62, 'girasol'], [1, 'arbusto']]; // prettier-ignore
const FLORIDO: Bosque = [[0.72, 'cerezo'], [1, 'lila']]; // prettier-ignore
const OSCURO: Bosque = [[0.7, 'pino'], [1, 'arbol']]; // prettier-ignore
const MEZCLADO: Bosque = [[0.42, 'arbol'], [0.72, 'manzano'], [0.86, 'pino'], [1, 'cerezo']]; // prettier-ignore

/** Woods of one kind, and not one tree of each: which one it is changes slowly along the land. */
function bosqueDe(x: number, y: number): Bosque {
  const zona = Math.sin(x * 0.42 + 1.3) + Math.sin(y * 0.47 - x * 0.12 + 0.4);
  return zona > 0.95 ? FLORIDO : zona < -0.7 ? OSCURO : MEZCLADO;
}
/** What each seed becomes: it depends on how high it fell and on what is beside it. */
export function loQueCrece(
  brotes: Celdas,
  huertos: Celdas,
  t: Terreno,
  calles: Celdas,
): ReadonlyMap<number, NombreDePlanta> {
  function planta(c: number): NombreDePlanta {
    const nivel = alto(t, c),
      x = xDe(c),
      y = yDe(c);
    if (nivel < 0) return 'nenufar';
    if (huertos.has(c)) return 'cultivo';
    if (nivel >= TOPE) return 'cristal';
    const bosque =
      nivel >= 2
        ? EN_LO_ALTO
        : vecinas(c).some((q) => alto(t, q) < 0)
          ? EN_LA_ORILLA
          : vecinas(c).some((q) => calles.has(q))
            ? JUNTO_AL_CAMINO
            : bosqueDe(x, y);
    const suerte = azar(x * 12.7 + y * 5.3);
    return bosque.find(([hasta]) => suerte < hasta)![1];
  }
  return new Map([...brotes].map((c) => [c, planta(c)]));
}
