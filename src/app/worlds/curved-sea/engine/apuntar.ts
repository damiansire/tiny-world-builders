/* What is under the hand: the ground that is seen there, and the house or the plants that stand in front of it. */
import { loQueOcupa } from '../../../drawings/casas';
import type { Camara } from './camara';
import type { Cosa } from './cosas';
import { R, mas, punto, type V3 } from './esfera';
import type { Hojas, Sitio } from './hojas';
import { PASO } from './inicio';
import type { Mundo } from './mundo';
import { anchoDe } from './puentes';
import { ALTURA, nivelEn, type Nivel } from './suelo';
import type { Planta } from './tipos';

export interface Lugar {
  readonly p: V3;
  readonly nivel: Nivel;
}
/** A board over the water, and how high it is. */
export interface Tabla {
  readonly p: V3;
  readonly alto: number;
}
export type Apuntar = ReturnType<typeof crearApuntar>;

export function crearApuntar(
  mundo: Mundo,
  { cam, P, ver, tocar, deEsteLado }: Camara,
  cosas: () => readonly Cosa[],
  sitio: (s: Cosa) => Sitio,
  hayAlgo: Hojas['hayAlgo'],
) {
  /** From the highest terrace down: the first one that the eye finds hides the others. */
  function suelo(x: number, y: number): Lugar | null {
    const islas = mundo.islas();
    for (let n = ALTURA.length - 1; n >= 0; n--) {
      const p = tocar(x, y, ALTURA[n]);
      if (!p) {
        if (!n) return null;
        continue;
      }
      // On a slope, the place belongs to the terrace that is over it.
      const nivel = nivelEn(p, islas);
      if (nivel >= n) return { p, nivel };
    }
    return null;
  }
  /** Whether the ground of that pixel is a hill in front of what was just seen, that stands at `alto`. */
  function loma(x: number, y: number): (alto: number) => boolean {
    const s = suelo(x, y),
      k = s ? punto(s.p, cam.u) : 0;
    return (alto) => !!s && ALTURA[s.nivel] > alto && k > P.c;
  }
  /** How near what nobody can take away is, if that pixel is of its picture: whole, it hides what is behind. */
  function fija(x: number, y: number, tapada = loma(x, y)): number {
    let k = 0;
    for (const s of cosas()) {
      const hoja = s.fija && s.hoja();
      if (!hoja) continue;
      const q = sitio(s),
        dx = x - q.x,
        dy = y - q.y,
        sen = Math.sin(q.ang),
        cos = Math.cos(q.ang);
      if (P.c < k || !deEsteLado() || tapada(s.alto)) continue;
      if (hayAlgo(hoja, (dx * cos + dy * sen) / q.ex, (dy * cos - dx * sen) / q.ey)) k = P.c;
    }
    return k;
  }
  /** Whether something is in front of what was just seen, that stands at `alto`. */
  function tapa(x: number, y: number): (alto: number) => boolean {
    const tapada = loma(x, y),
      k = fija(x, y, tapada);
    return (alto) => k > P.c || tapada(alto);
  }
  return {
    suelo,
    fija: (x: number, y: number): boolean => fija(x, y) > 0,
    /** The nearest house that is seen at that pixel. */
    casa(x: number, y: number): Cosa | null {
      const tapada = tapa(x, y);
      let mejor: Cosa | null = null,
        k = cam.hor;
      for (const s of cosas()) {
        if (!s.casa) continue;
        ver(s.p, s.alto);
        if (P.c < k || !deEsteLado()) continue;
        const { alto } = loQueOcupa(s.casa),
          e = P.k;
        if (Math.abs(x - P.x) >= (s.casa.ancho / 2 + 10) * e) continue;
        if (y >= P.y + 16 * e || y <= P.y - alto * 0.9 * e || tapada(s.alto)) continue;
        mejor = s;
        k = P.c;
      }
      return mejor;
    },
    /** The nearest board of what crosses the water. The ground of that pixel is far behind it, or it is sky. */
    tabla(x: number, y: number): Tabla | null {
      const tapada = tapa(x, y);
      let mejor: Tabla | null = null,
        k = cam.hor;
      for (const o of mundo.tramos().sobreAgua)
        o.pasos.forEach(({ p, d, l }, i) => {
          const alto = o.h[i],
            q = tocar(x, y, alto);
          if (!q) return;
          const va = mas(q, p, -1);
          if (Math.abs(punto(va, d)) * R > PASO || Math.abs(punto(va, l)) * R > anchoDe(o)) return;
          ver(p, alto);
          if (P.c < k || punto(p, q) < 0 || tapada(alto)) return;
          mejor = { p, alto };
          k = P.c;
        });
      return mejor;
    },
    /** The plants whose crown is around that pixel. */
    plantas(x: number, y: number): readonly Planta[] {
      const tapada = tapa(x, y);
      return mundo.plantas().filter(({ p, nivel }) => {
        ver(p, ALTURA[nivel] + 30);
        const cerca = deEsteLado() && Math.hypot(P.x - x, (P.y - y) * 0.7) < 34 * P.k;
        return cerca && !tapada(ALTURA[nivel]);
      });
    },
  };
}
