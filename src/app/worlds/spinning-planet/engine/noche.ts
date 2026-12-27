/* The night: always the same bands, because the light does not move from where it is. */
import { limitar } from '../../../drawings/azar';
import { TAU, type Lienzo } from '../../../drawings/pincel';
import { LUZ } from './luz';
import { cruz, norma, por, suma, type V3 } from './vector';

type Rgba = readonly [r: number, g: number, b: number, a: number];
/** Under how much light each band begins, and its color. Each one goes over the one before. */
const BANDAS: readonly (readonly [number, Rgba])[] = [
    [0.3, [70, 58, 140, 0.16]],
    [0.14, [58, 46, 130, 0.22]],
    [-0.02, [44, 36, 112, 0.3]],
    [-0.2, [34, 28, 92, 0.32]],
  ],
  HACIA_LA_LUZ = Math.atan2(LUZ[1], LUZ[0]),
  PUNTOS = 120,
  /** How far outside of the disc a band goes on: more than the roof of the tallest house on a hill. */
  AFUERA = 2;
const enCss = (c: Rgba): string => `rgba(${c.join(',')})`;
/** From the way to the light to where the limit of a band meets the rim. */
const hastaElBorde = (c: number): number =>
  Math.acos(limitar(c / Math.hypot(LUZ[0], LUZ[1]), -1, 1));
/** The part of a disc of radius 1 where the light falls lower than `c`. */
function banda(c: number): Path2D {
  const p = new Path2D(),
    w = hastaElBorde(c),
    e1 = norma([-LUZ[1], LUZ[0], 0]),
    e2 = cruz(LUZ, e1),
    s = Math.sqrt(1 - c * c);
  const limite = Array.from({ length: PUNTOS }, (_, i): V3 => {
    const a = (i / PUNTOS) * TAU;
    return suma(por(LUZ, c), suma(por(e1, Math.cos(a) * s), por(e2, Math.sin(a) * s)));
  });
  // From one end on the rim to the other over the half in sight, and back around the outside.
  const inicio = limite.findIndex(
    ([, , z], i) => z >= 0 && limite[(i + PUNTOS - 1) % PUNTOS][2] < 0,
  );
  for (let k = 0; k < PUNTOS; k++) {
    const [x, y, z] = limite[(inicio + k) % PUNTOS];
    if (z < 0) break;
    p.lineTo(x, y);
  }
  const [x0, y0] = limite[inicio],
    desde = Math.atan2(y0, x0) - HACIA_LA_LUZ,
    sentido = Math.sin(desde) > 0 ? -1 : 1;
  const punto = (k: number, r: number): void => {
    const a = HACIA_LA_LUZ + sentido * (w + ((TAU - 2 * w) * k) / 60);
    p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  };
  punto(0, 1);
  for (let k = 0; k <= 60; k++) punto(k, AFUERA);
  punto(60, 1);
  p.closePath();
  return p;
}
export const crearNoche = (): readonly (readonly [Path2D, string])[] =>
  BANDAS.map(([c, color]) => [banda(c), enCss(color)]);

/** The same bands for what peeps over the rim, as one paint: out there they all go straight away from the middle. */
export function nocheDeAfuera(ctx: Lienzo, cx: number, cy: number): CanvasGradient {
  const g = ctx.createConicGradient(-HACIA_LA_LUZ, cx, cy);
  let antes: Rgba = [0, 0, 0, 0];
  for (const [c, [r, v, b, a]] of BANDAS) {
    const u = hastaElBorde(c) / TAU,
      queda = antes[3] * (1 - a),
      total = a + queda,
      junta = (x: number, y: number): number => (x * a + y * queda) / total,
      ahora: Rgba = [junta(r, antes[0]), junta(v, antes[1]), junta(b, antes[2]), total];
    g.addColorStop(u, enCss(antes));
    g.addColorStop(u, enCss(ahora));
    g.addColorStop(1 - u, enCss(ahora));
    g.addColorStop(1 - u, enCss(antes));
    antes = ahora;
  }
  return g;
}
