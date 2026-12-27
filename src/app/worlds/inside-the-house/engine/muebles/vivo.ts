/* What moves in a piece, over the painted room: the fire, the steam, the pendulum. */
import { TINTA } from '../../../../drawings/pincel';
import type { Pincel } from '../proyeccion';
import type { Cosa, Mueble } from '../tipos';
import { elipse, linea, pintar, vapor } from '../trazos';

export const VIVO: Partial<Record<Mueble, (v: Pincel, m: Cosa, t: number) => void>> = {
  cocina(v, m, t) {
    v.plano(m.x, 0, m.z - 0.5, (c) => {
      c.save();
      c.beginPath();
      c.roundRect(-22.5, -36.5, 45, 24, 6);
      c.clip();
      c.fillStyle = '#7c2f2c';
      c.fillRect(-24, -40, 48, 32);
      for (const [color, alto, n] of [
        ['#f0762f', 21, 5],
        ['#ffc04d', 14, 4],
        ['#fff0b8', 7, 3],
      ] as const)
        for (let k = 0; k < n; k++) {
          const x = -18 + (36 * (k + 0.5)) / n,
            h = alto * (0.75 + 0.25 * Math.sin(t * (7 + k) + k * 2.3 + n));
          c.beginPath();
          c.moveTo(x - 7, -12);
          c.quadraticCurveTo(x - 7, -12 - h * 0.6, x + Math.sin(t * 5 + k) * 2.5, -12 - h);
          c.quadraticCurveTo(x + 7, -12 - h * 0.6, x + 7, -12);
          pintar(c, color);
        }
      c.restore();
      linea(c, TINTA, 2, [-8, -36], [-8, -13]);
      linea(c, TINTA, 2, [8, -36], [8, -13]);
    });
    v.plano(m.x - 18, 64, m.z + 18, (c) => vapor(c, 0, -24, t, m.id));
  },
  reloj(v, m, t) {
    v.plano(m.x, 0, m.z - 2.5, (c) => {
      c.save();
      c.translate(0, -68);
      c.rotate(Math.sin(t * 3.1416) * 0.13);
      linea(c, '#f2c27a', 1.6, [0, 0], [0, 34]);
      elipse(c, 0, 37, 5, 5, '#ffd45e', 1.4);
      c.restore();
    });
  },
};
