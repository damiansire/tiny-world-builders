/*
 * A doll's house from the front. Each floor has its own vanishing point, a bit lower the higher the floor is:
 * with a single one for the whole house, the rooms upstairs would be seen from below, without their floor.
 */
import { limitar } from '../../../drawings/azar';
import { D, H, PLINTO, perfil } from './casa';
import type { Casa, Lienzo, Punto, Punto3 } from './tipos';
import { cara, linea, traza } from './trazos';

/** From the eye to the front of the room. */
const F = 303;
/** How much smaller things are at a depth. */
export const esc = (z: number): number => F / (F + z);
/** How high the eye is over each floor. */
export const ojo = (p: number): number => H * (1.16 - 0.08 * p);
/** Where a floor is on the picture, at its front edge. */
export const base = (p: number): number => -(PLINTO + p * H);

export function proyectar(p: number, X: number, Y: number, Z: number): Punto {
  const s = esc(Z),
    o = ojo(p);
  return [X * s, base(p) - (o + (Y - o) * s)];
}
/** Back from the picture: to the floor of the room. Lower than its front edge, it is still that edge. */
export function enElSuelo(p: number, x: number, y: number): { X: number; Z: number } {
  const o = ojo(p),
    s = limitar((o - (base(p) - y)) / o, esc(D), 1);
  return { X: x / s, Z: F / s - F };
}
/** And to its back wall. */
export function enLaPared(p: number, x: number, y: number): { X: number; Y: number } {
  const o = ojo(p),
    s = esc(D);
  return { X: x / s, Y: (base(p) - y - o) / s + o };
}

/** The three colors of a box. The light comes from above. */
export type Colores = readonly [frente: string, arriba: string, lado: string];
const BRILLO = 'rgba(255,244,214,.55)';
/** What anything needs to be drawn inside a room. */
export type Pincel = ReturnType<typeof enPiso>;

export function enPiso(ctx: Lienzo, p: number) {
  const P = (X: number, Y: number, Z: number): Punto => proyectar(p, X, Y, Z);
  const suCara = (pts: readonly Punto3[], color: string | null, tinta?: number): void =>
    cara(
      ctx,
      pts.map((q) => P(...q)),
      color,
      tinta,
    );
  const suRaya = (a: Punto3, b: Punto3, color: string, ancho: number): void =>
    linea(ctx, color, ancho, P(...a), P(...b));
  /** What looks to a side, at `x`. */
  // prettier-ignore
  const parada = (x: number, y0: number, y1: number, z0: number, z1: number, color: string | null, tinta?: number): void =>
    suCara([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], color, tinta);
  /** What looks up or down, at the height `y`. */
  // prettier-ignore
  const acostada = (y: number, x0: number, x1: number, z0: number, z1: number, color: string | null, tinta?: number): void =>
    suCara([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color, tinta);
  /** What looks at us, at the depth `z`. */
  // prettier-ignore
  const deFrente = (z: number, x0: number, x1: number, y0: number, y1: number, color: string | null, tinta?: number): void =>
    suCara([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, tinta);
  return {
    p,
    P,
    cara: suCara,
    raya: suRaya,
    parada,
    acostada,
    deFrente,
    /** From here on, only what is seen through the opening of the room is painted. */
    recortar(casa: Casa): void {
      traza(
        ctx,
        perfil(casa, p).map(([x, y]) => P(x, y, 0)),
      );
      ctx.clip();
    },
    /** Draws from the front, in a plane at the depth Z: (0, 0) is that point, and up is negative. */
    plano(X: number, Y: number, Z: number, dibujar: (ctx: Lienzo) => void): void {
      const s = esc(Z),
        [x, y] = P(X, Y, Z);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      dibujar(ctx);
      ctx.restore();
    },
    /** A box: only the faces that the eye reaches, and the front one last. */
    caja(
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      [frente, arriba, lado]: Colores,
      tinta = 2.2,
    ): void {
      const o = ojo(p),
        t = tinta * esc(z0);
      if (x0 > 0) parada(x0, y0, y1, z0, z1, lado, t);
      if (x1 < 0) parada(x1, y0, y1, z0, z1, lado, t);
      if (y1 < o) acostada(y1, x0, x1, z0, z1, arriba, t);
      if (y0 > o) acostada(y0, x0, x1, z0, z1, lado, t);
      deFrente(z0, x0, x1, y0, y1, frente, t);
      if (y1 < o && x1 - x0 > 9)
        suRaya([x0 + 3, y1 - 1.6, z0], [x1 - 3, y1 - 1.6, z0], BRILLO, 1.3 * esc(z0));
    },
  };
}
