/* The corners of every cell, projected once for each position of the camera: the grass and the pointer read them. */
import type { Camara } from './camara';
import { C, NU, NV, O, ondular } from './mapa';
import type { Relieve } from './relieve';

/** Corners in a row. */
export const W = NU + 1;
const TOTAL = W * (NV + 1);
export type Rejilla = ReturnType<typeof crearRejilla>;

export function crearRejilla({ cam, P, en }: Camara) {
  const campo = () => new Float32Array(TOTAL);
  const r = {
    /** At the level of the plain, in pixels. */
    x: campo(),
    y: campo(),
    /** What each unit of height moves it. */
    sx: campo(),
    sy: campo(),
    s: campo(),
    k: campo(),
    d: campo(),
  };
  const ru = campo(),
    rv = campo();
  let esquinas = '',
    clave = '';
  return {
    r,
    medir({ i0, j0 }: Relieve): void {
      const ventana = `${i0},${j0}`,
        ahora = `${ventana},${cam.ver}`;
      if (clave === ahora) return;
      clave = ahora;
      if (esquinas !== ventana) {
        esquinas = ventana;
        for (let j = 0, k = 0; j <= NV; j++)
          for (let i = 0; i <= NU; i++, k++) {
            ondular((i0 + i) * C, (j0 + j) * C);
            ru[k] = O.u;
            rv[k] = O.v;
          }
      }
      for (let k = 0; k < TOTAL; k++) {
        en(ru[k], rv[k], 0);
        r.x[k] = P.x;
        r.y[k] = P.y;
        r.sx[k] = P.n * P.s;
        r.sy[k] = -P.c * P.s;
        r.s[k] = P.s;
        r.k[k] = P.k;
        r.d[k] = P.d;
      }
    },
  };
}
/** The front left corner of a cell of the window. */
export const esquina = (k: number): number => ((k / NU) | 0) * W + (k % NU);
