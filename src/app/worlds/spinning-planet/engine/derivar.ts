/* What comes out of what the hand wrote. Pure functions: each one is a line of `mundo.ts`. */
import { azar } from '../../../drawings/azar';
import { Cola } from './cola';
import { DE_OBRA, POLAR, ZONA } from './lugares';
import { CELDAS, R, celda, celdaDe, cercaDe, juntos, vecinas } from './malla';
import type {
  Casa,
  Celdas,
  Cruce,
  Farol,
  Pico,
  Planta,
  Puerta,
  Rio,
  Sitio,
  TipoDePlanta,
} from './tipos';
import { cruz, dot, haciaDesde, norma, por, resta, suma, tangente, type V3 } from './vector';

/** The step where the snow begins. */
export const NIEVE = 3;

// --- The ground ---------------------------------------------------------------------------------------
export function cumbres(tierra: Int8Array): Celdas {
  const s = new Set<number>();
  tierra.forEach((n, c) => void (n >= NIEVE && s.add(c)));
  return s;
}
/** Where each house stands, with its yard. */
export const patios = (casas: readonly Casa[]): Celdas =>
  new Set(casas.flatMap((h) => [h.c, ...vecinas[h.c]]));

/** The pieces of a group of cells: each one can be walked without going out of it. */
export function* trozos(de: Celdas): Generator<number[]> {
  const ya = new Set<number>();
  for (const inicio of de) {
    if (ya.has(inicio)) continue;
    const g = [inicio];
    ya.add(inicio);
    for (const x of g)
      for (const v of vecinas[x])
        if (de.has(v) && !ya.has(v)) {
          ya.add(v);
          g.push(v);
        }
    yield g;
  }
}
/** Further than this, the snow has melted into a pond. */
const LEJOS = 34;
/** From each summit, the easiest way down to some water. It never climbs, and it goes around the houses. */
export function deshielo(nieve: Celdas, tierra: Int8Array, solares: Celdas): readonly Rio[] {
  const rios: Rio[] = [];
  for (const cumbre of trozos(nieve)) {
    const costo = new Map(cumbre.map((c) => [c, 0])),
      de = new Map<number, number>(),
      cola = new Cola();
    for (const c of cumbre) cola.poner(0, c);
    let mar = -1,
      llano = -1;
    while (!cola.vacia) {
      const [g, c] = cola.sacar();
      if (g > costo.get(c)!) continue;
      if (tierra[c] < 0) {
        mar = c;
        break;
      }
      if (!tierra[c]) llano = c;
      if (g > LEJOS) break;
      for (const v of vecinas[c]) {
        if (tierra[v] > tierra[c] || DE_OBRA.has(v) || solares.has(v)) continue;
        // On the flat part of a hill it wants to get down, and nowhere does it go straight.
        const n =
          g + 1 + azar(v * 1.7) * 1.6 + (tierra[v] === tierra[c] && tierra[c] > 0 ? 1.4 : 0);
        if (n >= (costo.get(v) ?? Infinity)) continue;
        costo.set(v, n);
        de.set(v, c);
        cola.poner(n, v);
      }
    }
    const fin = mar < 0 ? llano : mar;
    if (fin >= 0) rios.push({ celdas: volver(de, fin).reverse(), laguna: mar < 0 });
  }
  return rios;
}
/** From `c` back to where the search began. */
function volver(de: ReadonlyMap<number, number>, c: number): number[] {
  const r: number[] = [];
  for (let x: number | undefined = c; x !== undefined; x = de.get(x)) r.push(x);
  return r;
}
export function bajoElNivel(tierra: Int8Array, rios: readonly Rio[]): Celdas {
  const s = new Set<number>();
  tierra.forEach((n, c) => void (n < 0 && s.add(c)));
  for (const { celdas } of rios) for (const c of celdas) if (tierra[c] < NIEVE) s.add(c);
  return s;
}

// --- The paths ----------------------------------------------------------------------------------------
/** Each stretch of path over the water, from shore to shore. With only one shore, it is a pier. */
export function cruces(camino: Celdas, agua: Celdas): readonly Cruce[] {
  const mojadas = new Set([...camino].filter((c) => agua.has(c)));
  return [...trozos(mojadas)].flatMap((g) => tender(new Set(g), camino));
}
/** The search from some cells through the water, up to the shores: who came from where, in order. */
function recorrer(desde: readonly number[], agua: Celdas, orillas: Celdas): Map<number, number> {
  const de = new Map<number, number>(),
    primeras = new Set(desde),
    ya = new Set(desde),
    cola = [...desde];
  for (const x of cola) {
    if (!agua.has(x) && !primeras.has(x)) continue;
    for (const v of vecinas[x])
      if (!ya.has(v) && (agua.has(v) || orillas.has(v))) {
        ya.add(v);
        de.set(v, x);
        cola.push(v);
      }
  }
  return de;
}
const ultima = (de: ReadonlyMap<number, number>, si: Celdas): number | undefined =>
  [...de.keys()].filter((c) => si.has(c)).at(-1);

function tender(grupo: Celdas, camino: Celdas): Cruce[] {
  const orillas = new Set(
    [...grupo].flatMap((c) => vecinas[c].filter((v) => camino.has(v) && !grupo.has(v))),
  );
  const tramos: Cruce[] = [];
  if (!orillas.size) {
    // It floats alone: from one end to the other.
    const [algo] = grupo,
      punta = ultima(recorrer([algo], grupo, orillas), grupo) ?? algo,
      de = recorrer([punta], grupo, orillas);
    tramos.push({ celdas: volver(de, ultima(de, grupo) ?? punta).reverse(), muelle: true });
  } else {
    const [a, ...resto] = orillas,
      de = recorrer([a], grupo, orillas);
    // Shores that touch each other are one: a bridge for each would be a raft.
    const otras = resto
      .filter((o) => !vecinas[a].includes(o))
      .filter((o, i, l) => !l.slice(0, i).some((q) => vecinas[q].includes(o)));
    for (const o of otras) tramos.push({ celdas: volver(de, o), muelle: false });
    if (!otras.length)
      tramos.push({ celdas: volver(de, ultima(de, grupo)!).reverse(), muelle: true });
  }
  // What goes off on its own over the water gets its pier too: nobody walks on what is not there.
  for (;;) {
    const hechas = [...new Set(tramos.flatMap((t) => t.celdas))],
      de = recorrer(hechas, grupo, new Set()),
      punta = ultima(de, grupo),
      r = punta === undefined ? [] : volver(de, punta).reverse();
    if (r.length < 3) return tramos;
    tramos.push({ celdas: r, muelle: true });
  }
}

/** From the low cell to the high one. */
export function subidas(
  camino: Celdas,
  tierra: Int8Array,
  agua: Celdas,
): readonly (readonly [baja: number, alta: number])[] {
  const s: (readonly [number, number])[] = [];
  for (const a of camino) {
    if (tierra[a] < 0 || agua.has(a)) continue;
    for (const b of vecinas[a])
      // Side by side they would be one on top of the other.
      if (camino.has(b) && tierra[b] > tierra[a] && !agua.has(b))
        if (!s.some(([c, d]) => c === a || d === b)) s.push([a, b]);
  }
  return s;
}
/** Cells with path all around them: there is room for a fountain. */
export function dondeSeJuntan(camino: Celdas, agua: Celdas, tierra: Int8Array): readonly number[] {
  const s: number[] = [],
    firme = (c: number, nivel: number) => camino.has(c) && !agua.has(c) && tierra[c] === nivel;
  for (const c of camino)
    if (firme(c, tierra[c]) && vecinas[c].every((v) => firme(v, tierra[c])))
      if (!s.some((q) => juntos(celda[q], celda[c], 150))) s.push(c);
  return s;
}

// --- Who lives there ----------------------------------------------------------------------------------
/** The door looks to the nearest path. With none near, to where it looked when the house was put. */
export function miraAlCamino(casa: Casa, camino: Celdas): Puerta {
  const n = celda[casa.c];
  let mejor = -1,
    d = -1;
  for (const c of cercaDe(casa.c, 175))
    if (camino.has(c) && dot(celda[c], n) > d) {
      d = dot(celda[c], n);
      mejor = c;
    }
  return { casa, camino: mejor, f: mejor < 0 ? casa.giro : haciaDesde(n, celda[mejor]) };
}
export const tieneLugar = (casa: Casa): boolean => casa.pisos > 1 || !casa.vacia;

/** The places for a lamp, that never change: a cell here and there with the ones around it. Outside of them, -1. */
const ESQUINA = new Int16Array(CELDAS).fill(-1);
for (let c = 0, ya: V3[] = []; c < CELDAS; c++)
  if (!ya.some((q) => juntos(q, celda[c], 150))) {
    ya = [...ya, celda[c]];
    for (const x of cercaDe(c, 90)) ESQUINA[x] = c;
  }
/**
 * Lamps on one side of the path, where somebody lives near: in each place, the nearest one to its middle. If they were
 * counted along the path, erasing its first cell would move them all.
 */
export function cadaTanto(
  camino: Celdas,
  casas: readonly Casa[],
  agua: Celdas,
  tierra: Int8Array,
): readonly Farol[] {
  const s = new Map<number, Farol>(),
    solares = patios(casas);
  for (const c of camino) {
    const esquina = ESQUINA[c],
      hay = s.get(esquina);
    if (esquina < 0 || agua.has(c) || DE_OBRA.has(c)) continue;
    if (hay && dot(celda[hay.c], celda[esquina]) >= dot(celda[c], celda[esquina])) continue;
    const lados = vecinas[c].filter((v) => camino.has(v));
    if (lados.length !== 2 || !casas.some((h) => juntos(celda[h.c], celda[c], 210))) continue;
    const [a, b] = lados,
      sigue = tangente(celda[c], resta(celda[a], celda[b]));
    for (const lado of [1, -1]) {
      const n = norma(suma(celda[c], por(cruz(celda[c], sigue), (lado * 27) / R))),
        pie = celdaDe(n, c);
      // On the other side of a step it would hang in the air.
      if (solares.has(pie) || agua.has(pie) || tierra[pie] !== tierra[c]) continue;
      s.set(esquina, { c, n });
      break;
    }
  }
  return [...s.values()];
}

/** Each summit gets its peak: the bigger the top, the higher. Never on a path nor on a house. */
export function puntas(nieve: Celdas, camino: Celdas, solares: Celdas): readonly Pico[] {
  const s: Pico[] = [];
  for (const g of trozos(nieve)) {
    const medio = norma(g.reduce((a, x): V3 => suma(a, celda[x]), [0, 0, 0])),
      libre = (x: number) => ![x, ...vecinas[x]].some((v) => camino.has(v) || solares.has(v)),
      tam = Math.min(2, 0.62 + Math.sqrt(g.length) * 0.24),
      centro = celdaDe(medio, g[0]);
    // The middle of a summit that goes around a valley is not on it.
    if (g.includes(centro) && libre(centro)) s.push({ c: g[0], n: medio, tam });
    else {
      const [otro] = g.filter(libre).sort((a, b) => dot(celda[b], medio) - dot(celda[a], medio));
      if (otro !== undefined) s.push({ c: g[0], n: celda[otro], tam });
    }
  }
  return s;
}

// --- What grows ---------------------------------------------------------------------------------------
export function crecer(semillas: Celdas, sitio: Sitio): readonly Planta[] {
  const s: Planta[] = [];
  for (const c of semillas) {
    const que = loQueCrece(c, sitio);
    if (que) s.push({ c, que });
  }
  return s;
}
/** These trees like to have somebody near, but they grow without it too. */
export const cercaDePlaza = (c: number, { plazas }: Pick<Sitio, 'plazas'>): boolean =>
  plazas.some((q) => juntos(celda[q], celda[c], 125));
export const cercaDeCasa = (c: number, { solares }: Pick<Sitio, 'solares'>): boolean =>
  vecinas[c].some((v) => vecinas[v].some((x) => solares.has(x)));
/** The seeds are all the same: the place decides. */
export function loQueCrece(c: number, sitio: Sitio): TipoDePlanta | null {
  const { tierra, agua, solares, camino } = sitio,
    nivel = tierra[c],
    junto = (s: Celdas) => vecinas[c].some((v) => s.has(v));
  if (solares.has(c) || camino.has(c) || DE_OBRA.has(c)) return null;
  if (nivel < -1 || nivel >= NIEVE) return null;
  if (agua.has(c)) return nivel < 0 ? 'nenufar' : null;
  if (POLAR[c] > 0.86) return azar(c) > 0.2 ? 'pinoNevado' : 'piedra';
  if (nivel === 2) return azar(c * 3) > 0.35 ? 'pino' : 'piedra';
  if (junto(agua)) return azar(c * 5) > 0.5 ? 'sauce' : 'junco';
  if (cercaDePlaza(c, sitio)) return 'cerezo';
  if (junto(camino)) return 'flor';
  if (cercaDeCasa(c, sitio)) return 'manzano';
  if (nivel === 1) return 'pino';
  if (ZONA[c] > 0.16) return 'cerezo';
  if (ZONA[c] < -0.2) return 'florido';
  if (azar(c * 7) > 0.72) return 'arbusto';
  return azar(c * 11) > 0.45 ? 'manzano' : 'pino';
}
/** The grass keeps away from what is trodden, built, wet or white. */
export const sinPasto = (...que: readonly Celdas[]): Celdas =>
  new Set([...que.flatMap((s) => [...s]), ...DE_OBRA.keys()]);
