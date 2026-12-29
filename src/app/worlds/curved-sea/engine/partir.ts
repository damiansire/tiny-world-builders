/* What a path turns into: bands on the ground, stairs where it goes up, and what crosses the water. */
import { escalon } from '../../../drawings/pincel';
import { alRas, cruz, hacia, ir, lejos, mas, medio, mezcla, por, type V3 } from './esfera';
import { crearNombres } from './nombres';
import { ALTURA, iguales, nivelEn, ruedoDe, vecinas, type Ruedo } from './suelo';
import type { Banda, Escalera, Isla, Paso, SobreAgua, Tramos, Trazo } from './tipos';

/** Half of a path, in units. */
export const ANCHO = 23;
/** Water that is narrower than this is crossed on stones. */
const ANGOSTA = 72;
/** How high the boards of a pier and the stones are. */
const MUELLE = 16,
  PIEDRAS = 7;

/** Each place of a line with where it goes and its right side. */
export function pasosDe(pts: readonly V3[]): Paso[] {
  return pts.map((p, i) => {
    const d = alRas(mas(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)], -1), p);
    return { p, d, l: cruz(d, p) };
  });
}
export function largoDe(pts: readonly V3[]): number {
  let q = 0;
  for (let i = 1; i < pts.length; i++) q += lejos(pts[i - 1], pts[i]);
  return q;
}
/** The exact place between two steps where the ground changes level. */
function borde(a: V3, b: V3, islas: readonly Isla[]): V3 {
  const nivel = nivelEn(a, islas);
  for (let k = 0; k < 7; k++) {
    const m = medio(a, b, 0.5);
    if (nivelEn(m, islas) === nivel) a = m;
    else b = m;
  }
  return b;
}

/** Some places in a row, from `i` to `j`, that are on the same level. */
interface Tira {
  readonly nombre: string;
  readonly nivel: number;
  readonly i: number;
  readonly j: number;
}
interface Parte {
  readonly tiras: readonly Tira[];
  readonly suelo: Banda[];
  readonly escaleras: Escalera[];
  readonly sobreAgua: SobreAgua[];
  readonly h: number[];
}
/** `a` and `b` are the heights at both sides; 0 where there is no other side. */
function cruzar(id: string, tramo: readonly V3[], a: number, b: number): SobreAgua {
  const largo = largoDe(tramo),
    n = tramo.length - 1;
  if (!a || !b) {
    // A pier begins at the shore.
    const pts = !a && b ? tramo.toReversed() : tramo;
    return { id, tipo: 'muelle', largo, pasos: pasosDe(pts), h: pts.map(() => MUELLE) };
  }
  const pasos = pasosDe(tramo);
  if (largo < ANGOSTA) return { id, tipo: 'piedras', largo, pasos, h: tramo.map(() => PIEDRAS) };
  const sobe = Math.min(44, 16 + largo * 0.12),
    h = tramo.map((_, k) => {
      const s = k / n,
        // A long bridge is flat in the middle.
        arco = largo < 330 ? 4 * s * (1 - s) : escalon(0, 110, Math.min(s, 1 - s) * largo);
      return mezcla(a, b, s) + 3 + sobe * arco;
    });
  return { id, tipo: 'puente', largo, pasos, h };
}
/** Where a path is looked at from one edge to the other, and how many steps before and after some water. */
const A_LO_ANCHO = [-1, -0.5, 0, 0.5, 1],
  ALREDEDOR = 4;
/**
 * Whether the water between the places `i` and `j` of a path goes under it from one edge to the other, also at an
 * angle. The tip of a pond only gets to one: the path hides the rest of it.
 */
function atraviesa(pts: readonly V3[], i: number, j: number, islas: readonly Isla[]): boolean {
  let desde = i,
    hasta = j;
  // Only up to the next water of the path, that is another crossing.
  while (desde > 0 && i - desde < ALREDEDOR && nivelEn(pts[desde - 1], islas)) desde--;
  while (hasta < pts.length && hasta - j < ALREDEDOR && nivelEn(pts[hasta], islas)) hasta++;
  const seco = pasosDe(pts.slice(desde, hasta)).map(({ p, l }) =>
      A_LO_ANCHO.map((s) => nivelEn(ir(p, l, s * ANCHO), islas) > 0),
    ),
    orillas = new Set<number>(),
    // The water that touches the middle of the path there. What was looked at is as good as dry.
    agua = pts.slice(i, j).map((_, k) => [i - desde + k, 2]);
  for (const [k, s] of agua) {
    if (s === 0 || s === A_LO_ANCHO.length - 1) orillas.add(s);
    for (const dk of [-1, 0, 1])
      for (const ds of [-1, 0, 1]) {
        if (seco[k + dk]?.[s + ds] !== false) continue;
        seco[k + dk][s + ds] = true;
        agua.push([k + dk, s + ds]);
      }
  }
  return orillas.size === 2;
}
/** Which places of a path are together. */
function enTiras(pts: readonly V3[], islas: readonly Isla[]): Omit<Tira, 'nombre'>[] {
  const lv = pts.map((p) => nivelEn(p, islas)),
    tiras: Omit<Tira, 'nombre'>[] = [];
  for (let i = 1; i < lv.length; i++) {
    if (lv[i] || !lv[i - 1]) continue;
    const j = lv.findIndex((n, k) => k > i && n > 0);
    if (j < 0) break;
    // One step in a puddle is not a bridge, and stones on the tip of a pond would be on a dry path.
    // The shores are somewhere between a step and the next one: half and half, it is the same in both directions.
    const largo = (largoDe(pts.slice(i - 1, j + 1)) + largoDe(pts.slice(i, j))) / 2;
    if (j === i + 1 || (largo < 2 * ANCHO && !atraviesa(pts, i, j, islas)))
      lv.fill(lv[i - 1], i, j);
    i = j - 1;
  }
  for (let i = 0; i < pts.length;) {
    let j = i;
    while (j + 1 < pts.length && lv[j + 1] === lv[i]) j++;
    tiras.push({ nivel: lv[i], i, j });
    i = j + 1;
  }
  return tiras;
}
/** Everything has the name of the places that it is made of, and stairs, the one of what is over them. */
function partirUno(pts: readonly V3[], tiras: readonly Tira[], islas: readonly Isla[]): Parte {
  const parte: Parte = { tiras, suelo: [], escaleras: [], sobreAgua: [], h: [] };
  let antes: V3 | null = null;
  tiras.forEach(({ nombre, nivel, i, j }, cual) => {
    const otra = tiras.at(cual + 1),
      fin: V3 | null = otra ? borde(pts[j], pts[otra.i], islas) : null,
      tramo = [...(antes ? [antes] : []), ...pts.slice(i, j + 1), ...(fin ? [fin] : [])];
    if (tramo.length === 1) tramo.push(ir(tramo[0], alRas([0.3, 1, 0.2], tramo[0]), 6));
    if (!nivel) {
      const o = cruzar(
        nombre,
        tramo,
        cual ? ALTURA[tiras[cual - 1].nivel] : 0,
        otra ? ALTURA[otra.nivel] : 0,
      );
      parte.sobreAgua.push(o);
      const desde = antes ? 1 : 0;
      for (let k = i; k <= j; k++) parte.h.push(o.h[k - i + desde]);
    } else {
      parte.suelo.push({ id: nombre, nivel, w: ANCHO, pasos: pasosDe(tramo) });
      for (let k = i; k <= j; k++) parte.h.push(ALTURA[nivel]);
      if (fin && otra?.nivel && Math.max(nivel, otra.nivel) > 2) {
        const sube = otra.nivel > nivel,
          d = alRas(hacia(pts[Math.max(0, j - 1)], pts[Math.min(pts.length - 1, j + 2)]), fin);
        parte.escaleras.push({
          id: sube ? `${otra.nombre}a` : `${nombre}b`,
          p: fin,
          d: sube ? d : por(d, -1),
          h0: ALTURA[Math.min(nivel, otra.nivel)],
          h1: ALTURA[Math.max(nivel, otra.nivel)],
        });
      }
    }
    antes = fin;
  });
  return parte;
}

/** A path looks at the ground as far as its own edge, and between two of its places. This is well over both. */
const MIRA = 90;
/** Only the paths that are new are cut again, and the ones on a ground that changed. */
export function crearPartir(): (camino: readonly Trazo[], islas: readonly Isla[]) => Tramos {
  const nombrar = crearNombres();
  let hechos = new Map<Trazo, Parte>(),
    suelos = new Map<Trazo, readonly Isla[]>();
  const ruedos = new WeakMap<Trazo, Ruedo>();
  function ruedo(t: Trazo): Ruedo {
    let q = ruedos.get(t);
    if (!q) ruedos.set(t, (q = ruedoDe(t.pts)));
    return q;
  }
  return (camino, islas) => {
    const cerca = vecinas(islas, MIRA),
      pisan = new Map(camino.map((t) => [t, cerca(ruedo(t))])),
      antes = new Map([...hechos].filter(([t]) => iguales(suelos.get(t)!, pisan.get(t) ?? []))),
      eran = new Map([...hechos].map(([t, { tiras }]) => [t.id, tiras.map((q) => q.nombre)])),
      usados = new Set(
        camino.flatMap((t) => antes.get(t)?.tiras.map(({ nombre }) => nombre) ?? []),
      ),
      nuevos = camino
        .filter((t) => !antes.has(t))
        .map((t) => ({ t, tiras: enTiras(t.pts, islas) })),
      // All of them together: the eraser makes two paths of one, and the longest is the one that was there.
      nombres = nombrar(
        nuevos.flatMap(({ t: { id, pts }, tiras }) =>
          tiras.map(({ nivel, i, j }, k) => {
            const letra = nivel ? 't' : 'a',
              cual = tiras.slice(0, k).filter((q) => !q.nivel === !nivel).length;
            return {
              letra,
              lugares: pts.slice(i, j + 1),
              // A path that was made smooth has other places, and its second bridge is still the second one.
              antes: eran.get(id)?.filter((nombre) => nombre.startsWith(letra))[cual],
            };
          }),
        ),
        usados,
      );
    let n = 0;
    const partidos = new Map(
      nuevos.map(({ t, tiras }) => [
        t,
        partirUno(
          t.pts,
          tiras.map((tira) => ({ ...tira, nombre: nombres[n++] })),
          islas,
        ),
      ]),
    );
    suelos = pisan;
    hechos = new Map(camino.map((t) => [t, antes.get(t) ?? partidos.get(t)!]));
    const partes = [...hechos.values()];
    return {
      suelo: partes.flatMap((p) => p.suelo),
      escaleras: partes.flatMap((p) => p.escaleras),
      sobreAgua: partes.flatMap((p) => p.sobreAgua),
      alturas: new Map([...hechos].map(([t, p]) => [t.id, p.h])),
    };
  };
}
