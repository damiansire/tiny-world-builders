/* What bends the grass: the gusts, whoever steps on it, and the rings that go out from a touch. */
import { escalon } from '../../../../drawings/pincel';
import { mez, ruido } from '../numeros';
import { CP, G, N, O, lejos, porCerca } from '../suelo';
import { COLUMNAS, FILAS, H_CELDA, W_CELDA, columnaDe, filaDe } from './prado';

/** The air at one moment. When the world is still, nothing blows. */
export interface Aire {
  readonly t: number;
  /** How strong the wind is there, from 0 to 1. */
  sopla(x: number, y: number): number;
}
/** Big soft patches that travel over the field. */
const rafaga = (x: number, y: number, t: number): number =>
  escalon(0.58, 0.88, ruido((x - t * 165 + y * 0.4) / 390, (y - t * 26) / 210, 6));
export const aireDe = (t: number, quieto: boolean): Aire =>
  quieto ? { t: 0, sopla: () => 0 } : { t, sopla: (x, y) => rafaga(x, y, t) };

/** How long the grass takes to stand up. */
const SE_LEVANTA = 2.6;
export type Pisadas = ReturnType<typeof crearPisadas>;
/** How bent the grass is where somebody passed, on the grid of the ground. */
export function crearPisadas() {
  const aX = new Float32Array(N * N),
    aY = new Float32Array(N * N),
    dobladas = new Set<number>(),
    /** Whether a cell of the meadow has some. */
    celdas = new Uint8Array(COLUMNAS * FILAS);
  return {
    aX,
    aY,
    celdas,
    hay: () => dobladas.size > 0,
    /** The grass falls away from the foot, and to where it goes. */
    pisar(x: number, y: number, radio: number, fuerza: number, vx = 0, vy = 0): void {
      porCerca(x, y, radio, (k, d) => {
        const cerca = fuerza * (1 - (d / radio) ** 2);
        if (Math.hypot(aX[k], aY[k]) < cerca) {
          const uno = d > 1 ? 1 / d : 0,
            u = (O + (k % N) * G - x) * uno + vx,
            v = ((O + Math.floor(k / N) * G - y) / CP) * uno + vy,
            largo = Math.hypot(u, v) || 1;
          aX[k] = mez(aX[k], (u / largo) * cerca, 0.55);
          aY[k] = mez(aY[k], (v / largo) * cerca, 0.55);
        }
        dobladas.add(k);
      });
    },
    levantar(dt: number): void {
      const queda = Math.exp(-dt / SE_LEVANTA);
      celdas.fill(0);
      for (const k of dobladas) {
        const x = O + (k % N) * G,
          y = O + Math.floor(k / N) * G;
        // The tufts that look at this sample are the ones that are half a step from it.
        for (const sx of [-0.5, 0.5])
          for (const sy of [-0.5, 0.5]) {
            const c = columnaDe(x + sx * G),
              f = filaDe(y + sy * G);
            // After the last column comes the next row, that is at the other side of the garden.
            if (c >= 0 && c < COLUMNAS && f >= 0 && f < FILAS) celdas[f * COLUMNAS + c] = 1;
          }
        aX[k] *= queda;
        aY[k] *= queda;
        if (Math.abs(aX[k]) + Math.abs(aY[k]) > 0.05) continue;
        aX[k] = aY[k] = 0;
        dobladas.delete(k);
      }
    },
  };
}

export interface Onda {
  readonly x: number;
  readonly y: number;
  readonly hasta: number;
  r: number;
  fuerza: number;
}
/** How wide a ring is, and how fast it grows. */
const GROSOR = 62,
  VELOCIDAD = 330;
export type Ondas = ReturnType<typeof crearOndas>;
export function crearOndas() {
  let lista: Onda[] = [];
  return {
    hay: () => lista.length > 0,
    lista: (): readonly Onda[] => lista,
    echar(x: number, y: number, desde: number, hasta: number): void {
      lista.push({ x, y, r: desde, hasta, fuerza: 1 });
    },
    avanzar(dt: number): void {
      for (const o of lista) {
        o.r += dt * VELOCIDAD;
        o.fuerza = 0.95 * (1 - o.r / o.hasta);
      }
      lista = lista.filter((o) => o.r < o.hasta);
    },
  };
}
/** From the middle of a cell to its corner. */
const MEDIA_CELDA = lejos(0, 0, W_CELDA / 2, H_CELDA / 2);
/** Whether a ring pushes something of the cell that has its middle there. */
export const llegaA = (o: Onda, x: number, y: number): boolean =>
  Math.abs(lejos(x, y, o.x, o.y) - o.r) < GROSOR + MEDIA_CELDA;
/** How much a ring pushes what is `d` away from its middle. */
export const empuje = (o: Onda, d: number): number =>
  Math.max(0, 1 - Math.abs(d - o.r) / GROSOR) * o.fuerza;
