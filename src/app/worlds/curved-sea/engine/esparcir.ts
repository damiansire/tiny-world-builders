/* Grass, flowers, stones and shells: they cover the ground wherever there is nothing else. */
import { azar } from '../../../drawings/azar';
import { crearIndice, type Indice } from './indice';
import { alcance, lejos, punto, rebanada, ruido, type V3 } from './esfera';
import type { Casas, Pisadas } from './derivar';
import { OBRAS } from './inicio';
import { ANCHO } from './partir';
import { CUANTOS, deLaRed } from './red';
import { ALTURA, ES_BAJO, ES_LOMA, altoEnIsla, estaEn, nivelDe, type Nivel } from './suelo';
import type { Casa, Detalle, Isla, Mojon, NombreDeDetalle, Planta, Plaza, Trazo } from './tipos';

/** What is on the ground: around it nothing else grows. */
export interface Ocupado {
  readonly mojones: ReadonlyMap<Isla, readonly Mojon[]>;
  readonly camino: readonly Trazo[];
  readonly pisadas: Pisadas;
  readonly casas: readonly Casa[];
  readonly barrio: Casas;
  readonly plantas: readonly Planta[];
  readonly plazas: readonly Plaza[];
}

/** The points of the net that are on land. The ones of an island that did not change are kept. */
export function crearMojones(): (islas: readonly Isla[]) => ReadonlyMap<Isla, readonly Mojon[]> {
  let hechos = new Map<Isla, Mojon[]>();
  return (islas) => (hechos = new Map(islas.map((i) => [i, hechos.get(i) ?? mojonesDe(i)])));
}
function mojonesDe(i: Isla): Mojon[] {
  const [desde, hasta] = rebanada(i.c, i.rad, CUANTOS),
    cos = alcance(i.rad),
    q: Mojon[] = [];
  for (let k = desde; k < hasta; k++) {
    const p = deLaRed(k);
    if (punto(p, i.c) < cos) continue;
    const f = altoEnIsla(i, p);
    if (f > ES_BAJO) q.push({ k, p, f });
  }
  return q;
}
/** What there is at a place, from the height, how near a path or a door is, and a number of its own. */
function queHay(n: Nivel, f: number, p: V3, s: number, cerca: () => boolean) {
  const elige = (...de: readonly (readonly [hasta: number, que: NombreDeDetalle])[]) =>
    de.find(([hasta]) => s < hasta)?.[1];
  if (n === 1) return elige([0.1, 'concha'], [0.16, 'piedra'], [0.24, 'mata']);
  if (n === 5) return elige([0.2, 'monton'], [0.26, 'piedra']);
  // The edge of a terrace hides what is behind it.
  if (ES_LOMA.some((l) => Math.abs(f - l) < 0.16)) return elige([0.5, 'mata']);
  if ((s < 0.42 && cerca()) || (s < 0.62 && ruido(p, 80) > 0.28)) return 'flor';
  return elige([0.72, 'mata'], [0.77, 'piedra']);
}

function enLaIsla(
  mojones: readonly Mojon[],
  { pisadas, barrio, plazas }: Ocupado,
  plantas: Indice<Planta>,
): Detalle[] {
  const q: Detalle[] = [],
    conCasa = (p: V3, cuanto: number) =>
      !!barrio.hay(p, 120, (c) => lejos(c.p, p) < c.ancho * cuanto);
  for (const { k, p, f } of mojones) {
    if (f < 0.16) continue;
    const n = nivelDe(f),
      s = azar(k * 1.7);
    if (!n) {
      if (s < 0.05 && f > 0.2) q.push({ p, que: 'roca', alto: 0, k, e: 0.7 + azar(k) * 0.7 });
      continue;
    }
    if (
      pisadas.hay(p, ANCHO + 7) ||
      plantas.hay(p, 13) ||
      conCasa(p, 0.52) ||
      plazas.some((z) => lejos(z.p, p) < z.radio + 8) ||
      OBRAS.some((o) => lejos(o.p, p) < o.radio * 0.62)
    )
      continue;
    const que = queHay(n, f, p, s, () => !!pisadas.hay(p, 62) || conCasa(p, 0.8));
    if (que) q.push({ p, que, alto: ALTURA[n], k, e: 0.75 + azar(k * 2.3) * 0.5 });
  }
  return q;
}

/** An island is only covered again when something on it changed. */
export function crearEsparcir(): (islas: readonly Isla[], hay: Ocupado) => readonly Detalle[] {
  const hechas = new WeakMap<Isla, { readonly firma: string; readonly lista: Detalle[] }>();
  let antes: Ocupado | null = null;
  return (islas, hay) => {
    const plantas = crearIndice(hay.plantas, (s) => s.p),
      // Nothing was put anywhere: only the island that is another one has to be looked at.
      igual =
        antes?.camino === hay.camino &&
        antes.casas === hay.casas &&
        antes.plantas === hay.plantas &&
        antes.plazas === hay.plazas;
    antes = hay;
    return islas.flatMap((i) => {
      const vieja = hechas.get(i);
      if (igual && vieja) return vieja.lista;
      const suyos = <T>(de: readonly T[], p: (t: T) => V3, id: (t: T) => string | number) =>
        de.filter((t) => estaEn(p(t), i)).map(id);
      const firma = [
        ...hay.camino
          .filter((t) => t.pts.some((p) => estaEn(p, i)))
          .map((t) => `${t.id}:${t.pts.length}`),
        ...suyos(hay.casas, (c) => c.p, (c) => c.id),
        ...suyos(hay.plantas, (s) => s.p, (s) => s.id),
        ...suyos(hay.plazas, (z) => z.p, (z) => z.id + z.brazos),
      ].join(); // prettier-ignore
      if (vieja?.firma === firma) return vieja.lista;
      const lista = enLaIsla(hay.mojones.get(i) ?? [], hay, plantas);
      hechas.set(i, { firma, lista });
      return lista;
    });
  };
}
