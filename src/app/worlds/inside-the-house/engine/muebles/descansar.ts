/* Where to lie down and to sit. */
import type { Colores } from '../proyeccion';
import { MADERA, OSCURA, TELAS } from '../colores';
import { elipse, estrella, linea, pintar, rect } from '../trazos';
import { type Pintores, porAfuera } from './piezas';

export const DESCANSAR: Pintores = {
  cama(ctx, v, m, e) {
    const u = m.x > 0 ? -1 : 1,
      tela = TELAS[e.estilo],
      z0 = m.z,
      z1 = m.z + 56;
    type DeAlto = [y0: number, y1: number, z0: number, z1: number, colores: Colores];
    const caja = (a: number, b: number, ...r: DeAlto): void => {
      const p = m.x + u * a,
        q = m.x + u * b;
      v.caja(Math.min(p, q), Math.max(p, q), ...r);
    };
    const cabecera = () => {
      caja(-58, -50, 0, 58, z0, z1, MADERA);
      v.plano(m.x - u * 54, 0, z0, (c) => {
        elipse(c, 0, -60, 6, 6, '#f2c27a', 1.8);
      });
      v.plano(m.x - u * 54, 0, z1, (c) => {
        elipse(c, 0, -60, 6, 6, '#f2c27a', 1.8);
      });
    };
    const piecera = () => {
      caja(50, 58, 0, 36, z0, z1, MADERA);
      v.plano(m.x + u * 54, 0, z0, (c) => {
        elipse(c, 0, -38, 5.4, 5.4, '#f2c27a', 1.8);
      });
    };
    const medio = () => {
      caja(-50, 50, 8, 18, z0 + 2, z1, OSCURA);
      caja(-50, 50, 18, 30, z0 + 1, z1, ['#f3e8da', '#fffaf0', '#d8c6c0']);
      // The pillow, two of them deep.
      for (const z of [z1 - 16, z0 + 14])
        v.plano(m.x - u * 35, 30, z, (c) => {
          rect(c, -14, -13, 28, 13, 6, '#fffdf6', 1.8);
          linea(c, 'rgba(150,110,150,.4)', 1.6, [-8, -4], [6, -3]);
        });
      // The blanket: over the top, and down the front.
      const X = (a: number): number => m.x + u * a,
        y = 32;
      v.acostada(y, X(-14), X(50), z0, z1, tela.fuerte, 1.8);
      v.acostada(y, X(-14), X(-4), z0, z1, tela.clara, 1.4);
      for (const [a, z] of [
        [12, 0.3],
        [32, 0.3],
        [22, 0.68],
        [42, 0.68],
        [2, 0.68],
      ]) {
        const [x, yy] = v.P(X(a), y, z0 + 56 * z);
        ctx.save();
        ctx.translate(x, yy);
        ctx.scale(0.85, 0.4);
        estrella(ctx, 0, 0, 7, tela.clara);
        ctx.restore();
      }
      v.plano(m.x, 0, z0 - 0.5, (c) => {
        const a = u > 0 ? -14 : -50,
          b = u > 0 ? 50 : 14,
          n = 5,
          w = (b - a) / n;
        c.beginPath();
        c.moveTo(a, -32);
        c.lineTo(b, -32);
        c.lineTo(b, -11);
        for (let k = 0; k < n; k++) c.quadraticCurveTo(b - w * (k + 0.5), -3, b - w * (k + 1), -11);
        c.closePath();
        pintar(c, tela.fuerte);
        c.save();
        c.clip();
        c.fillStyle = 'rgba(70,15,70,.18)';
        c.fillRect(a, -32, b - a, 40);
        c.fillStyle = tela.clara;
        c.fillRect(u > 0 ? a : b - 10, -32, 10, 40);
        c.restore();
        pintar(c, null, 2);
        for (let k = 1; k < n; k++) linea(c, tela.honda, 1.6, [a + w * k, -13], [a + w * k, -22]);
        for (let k = 0; k < n - 1; k++)
          estrella(c, a + w * (k + 1.05) + (u < 0 ? -10 : 6), -24, 3.6, tela.clara);
      });
    };
    porAfuera([
      { c: m.x - u * 54, f: cabecera },
      { c: m.x, f: medio },
      { c: m.x + u * 54, f: piecera },
    ]);
  },
  sillon(ctx, v, m, e) {
    const tela = TELAS[e.estilo],
      z = m.z;
    v.plano(m.x, 0, z + 34, (c) => {
      rect(c, -27, -60, 54, 50, 15, tela.fuerte, 2.3);
      linea(c, tela.clara, 2, [-17, -53], [12, -53]);
      for (const [x, y] of [
        [-10, -40],
        [10, -40],
        [0, -30],
      ])
        elipse(c, x, y, 2, 2, tela.honda);
    });
    v.caja(m.x - 25, m.x + 25, 6, 24, z + 2, z + 38, [tela.honda, tela.clara, tela.honda], 2);
    v.plano(m.x, 0, z + 2, (c) => {
      rect(c, -23, -29, 46, 13, 6, tela.fuerte, 2);
      linea(c, tela.clara, 1.8, [-15, -26], [14, -26]);
    });
    for (const l of m.x > 0 ? [1, -1] : [-1, 1]) {
      v.caja(
        m.x + l * 27 - 6,
        m.x + l * 27 + 6,
        5,
        32,
        z,
        z + 36,
        [tela.fuerte, tela.clara, tela.honda],
        2,
      );
      v.plano(m.x + l * 27, 0, z - 0.5, (c) => {
        rect(c, -8, -38, 16, 33, 8, tela.fuerte, 2.2);
        elipse(c, 0, -30, 4.2, 4.2, tela.clara, 1.3);
      });
    }
    v.plano(m.x - 6, 26, z + 18, (c) => {
      c.rotate(-0.14);
      rect(c, -11, -19, 22, 19, 5, '#ffe0a0', 1.8);
      estrella(c, 0, -9.5, 5.5, tela.fuerte);
    });
  },
};
