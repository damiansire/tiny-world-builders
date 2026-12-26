/* What everything that floats leaves on the water: foam around it, and a stain under what stands. */
import { TAU } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { MAR } from './colores';
import type { V3 } from './esfera';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

export type Flotar = ReturnType<typeof crearFlotar>;

export function crearFlotar({ P, ver, achate }: Camara, tiempos: Tiempos) {
  return {
    /** Foam at the front of something round of `r` pixels. `a` is how flat it looks. */
    faldon(c: Lienzo, [x, y]: readonly [number, number], r: number, a: number, ang = 0): void {
      const t = tiempos.t(),
        s = Math.sin(ang),
        k = Math.cos(ang);
      c.setTransform(k, s, -s, k, x, y);
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const w = (i / 48) * Math.PI,
          q = r * (1.02 + 0.035 * Math.sin(w * 11 + t * 3) + 0.02 * Math.sin(w * 19 - t * 2));
        c.lineTo(Math.cos(w) * q, Math.sin(w) * q * a);
      }
      for (let i = 48; i >= 0; i--) {
        const w = (i / 48) * Math.PI,
          q = r * (0.92 + 0.03 * Math.sin(w * 13 - t * 2.4));
        c.lineTo(Math.cos(w) * q, Math.sin(w) * q * a * 0.62 - r * 0.012);
      }
      c.closePath();
      c.fillStyle = MAR.espuma;
      c.fill();
    },
    mancha(c: Lienzo, p: V3, alto: number, r: number): void {
      ver(p, alto);
      const e = r * P.k;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = 'rgba(38, 34, 92, 0.25)';
      c.beginPath();
      c.ellipse(P.x + e * 0.2, P.y, e, e * achate(p) * 0.6, 0, 0, TAU);
      c.fill();
    },
  };
}
