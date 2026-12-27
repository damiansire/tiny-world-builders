/* What is under a pixel: the ground, with its hills, and the things that stand in front of it. */
import type { Camara } from './camara';
import type { Cosa } from './cosas';
import { R, celdaDe } from './malla';
import type { Mundo } from './mundo';
import type { Orden } from './orden';
import { celdaDeFila, sitioDe, type Tramo } from './puentes';
import { ALTURA, alturaDe } from './relieve';
import type { V3 } from './vector';

/** A place of the ground. */
export interface Lugar {
  readonly n: V3;
  readonly c: number;
  readonly h: number;
}
/** Nearer to the rim than this, the ground is only a line. */
const FILO = 0.998;
/** How far it goes each time to look for a wall: much less than a cell. */
const PASO = 8;

export function crearApuntar(mundo: Mundo, camara: Camara, orden: Orden) {
  const { cam, ver, desver, bola, en, cerca } = camara;
  /**
   * The ground at (x, y), or null when it is the sky. It goes along the line of sight, from over the highest hill:
   * the first thing that it meets is what is seen, the top of a step or its wall.
   */
  function suelo(x: number, y: number): Lugar | null {
    const X = (x - cam.cx) / cam.E,
      Y = (cam.cy - y) / cam.E,
      q = X * X + Y * Y,
      tierra = mundo.tierra(),
      hondo = (h: number): number => Math.sqrt(Math.max(0, (R + h) ** 2 - q));
    let c = cam.centro,
      d = hondo(ALTURA[3]);
    for (let k = 3; k >= 0; k--) {
      // It stops exactly at each top, and in between it looks for walls.
      const cima = hondo(ALTURA[k as 0]);
      for (; ; d -= PASO) {
        const z = Math.max(d, cima),
          l = Math.sqrt(q + z * z),
          n = desver([X / l, Y / l, z / l]);
        c = celdaDe(n, c);
        const h = alturaDe(tierra, c);
        if (l - R < h + 1e-6) return h || q < FILO * R * R ? { n, c, h } : null;
        if (z === cima) break;
      }
    }
    return null;
  }
  /** Whether what is seen there is a hill in front of the bridge. */
  function loTapa(tramo: Tramo, x: number, y: number): boolean {
    const p = suelo(x, y),
      { h, hondo } = sitioDe(camara, tramo);
    return !!p && p.h > h && cerca(p.n) * (R + p.h) > hondo;
  }
  return {
    suelo,
    /** The ground next to the rim, for a hand that went out to the sky in the middle of a stroke. */
    filo(x: number, y: number): Lugar {
      const n = desver(bola(x, y)),
        c = celdaDe(n, cam.centro);
      return { n, c, h: alturaDe(mundo.tierra(), c) };
    },
    /**
     * What is seen there: the first one from here that takes some room. What is behind it, or behind a hill, cannot
     * be touched.
     */
    cosa(x: number, y: number): Cosa | null {
      const { delante } = orden.mirar();
      for (let i = delante.length - 1; i >= 0; i--) {
        const { cosa: c, tapada } = delante[i];
        if (!c) continue;
        if (c.puente) {
          if (tabla(c.puente, x, y) >= 0 && !(tapada && loTapa(c.puente, x, y))) return c;
        } else if (!tapada && ocupa(c) && toca(c, x, y)) return c;
      }
      return null;
    },
    tabla,
  };
  /** The cell of the path under the plank of a bridge that is seen there, or -1. */
  function tabla({ puente, desde, hasta }: Tramo, x: number, y: number): number {
    let a = lados(puente.filas[desde]);
    for (let i = desde; i < hasta; i++) {
      const b = lados(puente.filas[i + 1]);
      if (adentro([a[0], b[0], b[1], a[1]], x, y)) return celdaDeFila(puente, i);
      a = b;
    }
    return -1;
  }
  function lados({ izq, der, h }: Tramo['puente']['filas'][number]) {
    return [en(izq, h), en(der, h)] as const;
  }
  /** Its box, that stands like it does. */
  function toca({ n, h, pie, alto, casa, planta }: Cosa, x: number, y: number): boolean {
    const [a, b, z] = ver(n),
      r = (R + h) * cam.E,
      dx = (x - cam.cx - a * r) / cam.E,
      dy = (y - cam.cy + b * r) / cam.E,
      len = Math.hypot(a, b),
      // Right in front of the view it stands towards the hand, and any side is up.
      cos = len ? b / len : 1,
      sin = len ? a / len : 0,
      deLado = dx * cos + dy * sin,
      arriba = dx * sin - dy * cos;
    return (
      // What the hand looks for is easy to touch, and the rest does not take more than it should.
      Math.abs(deLado) < (casa || planta ? pie * 1.05 + 3 : pie * 0.8) &&
      arriba > -pie * 0.8 * z - 4 &&
      arriba < alto * len + pie * 0.7 * z
    );
  }
}
const ocupa = ({ casa, planta, pie }: Cosa): boolean => !!casa || !!planta || pie > 5;
/** Whether a corner of four sides has the point on the same side of all of them. */
function adentro(
  p: readonly (readonly [x: number, y: number, z: number])[],
  x: number,
  y: number,
): boolean {
  let lado = 0;
  return p.every(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length],
      s = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    lado ||= s;
    return !s || s === lado;
  });
}
export type Apuntar = ReturnType<typeof crearApuntar>;
