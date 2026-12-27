/* What is only nice to have. */
import { azar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import { D } from '../casa';
import { TAMANOS } from '../catalogo';
import { TELAS, type Telas } from '../colores';
import type { Pincel } from '../proyeccion';
import type { Cosa, Lienzo, Punto3 } from '../tipos';
import { elipse, estrella, forma, rect } from '../trazos';
import type { Pintores } from './piezas';

/** The one of the mushroom: rings, and spots on it. */
function redonda(ctx: Lienzo, v: Pincel, m: Cosa, tela: Telas): void {
  const { w, d } = TAMANOS.alfombra;
  const aro = (k: number, color: string, tinta = 0): void => {
    const pts = Array.from({ length: 48 }, (_, i): Punto3 => [
      m.x + (Math.cos((i / 48) * TAU) * w * k) / 2,
      0,
      m.z + d / 2 + (Math.sin((i / 48) * TAU) * d * k) / 2,
    ]);
    v.cara(pts, color, tinta);
  };
  aro(1, tela.honda, 2.2);
  aro(0.92, tela.fuerte);
  aro(0.74, tela.clara);
  aro(0.67, tela.fuerte);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.8976 + 0.3,
      [x, y] = v.P(m.x + Math.cos(a) * w * 0.21, 0, m.z + d / 2 + Math.sin(a) * d * 0.21);
    elipse(ctx, x, y, 7, 2.8, '#fff1dc');
  }
  const [x, y] = v.P(m.x, 0, m.z + d / 2);
  elipse(ctx, x, y, 11, 4.4, '#fff1dc');
}

export const ADORNOS: Pintores = {
  alfombra(ctx, v, m, e) {
    const { w, d } = TAMANOS.alfombra,
      x0 = m.x - w / 2,
      x1 = m.x + w / 2,
      z0 = m.z,
      z1 = m.z + d,
      tela = TELAS[e.estilo];
    if (e.estilo === 'hongo') return redonda(ctx, v, m, tela);
    /** The rug, `gx` and `gz` in from its edges. */
    const adentro = (gx: number, gz: number, color: string | null, tinta: number): void =>
      v.acostada(0, x0 + gx, x1 - gx, z0 + gz, z1 - gz, color, tinta);
    for (let k = 0; k <= 13; k++) {
      const z = z0 + 2 + (k / 13) * (d - 4);
      v.raya([x0 - 7, 0, z], [x0, 0, z], '#f6e2bd', 1.8);
      v.raya([x1, 0, z], [x1 + 7, 0, z], '#f6e2bd', 1.8);
    }
    adentro(0, 0, tela.honda, 2.2);
    adentro(6, 4, tela.fuerte, 0);
    for (const z of [z0 + 8, z1 - 8]) v.raya([x0 + 12, 0, z], [x1 - 12, 0, z], '#ffe0a0', 1.6);
    for (const x of [x0 + 12, x1 - 12]) v.raya([x, 0, z0 + 8], [x, 0, z1 - 8], '#ffe0a0', 1.6);
    if (e.estilo === 'taller')
      for (let k = 1; k < 6; k++) {
        const x = x0 + 12 + (k / 6) * (w - 24);
        v.acostada(0, x - 5, x + 5, z0 + 8, z1 - 8, k % 2 ? tela.clara : tela.honda, 0);
      }
    else {
      const zc = z0 + d / 2;
      const rombo = (ancho: number, gz: number, color: string): void =>
        v.cara(
          [
            [m.x - ancho, 0, zc],
            [m.x, 0, z0 + gz],
            [m.x + ancho, 0, zc],
            [m.x, 0, z1 - gz],
          ],
          color,
          0,
        );
      rombo(50, 13, tela.honda);
      rombo(38, 20, '#ffd98c');
      rombo(32, 24, tela.fuerte);
      for (const [x, z] of [
        [-58, 17],
        [58, 17],
        [-58, d - 17],
        [58, d - 17],
        [0, d / 2],
      ]) {
        const [a, b] = v.P(m.x + x, 0, z0 + z);
        ctx.save();
        ctx.translate(a, b);
        ctx.scale(1, 0.42);
        estrella(ctx, 0, 0, x ? 9 : 13, '#ffe0a0');
        ctx.restore();
      }
    }
  },
  cuadro(ctx, v, m) {
    v.plano(m.x, m.y, D - 2, (c) => {
      c.fillStyle = 'rgba(50,20,50,.28)';
      c.fillRect(-20, -15, 48, 40);
      rect(c, -23, -19, 46, 38, 3, '#d79a52', 2.2);
      rect(c, -18, -14, 36, 28, 1, '#33306b', 1.4);
      c.save();
      c.beginPath();
      c.rect(-17.5, -13.5, 35, 27);
      c.clip();
      const s = m.id % 4;
      if (s === 0) {
        elipse(c, 0, 0, 8, 8, '#f2ab41');
        c.strokeStyle = '#f9b9cf';
        c.lineWidth = 2.2;
        c.beginPath();
        c.ellipse(0, 0, 15, 4, -0.3, 0, TAU);
        c.stroke();
      } else if (s === 1) {
        c.fillStyle = '#f6a07a';
        c.fillRect(-18, -14, 36, 28);
        elipse(c, 6, 2, 6, 6, '#ffe6a8');
        elipse(c, -8, 18, 20, 12, '#4a9c72');
        elipse(c, 14, 20, 16, 11, '#6fbf8d');
      } else if (s === 2) {
        forma(c, '#f637a8', 0, [-11, 0], [-5, -8], [5, -8], [11, 0], [0, 11]);
        forma(c, '#ff8fcb', 0, [-5, -8], [5, -8], [0, 11]);
      } else {
        c.fillStyle = '#cfe9e2';
        c.fillRect(-18, -14, 36, 28);
        rect(c, -10, -4, 20, 12, 6, '#d99a4a', 1.4);
        elipse(c, -6, -2, 4, 3.4, '#e8f7fb', 1.2);
      }
      for (let k = 0; k < 7; k++)
        if (s % 2 === 0)
          elipse(c, azar(k + m.id) * 34 - 17, azar(k * 3 + m.id) * 26 - 13, 0.8, 0.8, '#fff');
      c.restore();
    });
  },
};
