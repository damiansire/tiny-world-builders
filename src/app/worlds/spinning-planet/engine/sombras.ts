/* The shadow of a thing on the ground: its foot, its head moved away from the light, and what is between. */
import { TAU, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ } from './luz';
import { R } from './malla';
import { dot, norma, por, suma, type V3 } from './vector';

export const SOMBRA = 'rgba(52, 58, 112, 0.3)';

/** Adds it to the path. In the night, where the light does not arrive, there is none. */
export function sombra(
  ctx: Lienzo,
  { cam, ver }: Camara,
  n: V3,
  h: number,
  alto: number,
  pie: number,
  cabeza = pie,
): void {
  const u = ver(n),
    luz = dot(u, LUZ);
  if (u[2] < 0.02 || luz < 0.04) return;
  const { E } = cam,
    r = (R + h) * E,
    largo = Math.min(1.15, 0.62 / luz) * alto * 0.72 * E,
    x = cam.cx + u[0] * r,
    y = cam.cy - u[1] * r;
  if (x < -300 * E || x > cam.W + 300 * E || y > cam.H + 300 * E) return;
  const d = norma(suma(por(u, luz), por(LUZ, -1))),
    ang = Math.atan2(u[0], u[1]),
    [cos, sin, a, b] = [Math.cos(ang), Math.sin(ang), pie * E, cabeza * E],
    [dx, dy] = [d[0] * largo, -d[1] * largo],
    // As if it were seen from above, where both are circles: the way to the head, and where they are touched by the
    // two lines that go from one to the other.
    [p, q] = [dx * cos + dy * sin, (dy * cos - dx * sin) / u[2]],
    lejos = Math.hypot(p, q),
    hacia = Math.atan2(q, p),
    toca = lejos > Math.abs(a - b) ? Math.acos((a - b) / lejos) : a > b ? 0 : Math.PI,
    desde = hacia + toca;
  const x0 = x + a * (cos * Math.cos(desde) - sin * u[2] * Math.sin(desde)),
    y0 = y + a * (sin * Math.cos(desde) + cos * u[2] * Math.sin(desde));
  ctx.moveTo(x0, y0);
  // Always the same way round: where two shadows meet there cannot be a hole.
  if (toca < Math.PI) ctx.ellipse(x, y, a, a * u[2], ang, desde, hacia + TAU - toca);
  if (toca > 0) ctx.ellipse(x + dx, y + dy, b, b * u[2], ang, hacia - toca, desde);
  // Not `closePath`: it measures the whole path each time, and hundreds of shadows go in the same one.
  ctx.lineTo(x0, y0);
}
