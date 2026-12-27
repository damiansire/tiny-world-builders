/* What is in the air: the sheet that comes to be glued, the one that was cut, and bits of paper. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import { silueta } from './campo';
import type { Camara } from './camara';
import type { Colores } from './hoja';
import { SOMBRA } from './papel';
import type { Lienzo, Linea, Trazo } from './tipos';

/** How long each one flies, in seconds, and how long the bits of paper. */
const LLEGA = 0.24,
  SE_VA = 0.55,
  PAPELITOS = 1.15;
interface Hoja {
  readonly sube: boolean;
  readonly lineas: readonly Linea[];
  readonly x: number;
  readonly z: number;
  /** The height it is glued at, or the one it was cut from. */
  readonly h: number;
  readonly colores: Colores;
  readonly t0: number;
  readonly alLlegar?: () => void;
  llego: boolean;
}
interface Papelito {
  x: number;
  z: number;
  h: number;
  vx: number;
  vz: number;
  vh: number;
  t: number;
  readonly piso: number;
  readonly gira: number;
  readonly color: string;
  readonly r: number;
}

export function crearAire(camara: Camara, ahora: () => number, quieto: () => boolean) {
  let hojas: Hoja[] = [],
    papelitos: Papelito[] = [];

  function pintarHoja(c: Lienzo, f: Hoja): void {
    const { cam, pr } = camara,
      u = limitar((ahora() - f.t0) / (f.sube ? LLEGA : SE_VA), 0, 1),
      h = f.sube ? f.h + (1 - u * u) * 210 : f.h + u * 260 + 4,
      k = cam.Z * camara.dpr();
    // The one that goes away is smaller, turns, and leaves to the right.
    const chica = f.sube ? 1 : 1 - u * 0.35,
      vuelca = f.sube ? 1 : chica * Math.cos(u * 2.2),
      corre = f.sube ? 0 : u * u * 340;
    const enElAire = (x: number, z: number) =>
        pr(f.x + (x - f.x) * chica + corre, f.z + (z - f.z) * vuelca, h),
      enElPiso = (x: number, z: number) => pr(x + (h - f.h) * 0.4, z, f.h);
    const forma = (P: typeof enElAire, dy = 0): void => {
      c.beginPath();
      for (const l of f.lineas) {
        l.forEach(([x, z], n) => {
          const [X, Y] = P(x, z);
          if (n) c.lineTo(X / cam.Z, Y / cam.Z + dy);
          else c.moveTo(X / cam.Z, Y / cam.Z + dy);
        });
        c.closePath();
      }
    };
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = f.sube ? 0.1 + 0.16 * u : 0.24 * (1 - u);
    c.fillStyle = SOMBRA;
    forma(enElPiso);
    c.fill();
    c.globalAlpha = f.sube ? 1 : limitar((1 - u) * 3, 0, 1);
    c.lineJoin = 'round';
    c.lineWidth = 3;
    c.strokeStyle = TINTA;
    forma(enElAire, 9);
    c.stroke();
    c.fillStyle = f.colores[2];
    c.fill();
    forma(enElAire);
    c.stroke();
    // Past its edge, what is seen is its back.
    c.fillStyle = vuelca < 0 ? '#f7ecd8' : f.colores[0];
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(255, 251, 232, .8)';
    c.stroke();
    c.globalAlpha = 1;
  }
  function pintarPapelito(c: Lienzo, q: Papelito): void {
    const [X, Y] = camara.pr(q.x, q.z, q.h),
      r = q.r * camara.cam.Z * 1.2,
      g = q.gira + q.t * 8,
      chato = Math.cos(q.t * 11 + q.gira),
      [cos, sen] = [Math.cos(g), Math.sin(g)];
    c.globalAlpha = limitar((PAPELITOS - q.t) * 4, 0, 1);
    c.fillStyle = q.color;
    c.beginPath();
    for (const [u, v] of [
      [-1, -0.7],
      [1, -0.5],
      [0.8, 0.8],
      [-0.9, 0.6],
    ])
      c.lineTo(X + (u * cos - v * chato * sen) * r, Y + (u * sen + v * chato * cos) * r);
    c.closePath();
    c.fill();
  }

  return {
    hay: () => hojas.length > 0 || papelitos.length > 0,
    /** A sheet is still on its way to the ground: until then, the ground is the one of before. */
    llegando: () => hojas.some((f) => f.sube && !f.llego),
    volar(
      trazo: Trazo,
      [x, z]: readonly [number, number],
      h: number,
      colores: Colores,
      alLlegar?: () => void,
    ): void {
      const sube = trazo.sube > 0,
        lineas = silueta(trazo);
      hojas.push({ sube, lineas, x, z, h, colores, alLlegar, t0: ahora(), llego: false });
    },
    soltar(x: number, z: number, h: number, colores: readonly string[], n = 12): void {
      if (quieto()) return;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * TAU,
          v = 50 + Math.random() * 110;
        papelitos.push({
          x: x + Math.cos(a) * 24,
          z: z + Math.sin(a) * 18,
          h,
          vx: Math.cos(a) * v,
          vz: Math.sin(a) * v * 0.6,
          vh: 120 + Math.random() * 130,
          t: 0,
          piso: h,
          gira: Math.random() * 9,
          color: colores[k % colores.length],
          r: 4 + Math.random() * 4,
        });
      }
    },
    /** The sheet that arrived stays in its place while the ground is painted with it. */
    avanzar(dt: number, haySuelo: boolean): void {
      for (const f of hojas) {
        if (f.llego || ahora() - f.t0 < (f.sube ? LLEGA : SE_VA)) continue;
        f.llego = true;
        f.alLlegar?.();
      }
      hojas = hojas.filter((f) => !f.llego || (f.sube && !haySuelo));
      for (const q of papelitos) {
        q.t += dt;
        q.vh -= 460 * dt;
        q.x += q.vx * dt;
        q.z += q.vz * dt;
        q.h = Math.max(q.piso, q.h + q.vh * dt);
        if (q.h > q.piso) continue;
        q.vx *= 0.8;
        q.vz *= 0.8;
      }
      papelitos = papelitos.filter((q) => q.t < PAPELITOS);
    },
    pintar(c: Lienzo): void {
      const dpr = camara.dpr();
      for (const f of hojas) pintarHoja(c, f);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const q of papelitos) pintarPapelito(c, q);
      c.globalAlpha = 1;
    },
    olvidar(): void {
      hojas = [];
    },
  };
}
