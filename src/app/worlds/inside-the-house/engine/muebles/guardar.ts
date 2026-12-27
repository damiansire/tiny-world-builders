/* Where things are kept. */
import { azar } from '../../../../drawings/azar';
import { TINTA } from '../../../../drawings/pincel';
import { D } from '../casa';
import { TAMANOS } from '../catalogo';
import { MADERA } from '../colores';
import { elipse, hoja, linea, maceta, pintar, rect } from '../trazos';
import { type Pintores, frasco, globo, libros } from './piezas';

export const GUARDAR: Pintores = {
  estante(ctx, v, m) {
    const { w, d, h } = TAMANOS.estante,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2,
      z0 = m.z;
    v.caja(x0, x1, 0, h, z0, z0 + d, ['#5d3a30', MADERA[1], MADERA[2]], 2.4);
    for (let k = 0; k < 4; k++) {
      const y = 7 + k * 26;
      v.plano(m.x, y, z0 + 3, (c) => {
        c.fillStyle = 'rgba(30,10,30,.28)';
        c.fillRect(-w / 2 + 5, -23, w - 10, 7);
        const s = azar(m.id * 5.1 + k * 2.7);
        if (k === 1 || s > 0.8) {
          frasco(c, -24, 15, '#e0437f');
          frasco(c, -10, 11, '#f2ab41');
          frasco(c, 3, 16, '#6fc0cf');
          libros(c, m.id + k, 12, 32, 21);
        } else if (k === 2 && s > 0.35) {
          libros(c, m.id + k * 3, -32, -4, 21);
          c.save();
          c.translate(14, 0);
          c.scale(0.8, 0.8);
          globo(c, 6);
          c.restore();
        } else libros(c, m.id * 2 + k, -32, 33, 21);
      });
      v.caja(x0 + 3, x1 - 3, y - 4, y, z0 - 1, z0 + 5, MADERA, 1.7);
    }
    v.caja(x0 - 1, x0 + 5, 0, h, z0 - 1, z0 + 4, MADERA, 2);
    v.caja(x1 - 5, x1 + 1, 0, h, z0 - 1, z0 + 4, MADERA, 2);
    v.caja(x0 - 4, x1 + 4, h, h + 6, z0 - 3, z0 + d, MADERA, 2.2);
    v.plano(m.x - 20, h + 6, z0 + 8, (c) => {
      maceta(c, 15, 11, '#4aa894', '#7fcdb9');
      for (const [a, l] of [
        [-0.9, 15],
        [-0.3, 18],
        [0.3, 17],
        [0.9, 14],
      ])
        hoja(c, 0, -14, l, 5, a, '#5fae84', '#3f8f6d');
      for (const [x, l] of [
        [-9, 20],
        [8, 28],
      ]) {
        linea(c, '#3f8f6d', 2, [x * 0.6, -13], [x, -8], [x + 1, l - 8]);
        for (let k = 0; k < l / 7; k++)
          hoja(c, x + 0.6, -6 + k * 7, 8, 3.6, k % 2 ? 2.2 : -2.2, '#6fbf8d', '#3f8f6d');
      }
    });
    v.plano(m.x + 16, h + 6, z0 + 8, (c) => {
      rect(c, -15, -13, 26, 13, 2, '#d9a05e', 1.8);
      linea(c, '#8c563a', 2, [-2, -13], [-2, 0]);
    });
  },
  cofre(ctx, v, m) {
    const { w, d } = TAMANOS.cofre,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2;
    v.caja(x0, x1, 0, 24, m.z, m.z + d, MADERA, 2.3);
    v.caja(x0, x1, 24, 33, m.z, m.z + d, ['#c98a57', '#c98a57', '#96603f'], 2);
    v.caja(x0 + 1, x1 - 1, 33, 40, m.z + 6, m.z + d - 4, ['#d99c67', '#e8b580', '#96603f'], 1.8);
    v.plano(m.x, 0, m.z - 0.5, (c) => {
      for (const x of [-w / 2 + 3, w / 2 - 9]) {
        rect(c, x, -33, 6, 33, 1, '#4aa894', 1.6);
        for (const y of [-28, -18, -5]) elipse(c, x + 3, y, 1.2, 1.2, '#d5f0e5');
      }
      linea(c, TINTA, 1.8, [-w / 2, -24], [w / 2, -24]);
      rect(c, -7, -29, 14, 14, 3, '#f2c27a', 1.9);
      elipse(c, 0, -23.5, 2, 2, TINTA);
      linea(c, TINTA, 1.8, [0, -23], [0, -19]);
    });
  },
  repisa(ctx, v, m) {
    v.plano(m.x, m.y - 4, D - 2, (c) => {
      c.fillStyle = 'rgba(50,20,50,.3)';
      c.fillRect(-32, 18, 72, 8);
      libros(c, m.id, -32, -2, 22);
      frasco(c, 8, 17, '#e0437f');
      frasco(c, 22, 13, '#6fc0cf');
      for (const [x, l] of [
        [30, 18],
        [33, 12],
      ]) {
        linea(c, '#3f8f6d', 2, [x - 2, -2], [x, 4], [x + 1, 4 + l]);
        for (let n = 0; n < l / 6; n++)
          hoja(c, x + 0.6, 8 + n * 6, 8, 3.6, n % 2 ? 2.3 : -2.3, '#6fbf8d', '#3f8f6d');
      }
      rect(c, -36, 0, 72, 6, 2, MADERA[1], 2);
      for (const x of [-26, 24]) {
        c.beginPath();
        c.moveTo(x - 3, 6);
        c.lineTo(x + 3, 6);
        c.lineTo(x + 3, 17);
        c.closePath();
        pintar(c, MADERA[2], 1.7);
      }
    });
  },
};
