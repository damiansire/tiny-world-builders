/*
 * What comes out of what the hand wrote. Every function here is pure: the same world always gives the same
 * bridges, the same stairs and the same trees. What grows is in `crecer.ts`.
 */
import { ESCALON, NIVEL_DEL_AGUA } from './iso';
import { CELDAS, EN_OBRA, LADOS, alto, bloque, celda, piso, vecinas, xDe, yDe } from './mapa';
import type { Lado } from './dibujo/volumen';
import type { Borde, Casa, Celdas, Escalera, Lugar, Puerta, Terreno, Tramo } from './tipos';

export const lugar = (c: number): Lugar => ({ x: xDe(c), y: yDe(c) });
export const enOrden = (cs: Iterable<number>): number[] => [...cs].sort((a, b) => a - b);

// --- Water ----------------------------------------------------------------------------------------------
export const bajoElNivel = (t: Terreno): Celdas =>
  new Set([...t].filter(([, h]) => h < 0).map(([c]) => c));

/** The water that reaches the edge falls off the planet, the way it was going. */
export function caeAlEspacio(agua: Celdas): readonly Borde[] {
  return [...agua].flatMap((c) => {
    const { x, y } = lugar(c),
      // Only by the two sides that are seen.
      fuera = LADOS.slice(0, 2).filter(([a, b]) => !CELDAS.has(celda(x + a, y + b))),
      va = fuera.find(([a, b]) => agua.has(celda(x - a, y - b))) ?? fuera[0];
    return va ? [{ x, y, a: va[0], b: va[1] }] : [];
  });
}

// --- Houses ---------------------------------------------------------------------------------------------
export type Ocupadas = ReadonlyMap<number, Casa>;
export const bajoCasas = (casas: readonly Casa[]): Ocupadas =>
  new Map(casas.flatMap((h) => bloque(h, 2).map((c) => [c, h] as const)));
/** A house stands on the highest of its squares. */
export const nivelDeCasa = (t: Terreno, casa: Lugar): number =>
  Math.max(...bloque(casa, 2).map((c) => piso(t, c)));
/** Over water or over a drop, how deep its stakes go, in units. */
export function loQueCuelga(casas: readonly Casa[], t: Terreno): ReadonlyMap<number, number> {
  const hondos = new Map<number, number>();
  for (const h of casas) {
    const z = nivelDeCasa(t, h),
      bajo = Math.min(...bloque(h, 2).map((c) => alto(t, c)));
    if (bajo < z) hondos.set(h.id, bajo < 0 ? z * ESCALON - NIVEL_DEL_AGUA : (z - bajo) * ESCALON);
  }
  return hondos;
}

/** How far a door looks for a path. */
const LEJOS = 6;
/** From each door, the shortest way to a path. The door is on the side that is nearer. */
export function buscarCamino(
  casas: readonly Casa[],
  caminos: Celdas,
  ocupadas: Ocupadas,
  t: Terreno,
): ReadonlyMap<number, Puerta> {
  const hechos = new Set(caminos),
    puertas = new Map<number, Puerta>(),
    libre = (c: number): boolean =>
      CELDAS.has(c) && alto(t, c) >= 0 && !ocupadas.has(c) && !EN_OBRA.has(c);
  function probar(h: Casa, lado: Lado): readonly number[] | null {
    const ini = lado === 'i' ? celda(h.x, h.y + 2) : celda(h.x + 2, h.y);
    if (!libre(ini) || Math.abs(piso(t, ini) - nivelDeCasa(t, h)) > 1) return null;
    const vengo: Vengo = new Map([[ini, null]]),
      lejos = new Map([[ini, 0]]);
    // It goes on with what is added to the map while it is walked, so the nearest ones come first.
    for (const [c, d] of lejos) {
      if (hechos.has(c)) return desandar(vengo, c);
      if (d > LEJOS) continue;
      for (const q of vecinas(c))
        if (!vengo.has(q) && libre(q) && Math.abs(piso(t, q) - piso(t, c)) <= 1) {
          vengo.set(q, c);
          lejos.set(q, d + 1);
        }
    }
    return null;
  }
  for (const h of casas) {
    const i = probar(h, 'i'),
      d = probar(h, 'd'),
      derecha = d && (!i || d.length < i.length),
      tramo = (derecha ? d : i) ?? [];
    puertas.set(h.id, { lado: derecha ? 'd' : 'i', tramo: new Set(tramo) });
    for (const c of tramo) hechos.add(c);
  }
  return puertas;
}
/** From which square a search arrived to each one. */
export type Vengo = Map<number, number | null>;
/** The way back to where the search began, without the square where it ended. */
export function desandar(vengo: Vengo, fin: number): number[] {
  const pasos: number[] = [];
  for (let c = vengo.get(fin) ?? null; c !== null; c = vengo.get(c) ?? null) pasos.push(c);
  return pasos;
}

/** In each house somebody lives, and their ship waits beside the door. In squares. */
export const unoPorCasa = (
  casas: readonly Casa[],
  puertas: ReadonlyMap<number, Puerta>,
): readonly (Lugar & { readonly casa: Casa })[] =>
  casas.map((casa) =>
    puertas.get(casa.id)?.lado === 'd'
      ? { casa, x: casa.x + 2.6, y: casa.y + 0.7 }
      : { casa, x: casa.x + 0.7, y: casa.y + 2.6 },
  );

// --- Paths ----------------------------------------------------------------------------------------------
/** What was drawn, and what the doors added. */
export const loQueSePisa = (caminos: Celdas, puertas: ReadonlyMap<number, Puerta>): Celdas =>
  new Set([...caminos, ...[...puertas.values()].flatMap((p) => [...p.tramo])]);

/** Where a path is wet there is a bridge. Each stretch in a row is one, and it is one square wide. */
export function cruces(calles: Celdas, agua: Celdas): ReadonlyMap<number, Tramo> {
  const puentes = new Map<number, Tramo>(),
    hay = (c: number): number => (calles.has(c) ? 1 : 0);
  const aLoLargoDeX = (c: number): boolean => {
    const [abajo, izquierda, arriba, derecha] = vecinas(c);
    return hay(abajo) + hay(arriba) >= hay(izquierda) + hay(derecha);
  };
  for (const c of calles) {
    if (!agua.has(c) || puentes.has(c)) continue;
    const x = aLoLargoDeX(c),
      paso = vecinas(c)[x ? 0 : 1] - c,
      sigue = (q: number): boolean => agua.has(q) && calles.has(q) && aLoLargoDeX(q) === x;
    let ini = c;
    while (sigue(ini - paso)) ini -= paso;
    const tramo: number[] = [];
    for (let q = ini; sigue(q); q += paso) tramo.push(q);
    tramo.forEach((q, j) => puentes.set(q, { eje: x ? 'x' : 'y', n: tramo.length, j }));
  }
  return puentes;
}

/** Who walks can go from a square to the next one: on the level, or by a stair, that needs dry ground. */
export function sePasa(t: Terreno, de: number, a: number): boolean {
  const d = Math.abs(piso(t, a) - piso(t, de));
  return !d || (d <= 2 && alto(t, de) >= 0 && alto(t, a) >= 0);
}
export function dondeSube(calles: Celdas, t: Terreno): readonly Escalera[] {
  return [...calles].flatMap((c) => {
    const { x, y } = lugar(c);
    return LADOS.flatMap(([a, b]) => {
      const q = celda(x + a, y + b),
        sube = piso(t, q) - piso(t, c);
      return sube > 0 && calles.has(q) && sePasa(t, c, q) ? [{ x, y, a, b, sube }] : [];
    });
  });
}

export const dePlaza = ({ x, y }: Lugar): readonly number[] => bloque({ x: x - 1, y: y - 1 }, 3);
/** Three by three squares of path on the level: they open, with a fountain in the middle. */
export function tresPorTres(caminos: Celdas, t: Terreno): readonly Lugar[] {
  const usadas = new Set<number>(),
    plazas: Lugar[] = [];
  for (const c of enOrden(caminos)) {
    const medio = lugar(c),
      suyas = dePlaza(medio),
      nivel = alto(t, c);
    if (nivel < 0) continue;
    if (!suyas.every((q) => caminos.has(q) && !usadas.has(q) && alto(t, q) === nivel)) continue;
    for (const q of suyas) usadas.add(q);
    plazas.push(medio);
  }
  return plazas;
}

/** A lamp every few squares of path, on a side where nothing stands. */
export function cadaCinco(
  calles: Celdas,
  plazas: readonly Lugar[],
  ocupadas: Ocupadas,
  brotes: Celdas,
  t: Terreno,
): readonly Borde[] {
  const enPlaza = new Set(plazas.flatMap(dePlaza));
  return [...calles].flatMap((c) => {
    const { x, y } = lugar(c);
    if (alto(t, c) < 0 || enPlaza.has(c) || (((x * 3 + y * 4) % 5) + 5) % 5 !== 1) return [];
    // The far sides first: there it does not hide who walks by.
    const lado = [LADOS[3], LADOS[2], LADOS[1], LADOS[0]].find(([a, b]) => {
      const q = celda(x + a, y + b);
      return (
        CELDAS.has(q) &&
        !calles.has(q) &&
        !ocupadas.has(q) &&
        !brotes.has(q) &&
        alto(t, q) === alto(t, c) &&
        !vecinas(q).some((n) => EN_OBRA.has(n))
      );
    });
    return lado ? [{ x, y, a: lado[0], b: lado[1] }] : [];
  });
}
