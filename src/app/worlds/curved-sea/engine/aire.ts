/* What flies: clouds that go around the ball with the wind, their shadows, and the gulls of the village. */
import { azar } from '../../../drawings/azar';
import { TAU, escalon } from '../../../drawings/pincel';
import { EJE_DEL_VIENTO } from './agua';
import { CERCA, type Camara } from './camara';
import type { Dibujos } from './dibujos';
import { cruz, espiral, mas, por, punto, type V3 } from './esfera';
import type { Caja, Hojas } from './hojas';
import { en } from './inicio';
import type { Turno } from './orden';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

const CUANTAS = 34;
const NUBES = Array.from({ length: CUANTAS }, (_, k) => {
  const p = espiral(k, CUANTAS, 0.9);
  return {
    // Around the wind: what does not turn, and the two directions of what does.
    fijo: por(EJE_DEL_VIENTO, punto(EJE_DEL_VIENTO, p)),
    a: mas(p, EJE_DEL_VIENTO, -punto(EJE_DEL_VIENTO, p)),
    b: cruz(EJE_DEL_VIENTO, p),
    v: k % 3,
    e: 0.75 + azar(k * 3.1) * 0.8,
    alto: 300 + azar(k * 7.7) * 190,
  };
});
/** From this far past the horizon, in radians, not even the highest one is seen. */
const ASOMA_UNA_NUBE = 0.6;
/** The shadow of a cloud. */
const CAJA_DE_SOMBRA: Caja = [-140, -90, 140, 90];
const GAVIOTAS = Array.from({ length: 6 }, (_, k) => ({
  r: 170 + azar(k) * 260,
  corre: 0.12 + azar(k * 3) * 0.1,
  desde: k * 1.1,
  alto: 250 + azar(k * 5) * 110,
}));
export type Aire = ReturnType<typeof crearAire>;

export function crearAire(
  { cam, P, ver, parado, achate, enPantalla }: Camara,
  { poner }: Hojas,
  dibujos: Dibujos,
  tiempos: Tiempos,
  construye: () => number,
) {
  const donde = ({ fijo, a, b }: (typeof NUBES)[number], w: number): V3 =>
    mas(mas(fijo, a, Math.cos(w)), b, Math.sin(w));
  function nubes(): { readonly n: (typeof NUBES)[number]; readonly p: V3; readonly k: number }[] {
    const w = tiempos.t() * 0.0022,
      ultimo = Math.cos(cam.caida + ASOMA_UNA_NUBE);
    return NUBES.map((n) => {
      const p = donde(n, w);
      return { n, p, k: punto(p, cam.u) };
    }).filter(({ k }) => k > ultimo);
  }
  function nube(c: Lienzo, n: (typeof NUBES)[number], p: V3, alla: boolean): void {
    const ang = parado(p, n.alto),
      hoja = dibujos.astro('nube', n.v);
    if (!enPantalla(hoja.caja, n.e * 1.15)) return;
    // One that is right over us would cover everything.
    const vela = alla ? 1 : escalon(520, 1000, P.z) * (1 - construye()) * 0.96,
      e = P.k * n.e;
    if (vela < 0.03) return;
    c.globalAlpha = vela;
    poner(c, hoja, { x: P.x, y: P.y, ang, ex: e * 1.15, ey: e });
    c.globalAlpha = 1;
  }
  return {
    /** The far ones go in the queue, with what stands. */
    lejanas(): Turno[] {
      const borde = Math.cos(cam.caida * 0.86);
      return nubes()
        .filter(({ k }) => k < borde)
        .map(({ n, p, k }) => ({ clave: k, pintar: (c) => nube(c, n, p, true) }));
    },
    /** The near ones go over everything. */
    pintarCercanas(c: Lienzo): void {
      const borde = Math.cos(cam.caida * 0.86);
      for (const { n, p, k } of nubes()) if (k >= borde) nube(c, n, p, false);
    },
    pintarSombras(c: Lienzo): void {
      const borde = Math.cos(cam.caida * 0.74);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.beginPath();
      for (const { n, p, k } of nubes()) {
        ver(p, 0);
        if (k < borde || !enPantalla(CAJA_DE_SOMBRA, n.e)) continue;
        const r = 105 * n.e * P.k,
          a = achate(p);
        for (const [x, y, q] of [
          [0, 0, 1],
          [-0.7, 0.1, 0.55],
          [0.72, -0.05, 0.6],
        ]) {
          c.moveTo(P.x + (x + q) * r, P.y + y * r * a);
          c.ellipse(P.x + x * r, P.y + y * r * a, r * q, r * q * a * 0.8, 0, 0, TAU);
        }
      }
      c.fillStyle = 'rgba(24, 40, 92, 0.16)';
      c.fill();
    },
    gaviotas(): Turno[] {
      const t = tiempos.t();
      return GAVIOTAS.flatMap((g): Turno[] => {
        const a = g.desde + t * g.corre,
          p = en(20 + Math.cos(a) * g.r * 1.5, 60 + Math.sin(a) * g.r),
          k = punto(p, cam.u);
        if (k < cam.hor * 0.96) return [];
        const pintar = (c: Lienzo): void => {
          const ang = parado(p, g.alto + Math.sin(a * 3) * 20);
          if (P.z < 260 || P.z < CERCA) return;
          // It beats its wings for a while and then it glides.
          const paso = Math.floor(t * 5 + g.desde * 3),
            ala = paso % 7 < 4 ? 0 : paso % 3,
            e = P.k * 0.9,
            donde = { x: P.x, y: P.y, ang: ang - Math.sin(a) * 0.25, ex: e, ey: e };
          poner(c, dibujos.animal('gaviota', ala), donde);
        };
        return [{ clave: k + 0.03, pintar }];
      });
    },
  };
}
