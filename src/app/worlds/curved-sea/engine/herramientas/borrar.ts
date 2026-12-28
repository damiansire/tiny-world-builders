/* Takes away what is under the hand: a house, some plants, a piece of a path or, at the start, a push of ground. */
import { TEXTS } from '../../texts';
import { lejos, type V3 } from '../esfera';
import { esDeObra } from '../inicio';
import { ALTURA, nivelEn } from '../suelo';
import type { CasaEnPie, Empuje, Planta, Trazo } from '../tipos';
import { marcar, type Herramienta, type Punta, type Taller } from './herramienta';

const T = TEXTS.erase;
/** How much of a path goes with one touch. */
const MUERDE = 27;
/** From one house to the next, the hand has to move this much, in pixels of the page. */
const OTRA_CASA = 40;
/** How far the hand trembles, in pixels of the page, without wanting to go anywhere. */
const TIEMBLA = { raton: 6, dedo: 12 };

/** What would go from there. */
type Blanco =
  | { readonly que: 'casa'; readonly casa: CasaEnPie }
  | { readonly que: 'planta'; readonly plantas: readonly Planta[] }
  | { readonly que: 'camino'; readonly p: V3; readonly alto: number }
  | { readonly que: 'fija' }
  | { readonly que: 'tierra'; readonly b: Empuje; readonly mal: boolean };

/** What is left of a path without the places that are near `p`, in one piece or more. */
export function cortar(t: Trazo, p: V3, numero: () => number): readonly Trazo[] {
  const partes: V3[][] = [[]];
  for (const q of t.pts)
    if (lejos(q, p) >= MUERDE) partes[partes.length - 1].push(q);
    else if (partes[partes.length - 1].length) partes.push([]);
  if (partes[0].length === t.pts.length) return [t];
  const { id, desde } = t.era ?? { id: t.id, desde: 0 };
  // What stood at each end of it is still at the same end, and what is counted along it, at the same place.
  return partes
    .filter((pts) => pts.length > 2)
    .map((pts, k, { length }) => ({
      id: k ? numero() : t.id,
      pts,
      fin: k < length - 1 ? numero() : (t.fin ?? t.id),
      mordido: [
        pts[0] !== t.pts[0] || !!t.mordido?.[0],
        pts[pts.length - 1] !== t.pts[t.pts.length - 1] || !!t.mordido?.[1],
      ],
      era: { id, desde: desde + t.pts.indexOf(pts[0]) },
    }));
}

export function crearBorrar({ mundo, vista, numero }: Taller): Herramienta {
  const { motas, apuntar, camara } = vista;
  let empezo = false,
    /** A stroke that began on a house only takes houses, so that it does not dig a hole behind it. */
    casas: { readonly x: number; readonly y: number } | null = null,
    /** Where it last took something: a hand that trembles there does not want what was behind. */
    ida: { readonly x: number; readonly y: number } | null = null;

  function blanco({ x, y, p }: Punta): Blanco | null {
    const casa = apuntar.casa(x, y)?.casa;
    if (casa) return { que: 'casa', casa };
    const plantas = apuntar.plantas(x, y);
    if (plantas.length) return { que: 'planta', plantas };
    const tabla = apuntar.tabla(x, y);
    if (tabla) return { que: 'camino', ...tabla };
    // What is behind a building that stays is not seen.
    if (apuntar.fija(x, y)) return { que: 'fija' };
    if (!p) return null;
    if (mundo.pisadas().hay(p.p, MUERDE)) return { que: 'camino', p: p.p, alto: ALTURA[p.nivel] };
    // Only land that is seen. To take away what sank it would bring land out of the water.
    const b = p.nivel ? empujeEn(p.p) : undefined;
    // What was stretched never was the ground of a building that stays.
    return b ? { que: 'tierra', b, mal: b.trazo === undefined && esDeObra(b.p, b.r * 0.62) } : null;
  }
  /** The last push that is seen there. Of a row of them, the nearest one. */
  function empujeEn(p: V3): Empuje | undefined {
    const l = mundo.tierra(),
      b = l.findLast((o) => !o.baja && lejos(o.p, p) < o.r * 0.75);
    if (b?.trazo === undefined) return b;
    return l
      .filter((o) => o.trazo === b.trazo)
      .reduce((a, o) => (lejos(o.p, p) < lejos(a.p, p) ? o : a));
  }
  /** Of a row of pushes, the ones at its sides go too: they fill its place. */
  const seVaCon = (b: Empuje, o: Empuje): boolean =>
    b.id === o.id || (b.trazo !== undefined && b.trazo === o.trazo && lejos(b.p, o.p) < b.r);

  function quitar(o: Exclude<Blanco, { que: 'fija' }>): void {
    if (o.que === 'casa') {
      mundo.casas.update((l) => l.filter((c) => c.id !== o.casa.id));
      motas.polvo(o.casa.p, o.casa.alto + 40, 16, 120);
    } else if (o.que === 'planta') {
      const fuera = new Set(o.plantas.map((s) => s.id));
      mundo.semillas.update((l) => l.filter((s) => !fuera.has(s.id)));
      for (const s of o.plantas) motas.hojas(s.p, ALTURA[s.nivel], 5);
    } else if (o.que === 'camino') {
      const { p, alto } = o;
      mundo.camino.update((l) => l.flatMap((t) => cortar(t, p, numero)));
      motas.polvo(p, alto, 8, 60);
    } else {
      const { p, r } = o.b;
      mundo.tierra.update((l) => l.filter((b) => !seVaCon(o.b, b)));
      motas.gotas(p, 26, 10, 160);
      motas.anillo({ p, r: r * 0.8, crece: -r * 0.6, dura: 1.2, fuerte: true });
      motas.anillo({ p, r: r * 0.3, crece: r, dura: 1.8, fuerte: true, dentroDe: 0.3 });
    }
  }

  return {
    pasa(q) {
      const quieta = (q.dedo ? TIEMBLA.dedo : TIEMBLA.raton) * camara.cam.dpr;
      if (ida && Math.hypot(q.x - ida.x, q.y - ida.y) < quieta) return false;
      ida = null;
      const o = blanco(q),
        primera = !empezo;
      empezo = true;
      if (!o || o.que === 'fija') return false;
      if (o.que === 'casa') {
        if (!primera && !casas) return false;
        if (casas && Math.hypot(q.x - casas.x, q.y - casas.y) < OTRA_CASA * camara.cam.dpr)
          return false;
        casas = { x: q.x, y: q.y };
      } else if (casas || (o.que === 'tierra' && (!primera || o.mal))) return false;
      quitar(o);
      ida = { x: q.x, y: q.y };
      return true;
    },
    olvida() {
      empezo = false;
      casas = ida = null;
    },
    muestra(c, q, pulsada) {
      const o = q && blanco(q);
      if (o?.que === 'fija') return pulsada ? null : [TEXTS.land.built, true];
      if (!o || pulsada) {
        if (!q?.p) return null;
        marcar(c, vista, q.p.p, ALTURA[q.p.nivel], MUERDE, false);
        return pulsada ? null : [T.nothing];
      }
      if (o.que === 'casa') marcar(c, vista, o.casa.p, o.casa.alto, o.casa.ancho * 0.62, false);
      else if (o.que === 'tierra')
        marcar(c, vista, o.b.p, ALTURA[nivelEn(o.b.p, mundo.islas())], o.b.r * 0.75, false);
      else if (o.que === 'camino') marcar(c, vista, o.p, o.alto, MUERDE, false);
      else marcar(c, vista, o.plantas[0].p, ALTURA[o.plantas[0].nivel], MUERDE, false);
      if (o.que === 'tierra' && o.mal) return [TEXTS.land.built, true];
      if (o.que === 'planta' && o.plantas.length === 1) return [TEXTS.plants[o.plantas[0].que]];
      return [T[o.que]];
    },
  };
}
