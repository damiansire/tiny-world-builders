/* The lamps. The light that they give is painted over the whole room, in `cuarto/luz.ts`. */
import { TINTA } from '../../../../drawings/pincel';
import { D } from '../casa';
import { TAMANOS } from '../catalogo';
import { TELAS } from '../colores';
import { conDibujo, elipse, forma, linea, pintar, rect, varilla } from '../trazos';
import type { Pintores } from './piezas';

export const LUCES: Pintores = {
  colgante(ctx, v, m, e) {
    const Z = m.z + 14,
      tela = TELAS[e.estilo];
    v.raya([m.x, e.cielo, Z], [m.x, 118, Z], TINTA, 2.4);
    v.plano(m.x, 118, Z, (c) => {
      rect(c, -4, -9, 8, 8, 2, '#8c563a', 1.7);
      elipse(c, 0, 14, 8, 7, '#fff3c4', 1.5);
      const pantalla = (): void => {
        c.beginPath();
        c.moveTo(-5, -4);
        c.bezierCurveTo(-9, 2, -21, 6, -22, 15);
        c.quadraticCurveTo(0, 20, 22, 15);
        c.bezierCurveTo(21, 6, 9, 2, 5, -4);
        c.closePath();
      };
      conDibujo(c, pantalla, tela.esmalte[0], 2.2, () =>
        elipse(c, -9, 5, 5, 11, 'rgba(255,248,220,.4)', 0, 0.5),
      );
      c.beginPath();
      c.ellipse(0, 15.5, 21, 3.4, 0, 0, Math.PI);
      pintar(c, '#ffe9a6');
    });
  },
  pie(ctx, v, m, e) {
    const tela = TELAS[e.estilo];
    v.plano(m.x, 0, m.z + 14, (c) => {
      elipse(c, 0, -2, 12, 4.4, '#8c563a', 2);
      varilla(c, '#d9a05e', 2.6, 5, [0, -4], [0, -78]);
      forma(c, '#ffe6a6', 2.2, [-10, -104], [10, -104], [17, -76], [-17, -76]);
      linea(c, tela.fuerte, 3, [-15.5, -79.5], [15.5, -79.5]);
      linea(c, tela.fuerte, 2.4, [-9.5, -101], [9.5, -101]);
      linea(c, '#f2c27a', 1.5, [-4, -99], [-7, -83]);
      linea(c, '#f2c27a', 1.5, [4, -99], [7, -83]);
      linea(c, TINTA, 1.4, [8, -76], [8, -66]);
      elipse(c, 8, -65, 1.9, 1.9, '#e0437f', 1);
    });
  },
  farol(ctx, v, m) {
    v.plano(m.x, m.y, D - 10, (c) => {
      linea(c, TINTA, 4.6, [-1, -20], [-1, -12]);
      rect(c, -8, -23, 14, 5, 2, '#7a4f38', 1.7);
      forma(c, '#8c563a', 1.9, [-10, -10], [0, -17], [10, -10]);
      rect(c, -8, -10, 16, 20, 2, '#ffdf8e', 1.9);
      elipse(c, 0, 2, 3.4, 5.4, '#fff8df');
      linea(c, '#8c563a', 1.7, [-3.5, -9], [-3.5, 9]);
      linea(c, '#8c563a', 1.7, [3.5, -9], [3.5, 9]);
      rect(c, -10, 10, 20, 5, 2, '#8c563a', 1.8);
    });
  },
  guirnalda(ctx, v, m) {
    v.plano(m.x, m.y, D - 4, (c) => {
      const n = 5,
        w = TAMANOS.guirnalda.w / n;
      c.beginPath();
      c.moveTo(-w * 2.5, -8);
      for (let k = 0; k < n; k++)
        c.quadraticCurveTo(-w * 2.5 + w * (k + 0.5), 20, -w * 2.5 + w * (k + 1), -8);
      c.strokeStyle = '#4a2f3c';
      c.lineWidth = 2;
      c.stroke();
      for (let k = 0; k <= n; k++) elipse(c, -w * 2.5 + w * k, -8, 2.2, 2.2, '#8c563a', 1);
      for (let k = 0; k < n; k++)
        [0.2, 0.5, 0.8].forEach((t, i) => {
          const x = -w * 2.5 + w * (k + t),
            y = -8 + 56 * t * (1 - t);
          rect(c, x - 1.8, y - 1, 3.6, 4, 1, '#4a2f3c', 0);
          elipse(c, x, y + 7, 4.2, 5.2, ['#ffe39a', '#ffc3a0', '#fff1c9'][(k + i) % 3], 1.3);
        });
    });
  },
};
