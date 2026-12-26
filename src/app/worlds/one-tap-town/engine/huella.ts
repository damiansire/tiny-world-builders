/* Where the walls of a house stand, and the ones that look at us. */
import { LADOS, ver } from './mapa';
import type { Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { normal } from './trazos';

/** How far inside of its piece a wall is. */
const METIDA = 12;
export interface Esquina {
  readonly p: Punto;
  /** The side of the piece that the wall that begins here follows, or -1 in an elbow. */
  readonly lado: number;
}
/** It only needs to know who is beside it. */
type Vecindad = Pick<Dibujo, 'tapan' | 'macizas'>;

/** Inside the piece where nobody is beside it, and up to the edge where a house goes on. */
export function huella(c: Celda, d: Vecindad): readonly Esquina[] {
  const out: Esquina[] = [];
  for (const k of LADOS) {
    const v = c.q[k],
      antes = !!d.tapan[(k + 3) % 4],
      sigue = !!d.tapan[k];
    const hacia = (o: Punto): Punto => {
      const l = Math.hypot(o[0] - v[0], o[1] - v[1]);
      return [((o[0] - v[0]) / l) * METIDA, ((o[1] - v[1]) / l) * METIDA];
    };
    const a = hacia(c.q[(k + 3) % 4]),
      b = hacia(c.q[(k + 1) % 4]),
      adentro: Punto = [a[0] + b[0], a[1] + b[1]];
    const pon = ([x, y]: Punto, lado: number) => out.push({ p: [v[0] + x, v[1] + y], lado });
    if (!antes || !sigue) pon(antes ? a : sigue ? b : adentro, k);
    else if (d.macizas[k]) pon([0, 0], k);
    else {
      pon(a, -1);
      pon(adentro, -1);
      pon(b, k);
    }
  }
  return out;
}

export interface Muro {
  /** Its place in the footprint. */
  readonly i: number;
  /** Its left end and its right end. */
  readonly a: Punto;
  readonly b: Punto;
  readonly lado: number;
  /** Another house touches it: it is only seen where it is higher. */
  readonly junto: boolean;
  /** How much it looks right. */
  readonly nx: number;
  readonly ancho: number;
  /** The sides of the walls that go before it and after it. */
  readonly de: number;
  readonly hasta: number;
  readonly y: number;
}
/** The walls that look at us, from back to front. */
export function muros(c: Celda, d: Vecindad): readonly Muro[] {
  const pts = huella(c, d),
    n = pts.length;
  return pts
    .map(({ p: b, lado }, i): Muro => {
      const { p: a, lado: de } = pts[(i + 1) % n];
      return {
        i,
        a,
        b,
        lado,
        de,
        hasta: pts[(i + n - 1) % n].lado,
        junto: lado >= 0 && !!d.tapan[lado],
        nx: normal(b, a)[0],
        ancho: Math.hypot(a[0] - b[0], a[1] - b[1]),
        y: (a[1] + b[1]) / 2,
      };
    })
    .filter((m) => m.b[0] - m.a[0] > 1.2)
    .sort((m, o) => m.y - o.y);
}
/** Draws on a wall as if it was seen from the front, with (0, 0) at the middle of its foot. */
export function sobreElMuro(ctx: Lienzo, m: Muro, h: number, dibujar: () => void): void {
  const a = ver(...m.a, h),
    b = ver(...m.b, h);
  ctx.save();
  ctx.transform(
    (b[0] - a[0]) / m.ancho,
    (b[1] - a[1]) / m.ancho,
    0,
    1,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  );
  dibujar();
  ctx.restore();
}

/** A part of a house. They arrive one after the other, from the ground up. */
export interface Parte {
  readonly x: number;
  readonly y: number;
  /** The floor it belongs to: the ones that were already there do not come again. */
  readonly piso?: number;
  /** It does not fly in: it appears in its place. */
  readonly quieta?: boolean;
  dibujar(ctx: Lienzo): void;
}
export function centro(c: Celda, h: number): { x: number; y: number } {
  const [x, y] = ver(c.x, c.y, h);
  return { x, y };
}
