/* What a path becomes when the ground does not go on: a bridge over the water, and stairs up a step. */
import { azar, limitar } from '../../../../drawings/azar';
import { P, U, type Punto } from '../iso';
import type { Eje } from './calle';
import { cara, linea, mezcla, palo, recortar, type Lienzo } from './trazos';
import { caja } from './volumen';

/** How far a bridge goes over each shore. */
export const APOYO = 9;
/** Half of its width. */
const ANCHO = 17;

/** How high the boards of a bridge of `n` squares are, `u` units from its beginning. Who crosses it asks too. */
export function alturaDelPuente(n: number, u: number): number {
  const t = limitar((u + APOYO) / (n * U + APOYO * 2), 0, 1);
  return 2 + Math.min(26, 9 + n * 6) * Math.sin(Math.PI * t);
}

interface Tramo {
  readonly eje: Eje;
  /** Its square, and how many the bridge has. */
  readonly j: number;
  readonly n: number;
}
/**
 * The boards and the far rail, and how they begin over the far shore; the near rail, that goes over who crosses;
 * and its end, over the near shore.
 */
export type ParteDePuente = 'entrada' | 'tablas' | 'baranda' | 'remate';
/** One square of a bridge. Who crosses goes between its parts. */
export function dibujarPuente(c: Lienzo, { eje, j, n }: Tramo, parte: ParteDePuente): void {
  const ultimo = j === n - 1,
    entrada = parte === 'entrada',
    remate = parte === 'remate',
    desde = remate ? U : entrada || (!j && parte === 'baranda') ? -APOYO : 0,
    hasta = entrada ? 0 : remate || (ultimo && parte === 'tablas') ? U + APOYO : U,
    en = (t: number): number => desde + (hasta - desde) * t,
    /** A point `a` along, `b` across and `z` over the boards. */
    pt = (a: number, b: number, z = 0): Punto => {
      const alto = alturaDelPuente(n, j * U + a) + z;
      return eje === 'x' ? P(a, b, alto) : P(b, a, alto);
    },
    /** Where it is cut it goes a bit into the next piece, or a thin line is seen between them. */
    [corte0, corte1] = [desde < 0 ? 0 : 0.5, hasta > U ? 0 : 0.5],
    /** Along the whole piece, bent as the bridge is. */
    curva = (b: number, z: number): Punto[] =>
      Array.from({ length: 9 }, (_, k) =>
        pt(desde - corte0 + ((hasta - desde + corte0 + corte1) * k) / 8, b, z),
      );
  const baranda = (b: number): void => {
    // Where it is cut there is no post, and each end has its own.
    const postes = remate || entrada ? [] : [16, 32];
    if (desde < 0) postes.push(desde + 2);
    if (!entrada && (parte !== 'baranda' || !ultimo)) postes.push(hasta - 2);
    for (const a of postes) palo(c, [pt(a, b, b < 0 ? 0 : -5), pt(a, b, 19)], 5.6, 3, '#d89f63');
    // The ink goes around the end of a stick only at the ends of the bridge: the pieces make one single rail.
    const [a0, a1] = [corte0 ? desde - corte0 : -U, corte1 ? hasta + corte1 : U * 2],
      [x0, x1] = eje === 'x' ? [a0 - b, a1 - b] : [b - a1, b - a0];
    recortar(
      c,
      () => {
        c.beginPath();
        c.rect(x0, -U * 2, x1 - x0, U * 4);
      },
      () => {
        linea(c, curva(b, 18), 6);
        linea(c, curva(b, 9), 4);
      },
    );
    linea(c, curva(b, 18), 3.4, '#f0bf80');
    linea(c, curva(b, 9), 1.8, '#c98f55');
  };
  if (parte === 'baranda' || remate) {
    baranda(ANCHO + 1);
    return;
  }
  const [arriba, abajo] = [curva(ANCHO, 0), curva(ANCHO, -8)];
  cara(c, [...arriba, ...[...abajo].reverse()], eje === 'x' ? '#a8703f' : '#7e5145');
  // Its ink goes along the bridge and around its two ends: where it is cut, no line is seen.
  if (desde < 0) abajo.unshift(arriba[0]);
  if (hasta > U) abajo.push(arriba.at(-1)!);
  linea(c, abajo, 1.8);
  const tablas = Math.round((hasta - desde) / 7);
  for (let k = 0; k < tablas; k++) {
    const [u, v] = [en(k / tablas), en((k + 1) / tablas)],
      otro = azar(k + j * 9) > 0.5 ? '#efc48b' : '#bd8650';
    cara(
      c,
      [pt(u, -ANCHO), pt(v, -ANCHO), pt(v, ANCHO), pt(u, ANCHO)],
      mezcla('#d9a467', otro, 0.5 * azar(k * 3 + j)),
      1.1,
      '#7a4c36',
    );
  }
  linea(c, curva(ANCHO, 0), 1.8);
  baranda(-ANCHO);
}

/** How far into its square a stair begins. */
export const LARGO_DE_ESCALERA = 26;
/** Stone steps from the middle of a square up to the next one, that is `alto` units over it, towards (dx, dy). */
export function dibujarEscalera(c: Lienzo, dx: number, dy: number, alto: number): void {
  const n = Math.max(2, Math.round(alto / 7)),
    paso = LARGO_DE_ESCALERA / n,
    viene = dx + dy > 0,
    [ax, ay] = [Math.abs(dy) * ANCHO, Math.abs(dx) * ANCHO];
  // The low one always goes first. Up and towards us it is also the farthest one. Up and away from us each one lies
  // on the one before, as far as the wall: if it began on the ground, its front would cover the tread below it.
  for (let k = 0; k < n; k++) {
    const u0 = U / 2 - LARGO_DE_ESCALERA + paso * k,
      u1 = viene ? u0 + paso : U / 2 + 0.5,
      [x0, x1] = [u0 * dx, u1 * dx].sort((a, b) => a - b),
      [y0, y1] = [u0 * dy, u1 * dy].sort((a, b) => a - b),
      z0 = viene ? 0 : (alto * k) / n;
    caja(c, [x0 - ax, y0 - ay, x1 + ax, y1 + ay, z0, (alto * (k + 1)) / n - 0.6], '#efe0bd', {
      tinta: 1.3,
    });
  }
}
