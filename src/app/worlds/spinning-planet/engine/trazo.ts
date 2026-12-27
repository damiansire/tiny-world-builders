/* From the ball to the canvas: areas, their edges, and small pieces of the ground. */
import { TAU, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { R, celdaDe } from './malla';
import type { Anillos, Region } from './region';
import { alrededor, ejesEn, type V3 } from './vector';

/** Small pieces of ground, each one as x, y, z one after another. */
export type Pedazos = readonly Float32Array[];
export type Trazo = ReturnType<typeof crearTrazo>;

export const plano = (pts: readonly V3[]): Float32Array => {
  const a = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => a.set(p, i * 3));
  return a;
};
/** A circle on the ground, `r` around `n`. `deforme` says how much each point goes in or out. */
export function redondel(
  n: V3,
  r: number,
  puntos = 14,
  deforme?: (k: number) => number,
): Float32Array {
  const [e, g] = ejesEn(n);
  return plano(
    Array.from({ length: puntos }, (_, i) =>
      alrededor(n, e, g, (i / puntos) * TAU, (r * (1 + (deforme?.(i) ?? 0))) / R),
    ),
  );
}

export function crearTrazo({ cam, ver, desver }: Camara) {
  const { m } = cam;
  /** From the middle of the disc to the right, almost to the rim. */
  const HACIA_EL_BORDE = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((x): V3 => [
    x,
    0,
    Math.sqrt(1 - x * x),
  ]);
  const anillosDe = (reg: Region): Anillos => (cam.gruesa ? reg.gruesos : reg.finos);

  /**
   * Adds an area to the path of the canvas, over the ball of radius `r`. What is behind the rim is pushed out
   * to the rim, so that the part in sight closes along it. That turns inside out when the area covers the point
   * that is exactly behind: one more turn around the whole disc puts it right. To know when, it asks if the middle
   * of the disc is inside.
   */
  function region(ctx: Lienzo, reg: Region, r: number): void {
    const rp = r * cam.E,
      { cx, cy } = cam;
    let total = 0,
      escondidas = 0,
      cerca = -Infinity,
      adentro: boolean | null = null;
    for (const an of anillosDe(reg)) {
      const seVe = aLaVista(an) >= 0;
      let vueltas = 0,
        X0 = 0,
        Y0 = 0,
        z0 = 0,
        l0 = 1;
      for (let i = 0; i <= an.length; i += 3) {
        const j = i === an.length ? 0 : i,
          a = an[j],
          b = an[j + 1],
          c = an[j + 2],
          z = m[6] * a + m[7] * b + m[8] * c;
        let X = m[0] * a + m[1] * b + m[2] * c,
          Y = m[3] * a + m[4] * b + m[5] * c,
          l = 1;
        if (z < 0) {
          l = Math.hypot(X, Y) || 1e-9;
          X /= l;
          Y /= l;
        }
        if (i) {
          // Turns around the middle: how many times it crosses the half line to the right, up or down.
          const corte = Y0 < 0 !== Y < 0 ? (X0 * Y - X * Y0) / (Y - Y0) : 0;
          if (corte > 0) {
            vueltas += Y > Y0 ? 1 : -1;
            // The inside is on the left: if the nearest edge goes up, the middle is in. Nearest over the ball, and
            // not on the screen: next to the rim an edge behind it is as far to the right as one in front.
            const alto = ((z0 / l0) * Y - (z / l) * Y0) / (X0 * Y - X * Y0);
            if (alto > cerca) {
              cerca = alto;
              adentro = Y > Y0;
            }
          }
          if (seVe) {
            if (z < 0 && z0 < 0) porElBorde(ctx, X0, Y0, X, Y, rp);
            ctx.lineTo(cx + X * rp, cy - Y * rp);
          }
        } else if (seVe) ctx.moveTo(cx + X * rp, cy - Y * rp);
        X0 = X;
        Y0 = Y;
        z0 = z;
        l0 = l;
      }
      total += vueltas;
      if (seVe) ctx.closePath();
      else escondidas += vueltas;
    }
    // Without any edge on that side, all of it is the same.
    adentro ??= todoAdentro(reg);
    const falta = +adentro - total + escondidas;
    if (!falta) return;
    ctx.moveTo(cx + rp, cy);
    // Backwards it has to go from TAU to 0: the other way round, the standard says that it is nothing.
    ctx.arc(cx, cy, rp, falta > 0 ? TAU : 0, falta > 0 ? 0 : TAU, falta > 0);
  }
  /** Where its first point in sight is, or -1. */
  function aLaVista(an: Float32Array): number {
    for (let i = 0; i < an.length; i += 3)
      if (m[6] * an[i] + m[7] * an[i + 1] + m[8] * an[i + 2] > 0) return i;
    return -1;
  }
  /** Two points behind the rim that are far apart are joined along it, not across the disc. */
  function porElBorde(ctx: Lienzo, X0: number, Y0: number, X: number, Y: number, rp: number): void {
    const cos = X0 * X + Y0 * Y;
    if (cos > 0.9968) return;
    const d = Math.atan2(X0 * Y - Y0 * X, cos),
      a0 = Math.atan2(Y0, X0),
      pasos = Math.ceil(Math.abs(d) / 0.06);
    for (let k = 1; k < pasos; k++) {
      const a = a0 + (d * k) / pasos;
      ctx.lineTo(cam.cx + Math.cos(a) * rp, cam.cy - Math.sin(a) * rp);
    }
  }
  /** With no edge from the middle to the rim, all that line is the same. A place next to a shore can be wrong. */
  function todoAdentro({ campo, umbral }: Region): boolean {
    let suma = 0;
    for (const p of HACIA_EL_BORDE) suma += campo[celdaDe(desver(p), cam.centro)] - umbral;
    return suma > 0;
  }

  /** Only the part of its edge that is in sight, as a line. */
  function borde(ctx: Lienzo, reg: Region, r: number): void {
    const rp = r * cam.E,
      { cx, cy } = cam;
    for (const an of anillosDe(reg)) {
      let seguido = false;
      for (let i = 0; i <= an.length; i += 3) {
        const j = i === an.length ? 0 : i,
          a = an[j],
          b = an[j + 1],
          c = an[j + 2];
        if (m[6] * a + m[7] * b + m[8] * c < 0) {
          seguido = false;
          continue;
        }
        const x = cx + (m[0] * a + m[1] * b + m[2] * c) * rp,
          y = cy - (m[3] * a + m[4] * b + m[5] * c) * rp;
        if (seguido) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        seguido = true;
      }
    }
  }

  /** All of them in one path. */
  function pedazos(ctx: Lienzo, lista: Pedazos, r: number): void {
    const rp = r * cam.E,
      { cx, cy } = cam;
    for (const a of lista) {
      // Few of them are on the rim. How far the first point is from the one halfway says how wide a piece is.
      const j = Math.floor(a.length / 6) * 3,
        ancho = Math.abs(a[j] - a[0]) + Math.abs(a[j + 1] - a[1]) + Math.abs(a[j + 2] - a[2]),
        z = m[6] * a[0] + m[7] * a[1] + m[8] * a[2];
      if (z < -2 * ancho) continue;
      if (z < 2 * ancho) {
        cortado(ctx, a, rp);
        continue;
      }
      for (let i = 0; i < a.length; i += 3) {
        const x = cx + (m[0] * a[i] + m[1] * a[i + 1] + m[2] * a[i + 2]) * rp,
          y = cy - (m[3] * a[i] + m[4] * a[i + 1] + m[5] * a[i + 2]) * rp;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
    }
  }
  /**
   * The part of a piece that is in sight, closed along the rim between the two places where it crosses it. To push
   * out what is behind, as in an area, would leave a line as long as all of it, because the pieces have a border.
   */
  function cortado(ctx: Lienzo, a: Float32Array, rp: number): void {
    const primera = aLaVista(a),
      { cx, cy } = cam;
    if (primera < 0) return;
    let X0 = 0,
      Y0 = 0,
      z0 = 1,
      Xs = 0,
      Ys = 0;
    for (let v = 0; v <= a.length; v += 3) {
      const i = (primera + v) % a.length,
        X = m[0] * a[i] + m[1] * a[i + 1] + m[2] * a[i + 2],
        Y = m[3] * a[i] + m[4] * a[i + 1] + m[5] * a[i + 2],
        z = m[6] * a[i] + m[7] * a[i + 1] + m[8] * a[i + 2];
      if (z < 0 !== z0 < 0) {
        const t = z0 / (z0 - z),
          l = Math.hypot(X0 + (X - X0) * t, Y0 + (Y - Y0) * t),
          Xb = (X0 + (X - X0) * t) / l,
          Yb = (Y0 + (Y - Y0) * t) / l;
        if (z >= 0) porElBorde(ctx, Xs, Ys, Xb, Yb, rp);
        ctx.lineTo(cx + Xb * rp, cy - Yb * rp);
        Xs = Xb;
        Ys = Yb;
      }
      if (!v) ctx.moveTo(cx + X * rp, cy - Y * rp);
      else if (z >= 0) ctx.lineTo(cx + X * rp, cy - Y * rp);
      X0 = X;
      Y0 = Y;
      z0 = z;
    }
    ctx.closePath();
  }
  /** A flat dot on the ground, as it is seen from here. */
  function mancha(ctx: Lienzo, n: V3, r: number, h: number): void {
    const [x, y, z] = ver(n);
    if (z < 0.03) return;
    const q = (R + h) * cam.E,
      X = cam.cx + x * q,
      Y = cam.cy - y * q,
      a = Math.atan2(x, y);
    ctx.moveTo(X + r * cam.E * Math.cos(a), Y + r * cam.E * Math.sin(a));
    ctx.ellipse(X, Y, r * cam.E, r * cam.E * z, a, 0, TAU);
  }
  return { anillosDe, region, borde, pedazos, mancha };
}
