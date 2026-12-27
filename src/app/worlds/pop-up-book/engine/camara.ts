/*
 * The camera looks at the page from high up. The page is seen in perspective, and what stands on it is only
 * smaller when it is farther: a cut-out is never deformed.
 */
import { limitar } from '../../../drawings/azar';
import { PAGINA, PAGINA_H } from './pagina';
import type { Lienzo } from './tipos';

const LEJOS = 4400;
/** How high the eye is. */
export const OJO = 3060;
/** The page that stands behind is this tall. */
export const ALTO_DEL_CIELO = 545;
/** How big things are at a depth. */
export const tam = (z: number): number => LEJOS / (LEJOS + z);
/** From the world to a canvas. */
export type Proyeccion = (x: number, z: number, h?: number) => readonly [number, number];
/** Seen from the middle, without zoom: (0, 0) is the middle of the front edge of the ground. */
export const P0: Proyeccion = (x, z, h = 0) => {
  const s = tam(z);
  return [x * s, (OJO - h) * s - OJO];
};
/** How much one unit of depth goes up on the screen, when one of height is 1. */
export const tumba = (z: number): number => (OJO / LEJOS) * tam(z);

/** From the front cover to the top of the page that stands. */
const ABAJO = -PAGINA_H + 74,
  ARRIBA = OJO - (OJO - ALTO_DEL_CIELO - 34) * tam(PAGINA.fondo),
  LARGO = ARRIBA + ABAJO;
/** Sideways, the middle of the page moves this part of what its front edge does. */
const AL_MEDIO = 0.88;

export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara(quieto: () => boolean) {
  /** Where it is, and where it is going. `base` is the pixel of the front edge of the ground. */
  const cam = { Z: 1, x: 0, base: 0 },
    meta = { Z: 1, x: 0, base: 0 };
  let ancho = 0,
    alto = 0,
    dpr = 1,
    /** The zoom that shows the whole book. */
    encaje = 0,
    /** It arrived at once, and nobody has painted it there. */
    salto = false;

  const baseDe = (Z: number): number => alto / 2 + ((ARRIBA - ABAJO) * Z) / 2;
  function acotar(): void {
    meta.Z = limitar(meta.Z, encaje * 0.9, Math.max(encaje * 3.4, 1.5));
    const libre = Math.max(230, PAGINA.ancho / 2 - (ancho / 2 / meta.Z) * 0.72),
      sobra = Math.max(0, (LARGO * meta.Z - alto) / 2 + 30),
      base = baseDe(meta.Z);
    meta.x = limitar(meta.x, -libre, libre);
    meta.base = limitar(meta.base, base - sobra, base + sobra);
  }
  return {
    cam,
    meta,
    ancho: () => ancho,
    alto: () => alto,
    dpr: () => dpr,
    /** It has still not arrived. */
    va: () => cam.x !== meta.x || cam.Z !== meta.Z || cam.base !== meta.base,
    /** How many pixels of the canvas a unit will have when the camera arrives. */
    resolucion: () => meta.Z * dpr,
    /** From the world to a pixel. */
    pr(x: number, z: number, h = 0): readonly [number, number] {
      const s = tam(z);
      return [ancho / 2 + cam.Z * (x - cam.x) * s, cam.base + cam.Z * ((OJO - h) * s - OJO)];
    },
    /** The place of a pixel, on the plane that is h high. */
    alPlano(X: number, Y: number, h: number): readonly [x: number, z: number] {
      const s = ((Y - cam.base) / cam.Z + OJO) / (OJO - h);
      return [cam.x + (X - ancho / 2) / cam.Z / s, LEJOS / s - LEJOS];
    },
    /**
     * What was painted once with `P0` is stamped on its plane: moving sideways only leans it. It can be put at
     * another height than the one it was painted for, and `x` is where the camera was for that picture.
     */
    enPlano(c: Lienzo, h: number, pintado = h, x = 0): void {
      const k = cam.Z * dpr,
        q = ((x - cam.x) / (OJO - pintado)) * k,
        alto = ((OJO - h) / (OJO - pintado)) * k;
      c.setTransform(k, 0, q, alto, dpr * (ancho / 2) + q * OJO, dpr * cam.base + OJO * (alto - k));
    },
    /** Another size of the scene. The first time, the book slides in. */
    medir(w: number, h: number, d: number): void {
      const antes = encaje,
        angosta = w < 700;
      ancho = w;
      alto = h;
      dpr = d;
      // On a phone the book is as tall as the screen, and one walks along it.
      encaje = h / (LARGO + 26);
      if (!angosta) encaje = Math.min(encaje, w / (PAGINA.ancho + 90));
      if (antes) {
        meta.Z *= encaje / antes;
        meta.base = baseDe(meta.Z);
      } else {
        Object.assign(meta, { Z: encaje, x: angosta ? 40 : 0, base: baseDe(encaje) });
        Object.assign(cam, meta);
        if (!quieto()) cam.x += angosta ? 170 : 330;
      }
      acotar();
      if (quieto()) Object.assign(cam, meta);
    },
    mover(dx: number, dy: number): void {
      meta.x += dx / meta.Z / AL_MEDIO;
      meta.base -= dy;
      acotar();
    },
    /** It stays where it is: what the hand grabs does not go on sliding under it. */
    parar(): void {
      Object.assign(meta, cam);
    },
    /** What is under that pixel stays there. With `ya` it does not arrive softly. */
    acercar(f: number, X: number, Y: number, ya = false): void {
      const x = meta.x + (X - ancho / 2) / meta.Z / AL_MEDIO,
        v = (Y - meta.base) / meta.Z;
      meta.Z *= f;
      acotar();
      meta.x = x - (X - ancho / 2) / meta.Z / AL_MEDIO;
      meta.base = Y - v * meta.Z;
      acotar();
      if (ya) Object.assign(cam, meta);
      salto ||= ya;
    },
    /** It arrives softly. True while it moves, and in the frame when it stops. */
    avanzar(dt: number, despacio: boolean): boolean {
      const dZ = meta.Z - cam.Z,
        dx = meta.x - cam.x,
        db = meta.base - cam.base,
        salta = salto;
      salto = false;
      if (!dZ && !dx && !db) return salta;
      if (Math.abs(dZ) < 1e-4 && Math.abs(dx) < 0.15 && Math.abs(db) < 0.15) {
        Object.assign(cam, meta);
        return true;
      }
      const ir = quieto() ? 1 : 1 - Math.exp(-dt * (despacio ? 3.4 : 11));
      cam.Z += dZ * ir;
      cam.x += dx * ir;
      cam.base += db * ir;
      return true;
    },
  };
}
