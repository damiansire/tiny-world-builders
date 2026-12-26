/* The eraser: it takes the house or the plant that is seen, and a piece of a path or of a river. */
import { TEXTS } from '../../texts';
import { PLANTAS } from '../plantas';
import { K, enCampo, recorrer } from '../suelo';
import type { Agua, Camino, CasaDePie, Planta } from '../tipos';
import { casaEn } from './casa';
import {
  GOTAS,
  HOJAS,
  MAL,
  POLVO,
  anillo,
  type Dicho,
  type Herramienta,
  type Lugar,
  type Taller,
} from './herramienta';

/** How far the hand trembles, in pixels, without wanting to go anywhere. */
const TEMBLOR = { raton: 6, dedo: 12 };

type Cual =
  | { readonly que: 'casa'; readonly casa: CasaDePie }
  | { readonly que: 'planta'; readonly planta: Planta }
  | { readonly que: 'camino' | 'puente' | 'agua' };

export function crearBorrar({ mundo, vista, puntero }: Taller): Herramienta {
  /** A house goes only when the finger is lifted from it: a drag never takes one by accident. */
  let g: { hecho: boolean; readonly casa: number | null } | null = null;
  /** Where it last took something: a hand that trembles there does not want what was behind. */
  let ida: { readonly x: number; readonly y: number } | null = null;

  function plantaEn(x: number, sy: number): Planta | undefined {
    let r: Planta | undefined;
    for (const q of mundo.plantas()) {
      const [x0, y0, x1, y1] = PLANTAS[q.tipo].caja,
        pie = q.y * K - q.z;
      if (
        x > q.x + x0 * 0.62 &&
        x < q.x + x1 * 0.62 &&
        sy > pie + y0 * 0.8 &&
        sy < pie + y1 * 0.6 &&
        (!r || q.y > r.y)
      )
        r = q;
    }
    return r;
  }
  /** What there is under the pointer, what is in front first. */
  function cual(p: Lugar): Cual | null {
    const { x, sy } = vista.camara.aMundo(puntero.x, puntero.y),
      casa = casaEn(mundo, vista, puntero.x, puntero.y),
      planta = plantaEn(x, sy);
    if (casa && (!planta || planta.y < casa.y)) return { que: 'casa', casa };
    if (planta) return { que: 'planta', planta };
    const s = mundo.entorno();
    if (enCampo(s.pisado, p.x, p.y) > 0) return { que: 'camino' };
    // Between two islands there is no ground under the pointer, but there may be a bridge.
    if (
      mundo
        .camino()
        .some((c) =>
          recorrer(c.puntos, 14).some((q) => Math.hypot(q.x - p.x, (q.y - p.y) * K) < 30),
        )
    )
      return { que: 'puente' };
    return enCampo(s.mojado, p.x, p.y) > 0 && enCampo(s.suelo.tierra, p.x, p.y) > 0
      ? { que: 'agua' }
      : null;
  }
  function quita(c: Cual, p: Lugar): void {
    if (!g || c.que === 'casa') return;
    g.hecho = true;
    ida = { x: puntero.x, y: puntero.y };
    if (c.que === 'planta') {
      const { x, y, z, k } = c.planta;
      mundo.semillas.update((l) => l.filter((s) => s.k !== k));
      vista.soltar(x, y * K - z - 40, 12, {
        colores: HOJAS,
        r: 6,
        hoja: true,
        ancho: 60,
        sube: 60,
      });
      return;
    }
    const agua = c.que === 'agua';
    if (agua) mundo.agua.update((l) => l.flatMap((a) => cortarAgua(a, p)));
    else
      mundo.camino.update((l) =>
        l.flatMap((a) => cortarCamino(a, p, c.que === 'puente' ? 70 : 30)),
      );
    vista.soltar(p.x, p.y * K - p.z, 6, {
      colores: agua ? GOTAS : POLVO,
      r: 5,
      sube: agua ? 110 : 60,
    });
  }
  const claveDe = (c: Cual | null): string | null =>
    c?.que === 'casa' ? c.casa.clave : c?.que === 'planta' ? c.planta.clave : null;

  return {
    empieza(p) {
      const c = cual(p);
      g = { hecho: false, casa: c?.que === 'casa' ? c.casa.c : null };
      if (c) quita(c, p);
      return true;
    },
    sigue(p) {
      const quieta = puntero.dedo ? TEMBLOR.dedo : TEMBLOR.raton;
      if (ida && Math.hypot(puntero.x - ida.x, puntero.y - ida.y) < quieta) return;
      ida = null;
      const c = g?.casa === null ? cual(p) : null;
      if (c) quita(c, p);
    },
    termina(p) {
      if (!g) return false;
      const c = cual(p);
      if (g.casa === null || c?.que !== 'casa' || c.casa.c !== g.casa) return g.hecho;
      const { casa } = c;
      mundo.casas.update((l) => l.filter((o) => o.c !== casa.c));
      vista.soltar(casa.x, casa.y * K - casa.z - 40, 30, {
        colores: [...POLVO, '#ffffff'],
        r: 12,
        ancho: casa.ancho,
        sube: 50,
        fuerza: 130,
        dura: 0.8,
      });
      vista.golpe(casa.x, casa.y, -70);
      return true;
    },
    olvida() {
      g = ida = null;
      vista.marcar(null);
    },
    quita: () => true,
    dice(p): Dicho | null {
      const c = cual(p);
      return c && [TEXTS.erase[c.que]];
    },
    pinta(c, p, t) {
      const q = cual(p),
        clave = claveDe(q);
      vista.marcar(clave);
      if (!clave) anillo(c, p.x, p.y * K - p.z, 30, q ? MAL : null, t);
    },
  };
}

/** The piece of a stroke between two distances from where it starts, with its own points. */
function tramo<P extends readonly number[]>(puntos: readonly P[], desde: number, hasta: number) {
  const r: P[] = [],
    entre = (a: P, b: P, u: number) => a.map((v, i) => v + (b[i] - v) * u) as unknown as P;
  let s = 0;
  puntos.forEach((b, k) => {
    const a = puntos[k - 1] ?? b,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      fin = s + l;
    if (s < desde && desde < fin) r.push(entre(a, b, (desde - s) / l));
    if (fin >= desde && fin <= hasta) r.push(b);
    else if (s < hasta && hasta < fin) r.push(entre(a, b, (hasta - s) / l));
    s = fin;
  });
  return r;
}
/** The runs of a stroke that the eraser did not touch: they do not move. A bit too short to be seen goes too. */
function trozos<P extends readonly number[]>(puntos: readonly P[], p: Lugar, radio: number) {
  const pasos = recorrer(puntos, 12),
    toca = pasos.map((q) => Math.hypot(q.x - p.x, q.y - p.y) < radio);
  if (!toca.some(Boolean)) return null;
  const r: P[][] = [];
  for (let a = 0; a < pasos.length; a++) {
    if (toca[a]) continue;
    let b = a;
    while (b + 1 < pasos.length && !toca[b + 1]) b++;
    if (b - a > 2) r.push(tramo(puntos, pasos[a].s, b + 1 < pasos.length ? pasos[b].s : Infinity));
    a = b;
  }
  return r;
}
export function cortarCamino(c: Camino, p: Lugar, radio: number): Camino[] {
  return trozos(c.puntos, p, radio)?.map((t) => ({ puntos: t })) ?? [c];
}
export function cortarAgua(a: Agua, p: Lugar): Agua[] {
  if (a.puntos.length === 1) {
    const [x, y, r] = a.puntos[0];
    return Math.hypot(x - p.x, y - p.y) < r ? [] : [a];
  }
  return trozos(a.puntos, p, 52)?.map((t) => ({ puntos: t })) ?? [a];
}
