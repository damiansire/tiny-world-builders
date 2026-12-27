/*
 * The camera: from far away and without perspective, so that a flat wall is drawn with one affine matrix.
 * Everything here is in device pixels. The planet turns and the camera does not: `m` takes a direction of the
 * planet to the view, with x to the right, y up and z towards who looks.
 */
import { limitar } from '../../../drawings/azar';
import { R, celdaDe } from './malla';
import { norma, type Giro, type V3 } from './vector';

export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara() {
  const m = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
    cam = {
      m,
      q: [0, 0, 0, 1] as Giro,
      /** The middle of the planet on the screen, and how many pixels each unit takes. */
      cx: 0,
      cy: 0,
      E: 1,
      W: 0,
      H: 0,
      dpr: 1,
      /** The cell right in front. */
      centro: 0,
      /** It turns fast, or it is far away: half of the points of an outline are enough. */
      gruesa: false,
      /** It changes each time that something is seen from another place. */
      ver: 0,
    };

  function poner(q: Giro): void {
    const [x, y, z, w] = q;
    cam.q = q;
    m[0] = 1 - 2 * (y * y + z * z);
    m[1] = 2 * (x * y - z * w);
    m[2] = 2 * (x * z + y * w);
    m[3] = 2 * (x * y + z * w);
    m[4] = 1 - 2 * (x * x + z * z);
    m[5] = 2 * (y * z - x * w);
    m[6] = 2 * (x * z - y * w);
    m[7] = 2 * (y * z + x * w);
    m[8] = 1 - 2 * (x * x + y * y);
    cam.centro = celdaDe([m[6], m[7], m[8]], cam.centro);
    cam.ver++;
  }
  /** From the planet to the view, and back. */
  const ver = ([x, y, z]: V3): V3 => [
    m[0] * x + m[1] * y + m[2] * z,
    m[3] * x + m[4] * y + m[5] * z,
    m[6] * x + m[7] * y + m[8] * z,
  ];
  const desver = ([x, y, z]: V3): V3 => [
    m[0] * x + m[3] * y + m[6] * z,
    m[1] * x + m[4] * y + m[7] * z,
    m[2] * x + m[5] * y + m[8] * z,
  ];
  /** How near a place is to who looks: 1 in the middle of the disc, 0 on the rim, less on the other side. */
  const cerca = (n: V3): number => m[6] * n[0] + m[7] * n[1] + m[8] * n[2];
  /** The pixel of a place, `h` over the ground. */
  function en(n: V3, h: number): readonly [x: number, y: number, z: number] {
    const [x, y, z] = ver(n),
      r = (R + h) * cam.E;
    return [cam.cx + x * r, cam.cy - y * r, z];
  }

  /**
   * The point of the ball under a pixel, in the view. Past the rim it goes on, slower and slower: the planet can
   * be pushed from the sky, and nothing jumps when the hand crosses the rim.
   */
  function bola(x: number, y: number): V3 {
    const r = R * cam.E,
      X = (x - cam.cx) / r,
      Y = (cam.cy - y) / r,
      l = Math.hypot(X, Y);
    if (l < BORDE) return [X, Y, Math.sqrt(1 - l * l)];
    return norma([X, Y, Math.sqrt(1 - BORDE ** 2) * Math.exp(-(l - BORDE) * 2.6)]);
  }

  // --- How near it is: from 0, the whole planet, to 1, next to the ground ----------------------------
  let zoom = 0,
    radioLejos = 1,
    radioCerca = 2;
  const zoomDe = (radio: number): number =>
    limitar(Math.log(radio / radioLejos) / Math.log(radioCerca / radioLejos), 0, 1);
  /** The rim stays in sight, near the top: the nearer we are, the more we look along the ground. */
  function acercar(z: number): void {
    zoom = z;
    const { W, H } = cam,
      r = radioLejos * (radioCerca / radioLejos) ** z;
    cam.E = r / R;
    cam.cx = W / 2;
    cam.cy = Math.max(H * 0.5, Math.max(H * 0.15, Math.min(H * 0.3, 190 * cam.E)) + r);
    cam.ver++;
  }

  return {
    cam,
    poner,
    ver,
    desver,
    cerca,
    en,
    bola,
    acercar,
    zoom: () => zoom,
    /** Of the ball, in pixels. */
    radio: () => R * cam.E,
    /** How much the zoom changes when the planet gets `veces` as big. */
    pasoDe: (veces: number): number => Math.log(veces) / Math.log(radioCerca / radioLejos),
    /** The zoom at which the village is well seen. */
    zoomInicial: (): number =>
      zoomDe(ancha(cam) ? cam.H * 1.02 : Math.min(cam.W * 0.9, cam.H * 0.5)),
    medir(W: number, H: number, dpr: number): void {
      Object.assign(cam, { W, H, dpr });
      radioLejos = Math.min(W * 0.4, H * 0.36);
      radioCerca = Math.max(H * 2, W * 1.1);
      acercar(zoom);
    },
  };
}
/** Where the ball under the hand stops being a ball, from its middle. */
const BORDE = 0.9;
/** A screen that lies down shows the horizon; one that stands up shows more of the ground. */
export const ancha = ({ W, H }: { readonly W: number; readonly H: number }): boolean => W > H * 1.2;
