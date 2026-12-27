/* A plant flowers when it has the light of a window: without it, its leaves hang. */
import { TINTA } from '../../../../drawings/pincel';
import { elipse, florcita, hoja, linea, maceta, pintar, varilla } from '../trazos';
import type { Pintores } from './piezas';

export const PLANTAS: Pintores = {
  planta(ctx, v, m, e) {
    const s = m.id % 3,
      vive = e.flor,
      verde = vive ? ['#5fb37f', '#4a9c72', '#86cc93'] : ['#6fa886', '#5b9478', '#86b890'],
      cae = vive ? 1 : 1.5,
      nervio = '#3c7a5e';
    v.plano(m.x, 0, m.z + 14, (c) => {
      const alto = vive ? 1 : 0.8;
      if (s === 0)
        for (const [a, l, w, n] of [
          [-1.05, 34, 10, 1],
          [1.05, 33, 10, 1],
          [-0.6, 44, 11, 0],
          [0.62, 43, 11, 0],
          [-0.18, 50, 11, 2],
          [0.24, 46, 10, 2],
        ])
          hoja(c, 0, -22, l * alto, w, a * cae, verde[n], nervio);
      else if (s === 1) {
        varilla(c, '#9a6a48', 3, 5.6, [0, -20], [2, -46 * alto]);
        for (const [a, l, n] of [
          [-1.7, 26, 1],
          [1.75, 26, 1],
          [-1.1, 30, 0],
          [1.1, 30, 0],
          [-0.4, 30, 2],
          [0.45, 29, 2],
        ])
          hoja(c, 2, -44 * alto, l, 7, a * cae * 0.86, verde[n], nervio);
      } else {
        for (const [x, y, r, n] of [
          [-12, -30, 12, 1],
          [12, -31, 12, 1],
          [0, -38, 14, 0],
          [-5, -48 * alto, 10, 2],
          [8, -45 * alto, 9, 2],
        ])
          elipse(c, x, y, r, r * 0.92, verde[n], 1.8);
      }
      if (vive)
        for (const [x, y, r, k] of [
          [-17, -46, 4.2, 0],
          [15, -53, 4.6, 1],
          [-2, -66, 4.4, 0],
          [20, -34, 3.6, 0],
          [-9, -33, 3.4, 1],
        ])
          florcita(c, x, y, r, k ? '#fff3df' : '#f58ab3');
      maceta(
        c,
        28,
        20,
        s === 1 ? '#e0873f' : s ? '#8f7ac0' : '#d9764f',
        s === 1 ? '#f4b26c' : s ? '#b9a8e0' : '#eb9a72',
      );
    });
  },
  helecho(ctx, v, m, e) {
    const Z = m.z + 14,
      k = m.id % 3;
    v.raya([m.x, e.cielo, Z], [m.x, 128, Z], TINTA, 2.2);
    v.plano(m.x, 128, Z, (c) => {
      linea(c, '#c9a37a', 1.6, [0, -8], [-13, 8]);
      linea(c, '#c9a37a', 1.6, [0, -8], [13, 8]);
      linea(c, '#c9a37a', 1.6, [0, -8], [0, 8]);
      for (const [x, l] of [
        [-15, 30],
        [-7, 44],
        [8, 38],
        [16, 24],
      ]) {
        linea(c, '#3f8f6d', 2, [x * 0.4, 8], [x, 14], [x + 1, 8 + l]);
        for (let n = 0; n < l / 7; n++)
          hoja(
            c,
            x + 0.6,
            14 + n * 7,
            9.5,
            4.2,
            n % 2 ? 2.3 : -2.3,
            n % 3 ? '#6fbf8d' : '#8ccf9a',
            '#3f8f6d',
          );
      }
      for (const [a, l] of [
        [-1.3, 19],
        [-0.7, 22],
        [0, 20],
        [0.7, 22],
        [1.3, 19],
      ])
        hoja(c, 0, 10, l, 6, a, '#5fae84', '#3c7a5e');
      c.beginPath();
      c.moveTo(-15, 7);
      c.quadraticCurveTo(-13, 25, 0, 25);
      c.quadraticCurveTo(13, 25, 15, 7);
      c.closePath();
      pintar(c, ['#e0873f', '#8f7ac0', '#d9764f'][k], 2);
      linea(c, 'rgba(255,240,214,.7)', 2, [-11, 12], [11, 12]);
    });
  },
};
