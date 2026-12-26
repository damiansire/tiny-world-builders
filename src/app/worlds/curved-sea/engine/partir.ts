/* What a path turns into: bands on the ground, stairs where it goes up, and what crosses the water. */
import { escalon } from '../../../drawings/pincel';
import { alRas, cruz, hacia, ir, lejos, mas, medio, mezcla, por, type V3 } from './esfera';
import { crearNombres } from './nombres';
import { ALTURA, nivelEn } from './suelo';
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
/** Which places of a path are together. */
function enTiras(pts: readonly V3[], islas: readonly Isla[]): Omit<Tira, 'nombre'>[] {
  const lv = pts.map((p) => nivelEn(p, islas)),
    tiras: Omit<Tira, 'nombre'>[] = [];
  // One step in a puddle is not a bridge.
  for (let i = 1; i < lv.length - 1; i++) if (!lv[i] && lv[i - 1] && lv[i + 1]) lv[i] = lv[i - 1];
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

/** Only the paths that are new are cut again, while the ground is the same. */
export function crearPartir(): (camino: readonly Trazo[], islas: readonly Isla[]) => Tramos {
  const nombrar = crearNombres('t');
  let suelo: readonly Isla[] | null = null,
    hechos = new Map<Trazo, Parte>();
  return (camino, islas) => {
    const antes = suelo === islas ? hechos : new Map<Trazo, Parte>(),
      eran = new Map([...hechos].map(([t, { tiras }]) => [t.id, tiras])),
      usados = new Set(
        camino.flatMap((t) => antes.get(t)?.tiras.map(({ nombre }) => nombre) ?? []),
      );
    function partir({ id, pts }: Trazo): Parte {
      // A path that was made smooth has other places, and it is the same one.
      const tiras = enTiras(pts, islas).map((t, k) => ({
        ...t,
        nombre: nombrar(pts.slice(t.i, t.j + 1), usados, eran.get(id)?.[k]?.nombre),
      }));
      return partirUno(pts, tiras, islas);
    }
    suelo = islas;
    hechos = new Map(camino.map((t) => [t, antes.get(t) ?? partir(t)]));
    const partes = [...hechos.values()];
    return {
      suelo: partes.flatMap((p) => p.suelo),
      escaleras: partes.flatMap((p) => p.escaleras),
      sobreAgua: partes.flatMap((p) => p.sobreAgua),
      alturas: new Map([...hechos].map(([t, p]) => [t.id, p.h])),
    };
  };
}
