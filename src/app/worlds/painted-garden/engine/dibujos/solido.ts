/*
 * A small camera for things that are not flat: what is given in a room of three sides (right, towards us, up)
 * comes out as points of the drawing, and each face knows how much light it gets.
 */
import { TINTA, figura as conTinta, mezclarColor, poligono } from '../../../../drawings/pincel';
import { CP, CZ } from '../suelo';
import type { Lienzo, Punto } from '../tipos';

/** One light for all the garden: it comes from the upper left. */
const LUZ = [-0.6, -0.36, 0.715] as const;
/** What a thing of height 1 throws on the ground, on the screen. */
export const SX = 0.62,
  SY = 0.3;
export type Vertice = readonly [x: number, y: number, z: number];

export interface Proyector {
  (x: number, y: number, z?: number): Punto;
  /** The sine of its turn: its sign says which side is seen. */
  readonly s: number;
  readonly c: number;
  /** Where the shadow of that point falls. */
  sombra(x: number, y: number, z?: number): Punto;
  /** How much light a face that looks there gets, from 0 to 1. */
  luz(nx: number, ny: number, nz: number): number;
}
/** For a thing that is turned `grados` on its feet. */
export function girar(grados = 0): Proyector {
  const a = (grados * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return Object.assign(
    (x: number, y: number, z = 0): Punto => [x * c - y * s, (x * s + y * c) * CP - z * CZ],
    {
      s,
      c,
      sombra: (x: number, y: number, z = 0): Punto => [
        x * c - y * s + z * SX,
        (x * s + y * c) * CP + z * SY,
      ],
      luz(nx: number, ny: number, nz: number): number {
        const largo = Math.hypot(nx, ny, nz) || 1,
          hacia = (nx * c - ny * s) * LUZ[0] + (nx * s + ny * c) * LUZ[1] + nz * LUZ[2];
        return 0.5 + (0.5 * hacia) / largo;
      },
    },
  );
}

/** A color in the shade goes to violet, never to grey. In full light it goes to yellow. */
export const enSombra = (color: string, luz: number): string =>
  luz > 0.84
    ? mezclarColor(color, '#fff3c4', (luz - 0.84) * 1.4)
    : mezclarColor(color, '#54365f', (0.84 - luz) * 0.52);

/** The shape that is open now, with the ink of this garden. */
export const figura = (ctx: Lienzo, color: string, ancho = 2.4): void =>
  conTinta(ctx, color, ancho);
export function ovalo(ctx: Lienzo, x: number, y: number, rx: number, ry = rx * CP, giro = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
}

/** A flat face. Without ink, its own color closes the hairline that it leaves with the next one. */
export function cara(ctx: Lienzo, puntos: readonly Punto[], color: string, tinta = 2.4): void {
  poligono(ctx, puntos);
  ctx.lineJoin = 'round';
  ctx.lineWidth = tinta || 0.9;
  ctx.strokeStyle = tinta ? TINTA : color;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
}

type Tramo = readonly [desde: number, hasta: number];
/** A box, with only the faces that are seen. */
export function caja(
  ctx: Lienzo,
  P: Proyector,
  [x0, x1]: Tramo,
  [y0, y1]: Tramo,
  [z0, z1]: Tramo,
  color: string,
  tinta = 2.4,
  tapa = color,
): void {
  const lado = Math.sign(P.s) || -1,
    x = lado > 0 ? x1 : x0;
  if (Math.abs(P.s) > 0.02)
    cara(
      ctx,
      [P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)],
      enSombra(color, P.luz(lado, 0, 0)),
      tinta,
    );
  cara(
    ctx,
    [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)],
    enSombra(color, P.luz(0, 1, 0)),
    tinta,
  );
  cara(
    ctx,
    [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
    enSombra(tapa, P.luz(0, 0, 1)),
    tinta,
  );
}

/** Draws on a wall as on paper, with y going down. The wall begins at (x, y, z) and goes along (dx, dy). */
export function enPared(
  ctx: Lienzo,
  P: Proyector,
  [x, y, z]: Vertice,
  [dx, dy]: Punto,
  dibujar: (ctx: Lienzo) => void,
): void {
  const [ox, oy] = P(x, y, z),
    [ux, uy] = P(x + dx, y + dy, z);
  ctx.save();
  ctx.transform(ux - ox, uy - oy, 0, CZ, ox, oy);
  dibujar(ctx);
  ctx.restore();
}

/** The shape that a rubber band would take around some points. */
export function envolver(puntos: readonly Punto[]): Punto[] {
  const enOrden = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const dobla = (o: Punto, a: Punto, b: Punto): number =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const mitad = (lista: readonly Punto[]): Punto[] => {
    const m: Punto[] = [];
    for (const p of lista) {
      while (m.length > 1 && dobla(m[m.length - 2], m[m.length - 1], p) <= 0) m.pop();
      m.push(p);
    }
    return m.slice(0, -1);
  };
  return [...mitad(enOrden), ...mitad(enOrden.reverse())];
}

/** A round wall from `z0` up to `z1`, as the shape that is open. `r1` is its radius up there. */
export function cilindro(ctx: Lienzo, r0: number, z0: number, z1: number, r1 = r0): void {
  ctx.beginPath();
  ctx.ellipse(0, -z0 * CZ, r0, r0 * CP, 0, 0, Math.PI);
  ctx.lineTo(-r1, -z1 * CZ);
  ctx.ellipse(0, -z1 * CZ, r1, r1 * CP, 0, Math.PI, 0, true);
  ctx.closePath();
}

/** A line of wood or of metal, with its ink. */
export function vara(ctx: Lienzo, puntos: readonly Punto[], ancho: number, color: string): void {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const p of puntos) ctx.lineTo(...p);
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = ancho + 4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.stroke();
}
