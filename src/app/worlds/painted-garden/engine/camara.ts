/* Where the garden is looked at from. What the hand asks for is reached little by little. */
import { limitar } from '../../../drawings/azar';
import { mez } from './numeros';
import { R } from './suelo';
import type { Caja, Punto } from './tipos';

/** How fast it gets there, and how fast it stops when it was thrown. */
const LLEGA = 13,
  FRENA = 5;
/** On a big screen it begins already close, and from there it can still get this much closer. */
const MAS_CERCA = 1.25;

/** A place of the drawing, and the pixel where it has to be seen. */
interface Ancla {
  readonly px: number;
  readonly py: number;
  readonly x: number;
  readonly y: number;
}

export type Camara = ReturnType<typeof crearCamara>;
export function crearCamara() {
  /** The place in the middle, how many pixels a unit has, and the size of the scene. */
  const cam = { x: 0, y: 0, z: 1, W: 0, H: 0 },
    meta = { x: 0, y: 0, z: 1 };
  let cerca = 1,
    /** What stays under the hand while it gets closer. */
    ancla: Ancla | null = null,
    tiro: Punto = [0, 0];

  const encuadre = () =>
      cam.W > cam.H * 1.05
        ? { x: 0, y: -474, z: Math.max(cam.H / 950, cam.W / 2560) }
        : { x: 0, y: -520, z: cam.H / 1330 },
    /** From here the whole planet is seen. */
    lejos = (): number => Math.min(cam.W, cam.H) / (2 * R * 1.1);
  const aMundo = (px: number, py: number): Punto => [
    (px - cam.W / 2) / cam.z + cam.x,
    (py - cam.H / 2) / cam.z + cam.y,
  ];
  /** The closer it is, the further from the middle it can go. */
  function sujetar(c: { x: number; y: number; readonly z: number }): void {
    const d = Math.hypot(c.x, c.y),
      tope = R * 0.98 * limitar((1 - (lejos() * 1.03) / c.z) * 1.35, 0, 1);
    if (d <= tope) return;
    c.x *= tope / d;
    c.y *= tope / d;
  }
  function ponerse(x: number, y: number): void {
    cam.x = x;
    cam.y = y;
    sujetar(cam);
    meta.x = cam.x;
    meta.y = cam.y;
  }
  const anclar = ({ px, py, x, y }: Ancla): void =>
    ponerse(x - (px - cam.W / 2) / cam.z, y - (py - cam.H / 2) / cam.z);
  /** At once: what is under the hand stays under it, also while it is getting closer. */
  function mover(dx: number, dy: number): void {
    if (ancla) ancla = { ...ancla, px: ancla.px + dx, py: ancla.py + dy };
    ponerse(cam.x - dx / cam.z, cam.y - dy / cam.z);
  }

  return {
    cam,
    aMundo,
    /** What is seen, in units. */
    vista: (): Caja => [...aMundo(0, 0), ...aMundo(cam.W, cam.H)],
    /** How close it is, next to how it was at the beginning. */
    aumento: (): number => cam.z / encuadre().z,
    medir(W: number, H: number, dpr: number): void {
      const antes = cam.W ? encuadre().z : 0;
      cam.W = W;
      cam.H = H;
      cerca = Math.max(1.2, 2.3 / dpr, encuadre().z * MAS_CERCA);
      if (!antes) Object.assign(meta, encuadre());
      else meta.z = limitar((meta.z * encuadre().z) / antes, lejos(), cerca);
      ancla = null;
      sujetar(meta);
      Object.assign(cam, meta);
    },
    /** The hand took the ground: whatever was still moving stops under it. */
    parar(): void {
      tiro = [0, 0];
      ancla = null;
      Object.assign(meta, { x: cam.x, y: cam.y, z: cam.z });
    },
    /** The hand holds the ground. */
    arrastrar(dx: number, dy: number): void {
      tiro = [0, 0];
      mover(dx, dy);
    },
    /** The hand let go of it while it was moving, at so many pixels each second. */
    soltar(vx: number, vy: number): void {
      tiro = [vx, vy];
    },
    /** It looks that many pixels further to the right and down. */
    correr(dx: number, dy: number): void {
      ancla = null;
      tiro = [0, 0];
      meta.x += dx / cam.z;
      meta.y += dy / cam.z;
      sujetar(meta);
    },
    /** With `yaMismo` it does not wait: two fingers are holding it. */
    acercar(factor: number, px: number, py: number, yaMismo = false): void {
      const [x, y] = aMundo(px, py);
      meta.z = limitar(meta.z * factor, lejos(), cerca);
      ancla = { px, py, x, y };
      tiro = [0, 0];
      if (!yaMismo) return;
      cam.z = meta.z;
      anclar(ancla);
      ancla = null;
    },
    /** Says whether it is still moving. */
    avanzar(dt: number, quieto: boolean): boolean {
      const [vx, vy] = tiro,
        lanzada = Math.hypot(vx, vy) > 24;
      if (lanzada) {
        mover(vx * dt, vy * dt);
        const f = Math.exp(-dt * FRENA);
        tiro = [vx * f, vy * f];
      }
      const f = quieto ? 1 : 1 - Math.exp(-dt * LLEGA),
        acerca = Math.abs(Math.log(meta.z / cam.z)) > 0.0008;
      if (acerca) cam.z = Math.exp(mez(Math.log(cam.z), Math.log(meta.z), f));
      if (ancla) {
        anclar(ancla);
        if (!acerca) ancla = null;
        return true;
      }
      const falta = Math.hypot(meta.x - cam.x, meta.y - cam.y) * cam.z;
      cam.x = mez(cam.x, meta.x, f);
      cam.y = mez(cam.y, meta.y, f);
      return lanzada || falta > 0.2;
    },
  };
}
