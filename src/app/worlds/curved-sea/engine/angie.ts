/* Angie walks along the paths: at each crossing she may take another one. */
import { limitar } from '../../../drawings/azar';
import { dibujarAngie } from '../../../drawings/gente';
import type { Camara } from './camara';
import { conFuente } from './derivar';
import {
  R,
  aLaIzquierda,
  cruz,
  hacia,
  ir,
  lejos,
  medio,
  mezcla,
  por,
  punto,
  vueltaEnGrados,
  type V3,
} from './esfera';
import type { Flotar } from './flotar';
import type { Caja, Hojas } from './hojas';
import { PASO } from './inicio';
import type { Mirada } from './mirada';
import type { Mundo } from './mundo';
import type { Turno } from './orden';
import { ALTURA } from './suelo';
import type { Lienzo, Trazo } from './tipos';

/** Units per second. */
const ANDA = 46,
  /** She turns by these steps, in degrees: each one is a picture that has to load. */
  CADA = 15,
  /** How near two paths have to be to go from one to the other. */
  CRUCE = 24,
  /** Around a fountain and not over it. */
  RODEA = 54;
const LLANO = ALTURA[2],
  CAJA_DE_ANGIE: Caja = [-60, -90, 60, 30];
export type Angie = ReturnType<typeof crearAngie>;

export function crearAngie(
  { P, ver, parado, enPantalla, asoma }: Camara,
  { pararse }: Hojas,
  mundo: Mundo,
  mirada: Mirada,
  flotar: Flotar,
) {
  /** Which path, which place of it, and whether she goes to its end or back. */
  let ruta: number | null = null,
    i = 14,
    va = 1,
    espera = 0,
    p: V3 | null = null,
    alto: number = LLANO,
    giro = 0,
    paso = 0;

  // Asked for one by one from the start, she never loses her face.
  const ensayo = document.createElement('canvas').getContext('2d')!;
  let pose = -180;
  function ensayar(): void {
    if (pose > 180) return;
    dibujarAngie(ensayo, { yaw: pose, paso: 0 });
    pose += CADA;
  }

  /** The path she was on, or the one that is nearest to her if somebody took it away. */
  function suya(): Trazo | undefined {
    const caminos = mundo.camino(),
      ya = caminos.find((t) => t.id === ruta);
    if (ya) return ya;
    let mejor = caminos.at(0),
      d = Infinity;
    if (p)
      for (const t of caminos)
        t.pts.forEach((q, k) => {
          const e = lejos(q, p!);
          if (e >= d) return;
          d = e;
          mejor = t;
          i = k;
        });
    ruta = mejor?.id ?? null;
    return mejor;
  }
  /** At a place of the path: sometimes she takes another one that goes by, and at an end she always tries. */
  function elegir(t: Trazo, aqui: V3, esPunta: boolean): Trazo {
    const otros = mundo.camino().flatMap((o) => {
      if (o === t) return [];
      let d = CRUCE,
        k = -1;
      o.pts.forEach((q, j) => {
        const e = lejos(q, aqui);
        if (e < d) {
          d = e;
          k = j;
        }
      });
      return k < 0 ? [] : [{ o, k }];
    });
    if (otros.length && Math.random() < (esPunta ? 0.9 : 0.5)) {
      const { o, k } = otros[Math.floor(Math.random() * otros.length)];
      ruta = o.id;
      i = k;
      va = k < 2 ? 1 : k > o.pts.length - 3 ? -1 : Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < 0.35) espera = 2.4;
      return o;
    }
    if (esPunta) {
      i = limitar(i, 0, t.pts.length - 1);
      va = -va;
      espera = 2.2;
    }
    return t;
  }
  /** Out of the water of the fountains, by the side that is nearer to us. */
  function rodear(q: V3, d: V3): V3 {
    for (const z of mundo.plazas()) {
      const e = conFuente(z) ? lejos(z.p, q) : RODEA;
      if (e >= RODEA) continue;
      const l = cruz(q, d);
      q = ir(q, por(l, punto(l, mirada.f) > 0 ? -1 : 1), Math.sqrt(RODEA * RODEA - e * e));
    }
    return q;
  }
  function andar(dt: number): void {
    let t = suya();
    if (!t) {
      p = null;
      return;
    }
    if (espera > 0) {
      espera -= dt;
      // She looks at us for a moment.
      if (espera < 1.6) giro -= giro * Math.min(1, dt * 6);
      return;
    }
    const antes = Math.round(i);
    i += (va * ANDA * dt) / PASO;
    paso += dt * 7.5;
    const n = t.pts.length - 1,
      esPunta = i <= 0 || i >= n;
    if (esPunta || (Math.round(i) !== antes && Math.random() < 0.3))
      t = elegir(t, t.pts[limitar(Math.round(i), 0, n)], esPunta);
    const m = t.pts.length - 1,
      a = limitar(Math.floor(i), 0, Math.max(0, m - 1)),
      b = Math.min(m, a + 1),
      s = limitar(i - a, 0, 1),
      h = mundo.tramos().alturas.get(t.id) ?? [],
      q = rodear(medio(t.pts[a], t.pts[b], s), hacia(t.pts[a], t.pts[b]));
    alto += (mezcla(h[a] ?? LLANO, h[b] ?? LLANO, s) - alto) * Math.min(1, dt * 12);
    if (p && lejos(p, q) < 80) {
      if (lejos(p, q) > 0.05) {
        const rumbo = (-aLaIzquierda(q, mirada.f, hacia(p, q)) * 180) / Math.PI;
        giro = vueltaEnGrados(giro + vueltaEnGrados(180 - rumbo - giro) * Math.min(1, dt * 6));
      }
      p = medio(p, q, 0.3);
    } else p = q;
  }
  function pintar(c: Lienzo): void {
    if (!p) return;
    flotar.mancha(c, p, alto, 21);
    const ang = parado(p, alto),
      e = P.k * 0.95;
    pararse(c, { x: P.x, y: P.y, ang, ex: e, ey: e });
    dibujarAngie(c, { yaw: Math.round(giro / CADA) * CADA, paso: espera > 0 ? 0 : paso });
  }
  return {
    avanzar(dt: number, quieto: boolean): void {
      ensayar();
      if (!quieto || !p) andar(dt);
    },
    turnos(): Turno[] {
      if (!p) return [];
      ver(p, alto);
      // In front of the path that she steps on.
      return asoma() && enPantalla(CAJA_DE_ANGIE)
        ? [{ clave: P.c + 2 / R, pie: { p, alto, ancho: 16, sube: 64 }, pintar }]
        : [];
    },
  };
}
