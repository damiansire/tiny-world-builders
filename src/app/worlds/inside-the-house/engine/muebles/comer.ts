/* The table, its chairs, and the stove. */
import { azar } from '../../../../drawings/azar';
import { TINTA } from '../../../../drawings/pincel';
import { D } from '../casa';
import { TAMANOS } from '../catalogo';
import { MADERA, OSCURA, TELAS } from '../colores';
import { elipse, estrella, florcita, forma, linea, pintar, rect, varilla } from '../trazos';
import { type Pintores, frasco, porAfuera } from './piezas';

export const COMER: Pintores = {
  mesa(ctx, v, m, e) {
    const { w, d } = TAMANOS.mesa,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2,
      tela = TELAS[e.estilo];
    for (const z of [m.z + d - 9, m.z + 3])
      porAfuera(
        [x0 + 5, x1 - 11].map((x) => ({
          c: x,
          f: () => v.caja(x, x + 6, 0, 36, z, z + 6, OSCURA, 1.8),
        })),
      );
    v.caja(x0, x1, 35, 42, m.z, m.z + d, MADERA);
    v.acostada(42.2, m.x - 15, m.x + 15, m.z, m.z + d, tela.fuerte, 1.4);
    v.plano(m.x, 0, m.z - 0.5, (c) => {
      forma(c, tela.fuerte, 1.8, [-15, -42], [15, -42], [15, -24], [0, -16], [-15, -24]);
      linea(c, tela.clara, 1.6, [-11, -27], [0, -21], [11, -27]);
      estrella(c, 0, -33, 5, '#ffe08a');
    });
    v.plano(m.x, 42, m.z + d * 0.55, (c) => {
      if (e.puesta) {
        for (const x of [-30, 30]) {
          elipse(c, x, -1.5, 11, 3.4, '#fffaf0', 1.5);
          elipse(c, x, -2.6, 6.4, 1.8, '#e8a34e');
        }
        rect(c, -11, -13, 22, 13, 6, '#c9694a', 1.8);
        elipse(c, 0, -13, 11, 3, '#ffd98c', 1.5);
        linea(c, '#8c563a', 2, [4, -14], [12, -22]);
      } else {
        rect(c, -5, -12, 10, 12, 3, '#7fcdb9', 1.6);
        linea(c, '#3f8f6d', 2, [0, -12], [-3, -24]);
        linea(c, '#3f8f6d', 2, [1, -12], [6, -21]);
        florcita(c, -4, -27, 3.6, '#f9b9cf');
        florcita(c, 7, -23, 3, '#fff6e6');
        rect(c, 20, -4, 17, 4, 1, '#8f7ac0', 1.3);
        rect(c, 22, -7.6, 14, 3.6, 1, '#f2ab41', 1.3);
      }
    });
  },
  silla(ctx, v, m, e) {
    const x0 = m.x - 14,
      x1 = m.x + 14,
      z0 = m.z,
      z1 = m.z + 26,
      g = e.giro,
      tela = TELAS[e.estilo];
    const respaldo = {
      der: () => v.caja(x0 - 1, x0 + 4, 24, 54, z0, z1, MADERA),
      izq: () => v.caja(x1 - 4, x1 + 1, 24, 54, z0, z1, MADERA),
      frente: () => {
        v.caja(x0, x1, 24, 54, z1 - 4, z1, MADERA);
        v.plano(m.x, 0, z1 - 4.5, (c) => {
          rect(c, -9, -49, 18, 16, 5, '#8f5938', 1.5);
          estrella(c, 0, -41, 5, '#ffe08a');
        });
      },
      espalda: () => {
        v.caja(x0, x1, 24, 54, z0, z0 + 4, MADERA);
        v.plano(m.x, 0, z0 - 0.5, (c) => {
          rect(c, -9, -49, 18, 16, 5, '#8f5938', 1.5);
          estrella(c, 0, -41, 5, '#ffe08a');
        });
      },
    }[g];
    for (const z of [z1 - 5, z0 + 1])
      porAfuera(
        [x0 + 1, x1 - 5].map((x) => ({
          c: x,
          f: () => v.caja(x, x + 4, 0, 22, z, z + 4, OSCURA, 1.5),
        })),
      );
    if (g === 'frente' || (g === 'der') === m.x < 0) respaldo();
    v.caja(x0, x1, 20, 25, z0, z1, MADERA, 1.9);
    v.caja(x0 + 3, x1 - 3, 25, 28, z0 + 2, z1 - 3, [tela.fuerte, tela.clara, tela.honda], 1.5);
    if (g === 'espalda' || (g !== 'frente' && (g === 'der') !== m.x < 0)) respaldo();
  },
  cocina(ctx, v, m, e) {
    const { w, d } = TAMANOS.cocina,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2,
      es = TELAS[e.estilo].esmalte;
    if (m.z > 62)
      v.plano(m.x, 0, D, (c) => {
        // Bricks on the wall behind, so the fire has a place of its own.
        c.save();
        c.beginPath();
        c.roundRect(-52, -112, 104, 114, [16, 16, 0, 0]);
        pintar(c, '#a88f8a');
        c.clip();
        for (let f = 0; f < 9; f++)
          for (let k = -1; k < 5; k++)
            rect(
              c,
              -52 + k * 26 + (f % 2) * 13,
              -14 - f * 13,
              24,
              11.4,
              2.4,
              ['#c9b0a2', '#d8c2b0', '#b99c94', '#cdb5a0'][
                Math.floor(azar(f * 7 + k * 3.3 + m.id) * 4)
              ],
              0,
            );
        c.restore();
        c.lineWidth = 2.6;
        c.strokeStyle = TINTA;
        c.beginPath();
        c.roundRect(-52, -112, 104, 114, [16, 16, 0, 0]);
        c.stroke();
        rect(c, -58, -92, 116, 7, 2, '#8c563a', 2);
        c.save();
        c.translate(0, -92);
        frasco(c, -44, 15, '#f2ab41');
        frasco(c, -30, 12, '#8fc48a');
        frasco(c, -16, 16, '#e0437f');
        c.restore();
        linea(c, TINTA, 1.4, [38, -85], [38, -76]);
        elipse(c, 38, -68, 8, 8, '#d98c52', 1.8);
        linea(c, TINTA, 1.4, [18, -85], [18, -74]);
        rect(c, 14, -74, 8, 14, 3, '#c9d3d8', 1.6);
      });
    for (const x of [x0 + 5, x1 - 11]) v.caja(x, x + 6, 0, 7, m.z + 2, m.z + 8, OSCURA, 1.6);
    v.caja(x0, x1, 6, 57, m.z, m.z + d, es, 2.4);
    v.caja(x0 - 3, x1 + 3, 57, 64, m.z - 3, m.z + d, ['#5a4a63', '#75627e', '#43364c'], 2.4);
    v.plano(m.x, 0, m.z - 0.5, (c) => {
      rect(c, -24, -38, 48, 27, 7, '#3b2a40', 2.2);
      for (const x of [-30, 30]) elipse(c, x, -48, 3.6, 3.6, '#f2c27a', 1.5);
      varilla(c, '#f2c27a', 2.4, 4.6, [-18, -46], [18, -46]);
      linea(c, 'rgba(255,255,255,.35)', 2.4, [-34, -52], [-34, -16]);
    });
    v.plano(m.x - 18, 64, m.z + 18, (c) => {
      rect(c, -16, -21, 32, 21, [3, 3, 8, 8], '#d98c52', 2.1);
      elipse(c, 0, -21, 16, 4.4, '#8a4a34', 1.8);
      elipse(c, 0, -20.4, 12.6, 3, '#f7c65e');
      linea(c, TINTA, 2.4, [-16, -14], [-21, -14]);
      linea(c, TINTA, 2.4, [16, -14], [21, -14]);
      linea(c, 'rgba(255,240,210,.7)', 2, [-11, -15], [-11, -6]);
    });
    v.plano(m.x + 22, 64, m.z + 12, (c) => {
      rect(c, -10, -14, 20, 14, 6, '#eef3f4', 1.8);
      linea(c, TINTA, 4, [9, -8], [16, -14]);
      c.beginPath();
      c.arc(0, -14, 7, Math.PI, 0);
      pintar(c, null, 1.9);
      elipse(c, 0, -15, 2, 2, '#e0437f', 1);
    });
  },
};
