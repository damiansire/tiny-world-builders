/* A path is a line drawn with the hand, over whatever there is. What it crosses is not its business. */
import { TEXTS } from '../../texts';
import { hacia, ir, lejos, mas, medio, por, unidad, type V3 } from '../esfera';
import { PASO, esDeObra } from '../inicio';
import { ANCHO } from '../partir';
import { ALTURA, nivelEn } from '../suelo';
import type { Trazo } from '../tipos';
import { marcar, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.path;
/** Nearer than this to another path, it joins it. */
const JUNTA = 36;
/** Inside the ground of a building it can go this far: up to its door. */
const HASTA_LA_PUERTA = -22;
/** Shorter than this, in places, it is nothing. */
const CORTO = 4;
/** At most this many places come out of one move of the hand. */
const DE_UNA_VEZ = 90;

export function crearCamino({ mundo, vista, numero }: Taller): Herramienta {
  const { motas } = vista;
  let g: {
    readonly id: number;
    readonly base: readonly Trazo[];
    readonly pts: V3[];
    /** The hand trembles: the path follows this, that is always a little behind it. */
    mano: V3;
    mal: boolean;
  } | null = null;

  /** The nearest place of the paths that are already there, or `p`. */
  function pegar(p: V3, camino: readonly Trazo[]): V3 {
    let q = p,
      d = JUNTA;
    for (const { pts } of camino)
      for (const x of pts) {
        const e = lejos(x, p);
        if (e >= d) continue;
        d = e;
        q = x;
      }
    return q;
  }
  function salpicar(q: V3): void {
    const n = nivelEn(q, mundo.islas());
    if (n && Math.random() < 0.4) motas.polvo(q, ALTURA[n], 2, 30);
    else if (!n && Math.random() < 0.3) motas.gotas(q, 2);
  }
  /** From its last place toward `meta`, step by step. */
  function alargar({ pts }: { readonly pts: V3[] }, meta: V3): boolean {
    for (let k = 0; k < DE_UNA_VEZ; k++) {
      const u = pts[pts.length - 1];
      if (lejos(u, meta) <= PASO) return true;
      const q = ir(u, hacia(u, meta), PASO);
      if (esDeObra(q, HASTA_LA_PUERTA)) return false;
      pts.push(q);
      salpicar(q);
    }
    return true;
  }
  const alisar = (pts: readonly V3[]): readonly V3[] =>
    pts.map((p, i) =>
      i && i < pts.length - 1
        ? unidad(mas(mas(por(p, 0.5), pts[i - 1], 0.25), pts[i + 1], 0.25))
        : p,
    );

  return {
    pasa({ p }) {
      if (!p) return g !== null && g.pts.length > 1;
      if (!g) {
        const base = mundo.camino(),
          desde = pegar(p.p, base);
        if (esDeObra(desde, HASTA_LA_PUERTA)) return false;
        g = { id: numero(), base, pts: [desde], mano: p.p, mal: false };
        return false;
      }
      g.mano = medio(g.mano, p.p, 0.55);
      g.mal = !alargar(g, g.mano);
      if (g.pts.length > 1) mundo.camino.set([...g.base, { id: g.id, pts: [...g.pts] }]);
      return true;
    },
    suelta({ p }) {
      if (!g) return false;
      const { id, base } = g;
      let { pts }: { pts: readonly V3[] } = g;
      if (p) alargar(g, p.p);
      if (pts.length < CORTO) return false;
      const ultimo = pts[pts.length - 1],
        fin = pegar(ultimo, base);
      if (fin !== ultimo) {
        const n = Math.max(1, Math.floor(lejos(ultimo, fin) / PASO)),
          entre = Array.from({ length: n - 1 }, (_, k) => medio(ultimo, fin, (k + 1) / n));
        pts = [...pts, ...entre, fin];
      }
      for (let vez = 0; vez < 3; vez++) pts = alisar(pts);
      mundo.camino.set([...base, { id, pts }]);
      return true;
    },
    olvida() {
      g = null;
    },
    muestra(c, q, pulsada) {
      if (g && pulsada) return g.mal ? [T.built, true] : g.pts.length < CORTO ? [T.farther] : null;
      if (!q?.p) return null;
      const p = pegar(q.p.p, mundo.camino()),
        mal = esDeObra(p, HASTA_LA_PUERTA);
      marcar(c, vista, p, ALTURA[nivelEn(p, mundo.islas())], ANCHO, !mal);
      return mal ? [T.built, true] : [p === q.p.p ? T.start : T.join];
    },
  };
}
