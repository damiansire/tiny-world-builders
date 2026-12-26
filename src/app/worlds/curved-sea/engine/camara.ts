/*
 * The eye over the ball. Where something is seen, how big it is there and whether the horizon hides it come
 * out of the same projection, so nothing can be in two places. All of it in pixels of the canvas.
 */
import { alRas, cruz, ir, mas, por, punto, unidad, R, type V3 } from './esfera';
import type { Caja } from './hojas';

/** Nearer than this to the eye nothing is drawn. */
export const CERCA = 30;
/** The tallest land is not seen from this far past the horizon, in radians. Nor is a house on top of it. */
export const ASOMA = 0.42,
  ASOMA_LO_QUE_CARGA = 0.5;
/** What is drawn jumps, leans and smokes this much out of its box, in pixels. */
const HOLGURA = 40;
export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara() {
  const cam = {
    W: 0,
    H: 0,
    /** Pixels of the canvas for each one of the page. */
    dpr: 1,
    /** The place under the eye, where it looks along the ground, and its right hand. */
    u: [0, 1, 0] as V3,
    f: [0, 0, -1] as V3,
    r: [1, 0, 0] as V3,
    /** How high the eye is, how much it looks down, and how much it sees. */
    alto: 430,
    cab: 0.7,
    foco: 1000,
    cx: 0,
    cy: 0,
    cp: 1,
    sp: 0,
    /** `punto(p, u)` is over `hor` on this side of the horizon, that is `caida` radians away. */
    hor: 0.8,
    caida: 0.5,
    /** How much what stands leans out with the ball. */
    vuelca: 0.62,
  };
  /** The last place that was seen: its pixel, pixels per unit there, how far it is and its `punto(p, u)`. */
  const P = { x: 0, y: 0, k: 0, z: 0, c: 0 };

  function armar(): void {
    cam.cp = Math.cos(cam.cab);
    cam.sp = Math.sin(cam.cab);
    cam.r = cruz(cam.f, cam.u);
    cam.hor = R / (R + cam.alto);
    cam.caida = Math.acos(cam.hor);
  }
  /** Looks at a place that is `h` over the sea. */
  function ver(p: V3, h: number): void {
    const { u, f, r } = cam,
      q = R + h,
      c = p[0] * u[0] + p[1] * u[1] + p[2] * u[2],
      a = (p[0] * f[0] + p[1] * f[1] + p[2] * f[2]) * q,
      b = c * q - R - cam.alto;
    P.c = c;
    P.z = a * cam.cp - b * cam.sp;
    P.k = cam.foco / P.z;
    P.x = cam.cx + (p[0] * r[0] + p[1] * r[1] + p[2] * r[2]) * q * P.k;
    P.y = cam.cy - (a * cam.sp + b * cam.cp) * P.k;
  }
  /** Looks at a place and gives how much what stands there leans, softened: nothing falls over at the sides. */
  function parado(p: V3, h: number): number {
    ver(p, h + 80);
    const { x, y } = P;
    ver(p, h);
    return Math.sin(Math.atan2(x - P.x, P.y - y)) * cam.vuelca;
  }
  /** The ground is seen at a slant: how flat a circle on it looks at `p`. */
  function achate(p: V3): number {
    const c = punto(p, cam.u),
      d = Math.sqrt(Math.max(0, 1 - c * c)),
      angulo = Math.atan2(R + cam.alto - R * c, d * R) - Math.asin(d);
    return Math.max(0.05, Math.sin(Math.max(0.03, angulo)));
  }
  /** Where the eye looks at through a pixel. */
  function rayo(x: number, y: number): V3 {
    const X = (x - cam.cx) / cam.foco,
      Y = -(y - cam.cy) / cam.foco,
      { u, f, r, cp, sp } = cam;
    return unidad(mas(mas(por(r, X), f, sp * Y + cp), u, cp * Y - sp));
  }
  /** What a pixel touches on the ball that is `h` over the sea; null in the sky. */
  function tocar(x: number, y: number, h = 0): V3 | null {
    const { u } = cam,
      v = rayo(x, y),
      E = R + cam.alto,
      q = R + h,
      b = punto(u, v) * E,
      d = b * b - (E * E - q * q);
    if (d < 0) return null;
    const t = -b - Math.sqrt(d);
    return t > 0 ? unidad(mas(por(u, E), v, t)) : null;
  }
  /** The same, but the sky gives the nearest water, right before the horizon. It is also under the whole planet. */
  const tocarMar = (x: number, y: number): V3 =>
    tocar(x, y) ?? ir(cam.u, alRas(rayo(x, y), cam.u), cam.caida * R * 0.96);
  /** Whether some of a ball of radius `q` around `p` may be seen. Leaves in P.z how far its near side is. */
  function seVe(p: V3, q: number): boolean {
    const { u, f, r, cp, sp, foco, cx, cy, W, H } = cam,
      x = punto(p, r) * R,
      a = punto(p, f) * R,
      b = punto(p, u) * R - R - cam.alto,
      y = a * sp + b * cp,
      z = a * cp - b * sp;
    P.z = Math.max(60, z - q);
    if (z < -q) return false;
    const fuera = (v: number, lado: number) => (v * foco + lado * z) / Math.hypot(foco, lado) < -q;
    return !(fuera(x, cx) || fuera(-x, W - cx) || fuera(y, H - cy) || fuera(-y, cy));
  }
  /**
   * Whether some of a drawing, `e` times its size, is on the screen when it is at the place that was just seen.
   * `refleja` is how far under its foot the water shows it.
   */
  function enPantalla([x0, y0, x1, y1]: Caja, e = 1, refleja = 0): boolean {
    const k = P.k * e,
      m = Math.max(-x0, x1) * k + HOLGURA;
    return (
      P.z > CERCA &&
      P.x > -m &&
      P.x < cam.W + m &&
      P.y > -Math.max(y1, refleja) * k - HOLGURA &&
      P.y < cam.H - y0 * k + HOLGURA
    );
  }
  /** A direction of the sky: `az` from where we look and `el` over the line of the horizon. */
  function verCielo(az: number, el: number): boolean {
    const e = el - cam.caida,
      ce = Math.cos(e),
      se = Math.sin(e),
      ca = Math.cos(az);
    P.z = ce * ca * cam.cp - se * cam.sp;
    P.k = cam.foco / P.z;
    P.x = cam.cx + ce * Math.sin(az) * P.k;
    P.y = cam.cy - (ce * ca * cam.sp + se * cam.cp) * P.k;
    return P.z > 0.05;
  }
  return {
    cam,
    P,
    armar,
    ver,
    parado,
    achate,
    tocar,
    tocarMar,
    seVe,
    enPantalla,
    verCielo,
    /** Whether the last place that was seen is on this side, or land that is there may come out over the horizon. */
    asoma: (): boolean => P.c > Math.cos(cam.caida + ASOMA) && P.z > CERCA,
    /** Whether the last place that was seen is on this side of the horizon, and in front of the eye. */
    deEsteLado: (): boolean => P.c > cam.hor && P.z > CERCA,
  };
}
