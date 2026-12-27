/* The desk, the bench with its tools, and the clock. */
import { TAU, TINTA } from '../../../../drawings/pincel';
import { D } from '../casa';
import { TAMANOS } from '../catalogo';
import { MADERA, OSCURA } from '../colores';
import { elipse, forma, hoja, linea, pintar, rect, varilla } from '../trazos';
import { type Pintores, globo, porAfuera } from './piezas';

export const TRABAJAR: Pintores = {
  escritorio(ctx, v, m) {
    const { w, d } = TAMANOS.escritorio,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2;
    v.caja(x1 - 10, x1 - 4, 0, 40, m.z + d - 10, m.z + d - 4, OSCURA, 1.7);
    const cajonera = () => {
      v.caja(x0 + 3, x0 + 33, 0, 40, m.z + 2, m.z + d, MADERA);
      v.plano(x0 + 18, 0, m.z + 1.5, (c) => {
        for (const y of [-37, -24.5, -12]) {
          rect(c, -12, y, 24, 10.5, 2, '#d3955f', 1.5);
          elipse(c, 0, y + 5.2, 1.9, 1.9, '#ffe08a', 1);
        }
      });
    };
    cajonera();
    v.caja(x1 - 10, x1 - 4, 0, 40, m.z + 2, m.z + 8, OSCURA, 1.7);
    v.caja(x0 - 2, x1 + 2, 40, 46, m.z - 1, m.z + d, MADERA);
    const hojaDe = (x: number, z: number, g: number, color: string): void =>
      v.cara(
        [
          [x, 46.3, z],
          [x + 20, 46.3, z + g],
          [x + 21, 46.3, z + 16 + g],
          [x + 2, 46.3, z + 15],
        ],
        color,
        1.2,
      );
    hojaDe(m.x - 16, m.z + 6, 3, '#fff6e2');
    hojaDe(m.x - 2, m.z + 5, -2, '#fffdf4');
    for (let k = 0; k < 3; k++)
      v.raya(
        [m.x + 2, 46.5, m.z + 8 + k * 3.6],
        [m.x + 14, 46.5, m.z + 7.5 + k * 3.6],
        '#8f7ac0',
        0.9,
      );
    v.plano(m.x, 46, m.z + 26, (c) => {
      globo(c, -32);
      rect(c, 22, -8, 10, 8, 2, '#4b3a78', 1.5);
      c.save();
      c.translate(27, -8);
      c.rotate(0.35);
      hoja(c, 0, 0, 24, 4, 0, '#fff6e6', '#cbb7d6');
      c.restore();
      rect(c, -14, -4.5, 20, 4.5, 1, '#e0437f', 1.3);
      rect(c, -12, -9, 17, 4.5, 1, '#4aa894', 1.3);
    });
  },
  banco(ctx, v, m) {
    const { w, d } = TAMANOS.banco,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2;
    if (m.z > 62)
      v.plano(m.x, 0, D, (c) => {
        rect(c, -58, -126, 116, 56, 4, '#d8b488', 2.2);
        for (let i = 0; i < 11; i++)
          for (let k = 0; k < 5; k++)
            elipse(c, -50 + i * 10, -119 + k * 10.5, 0.9, 0.9, 'rgba(90,50,50,.5)');
        varilla(c, '#c98a57', 3.2, 6, [-42, -114], [-42, -84]);
        rect(c, -51, -118, 18, 9, 2, '#8a93a8', 1.8);
        linea(c, TINTA, 7, [-19, -112], [-19, -84]);
        linea(c, '#c9d3d8', 3.8, [-19, -110], [-19, -84]);
        elipse(c, -19, -114, 6.5, 6.5, '#c9d3d8', 1.8);
        elipse(c, -19, -117, 3, 3.6, '#d8b488', 1.3);
        forma(c, '#dfe7ea', 1.8, [0, -112], [30, -106], [30, -100], [0, -96]);
        rect(c, 28, -111, 12, 17, 4, '#e0873f', 1.8);
        c.beginPath();
        c.arc(48, -98, 7, 0, TAU);
        pintar(c, null, 5);
        c.strokeStyle = '#4aa894';
        c.lineWidth = 2.2;
        c.stroke();
      });
    for (const z of [m.z + d - 10, m.z + 2])
      porAfuera(
        [x0 + 5, x1 - 15].map((x) => ({
          c: x,
          f: () => v.caja(x, x + 10, 0, 38, z, z + 8, OSCURA, 2),
        })),
      );
    v.caja(x0 + 10, x1 - 10, 9, 13, m.z + 5, m.z + d - 4, MADERA, 1.7);
    v.plano(m.x, 13, m.z + 14, (c) => {
      rect(c, -36, -16, 26, 16, 2, '#4aa894', 1.8);
      linea(c, '#d5f0e5', 1.8, [-28, -8], [-18, -8]);
      rect(c, 4, -12, 30, 12, 2, '#d9a05e', 1.8);
      elipse(c, 12, -13, 4, 4, '#c9d3d8', 1.5);
      elipse(c, 22, -14, 5, 5, '#f2ab41', 1.5);
    });
    v.caja(x0, x1, 38, 46, m.z, m.z + d, MADERA, 2.3);
    v.plano(m.x, 46, m.z + 16, (c) => {
      rect(c, -50, -10, 24, 10, 2, '#8a93a8', 1.8);
      rect(c, -46, -17, 6, 8, 1, '#a9b2c4', 1.6);
      rect(c, -35, -17, 6, 8, 1, '#a9b2c4', 1.6);
      linea(c, TINTA, 2.4, [-26, -5], [-19, -5]);
      // A small ship on the bench, half built.
      c.save();
      c.translate(6, 0);
      c.beginPath();
      c.moveTo(0, -31);
      c.bezierCurveTo(12, -24, 12, -8, 8, 0);
      c.lineTo(-8, 0);
      c.bezierCurveTo(-12, -8, -12, -24, 0, -31);
      pintar(c, '#e8d8c4', 1.9);
      elipse(c, 0, -17, 5, 5, '#8fd6e2', 1.6);
      linea(c, TINTA, 1.2, [-9.5, -9], [9.5, -9]);
      forma(c, '#e0437f', 1.6, [8, -8], [15, 0], [8, 0]);
      c.restore();
      varilla(c, '#e0873f', 3, 5.4, [28, -2.5], [44, -2.5]);
      rect(c, 42, -6.5, 7, 8, 1.5, '#8a93a8', 1.5);
    });
  },
  reloj(ctx, v, m) {
    const { w, d } = TAMANOS.reloj,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2;
    v.caja(x0 - 2, x1 + 2, 0, 12, m.z - 2, m.z + d, OSCURA);
    v.caja(x0 + 2, x1 - 2, 12, 78, m.z, m.z + d, MADERA);
    v.caja(x0, x1, 78, 108, m.z - 2, m.z + d, OSCURA);
    v.plano(m.x, 0, m.z - 2.5, (c) => {
      forma(c, '#b57a52', 2.2, [-20, -108], [0, -124], [20, -108]);
      elipse(c, 0, -113.5, 2.6, 2.6, '#ffe08a', 1.3);
      elipse(c, 0, -93, 11.5, 11.5, '#fff6e2', 2);
      for (let k = 0; k < 12; k++)
        elipse(c, Math.cos(k * 0.5236) * 8.8, -93 + Math.sin(k * 0.5236) * 8.8, 0.8, 0.8, TINTA);
      linea(c, TINTA, 1.9, [0, -93], [-4, -97]);
      linea(c, TINTA, 1.5, [0, -93], [3, -100]);
      rect(c, -9, -72, 18, 52, 8, '#4a2f3c', 1.9);
    });
  },
};
