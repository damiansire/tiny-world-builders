/* The front of the roof, that opens upwards like a lid. */
import { TINTA } from '../../../../drawings/pincel';
import { altoDe, altoTecho, siluetaTecho } from '../casa';
import { PAREDES } from '../colores';
import type { Casa, Estilo, Lienzo, Punto } from '../tipos';
import { conDibujo, elipse, linea, pintar, rect, traza } from '../trazos';

export function pintarTapa(ctx: Lienzo, casa: Casa): void {
  const y0 = -altoDe(casa);
  TAPA[casa.estilo](
    ctx,
    casa,
    siluetaTecho(casa).map(([x, y]): Punto => [x, y0 - y + (y <= 0 ? 6 : 0)]),
  );
}
/** The other side of it is of plain wood, with the same shape. */
export function pintarTapaPorDentro(ctx: Lienzo, casa: Casa): void {
  const y0 = -altoDe(casa);
  pintarTapa(ctx, casa);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#7a4a3c';
  ctx.fillRect(-1200, -1600, 2400, 1700);
  for (let x = -900; x < 900; x += 58) {
    ctx.fillStyle = '#5d3632';
    ctx.fillRect(x, -1600, 9, 1700);
  }
  ctx.fillStyle = '#c98d5f';
  ctx.fillRect(-1200, y0 - 12, 2400, 60);
  ctx.globalCompositeOperation = 'source-over';
}
/** `p` is the outline of the roof, on the picture. */
type Tapa = (ctx: Lienzo, casa: Casa, p: readonly Punto[]) => void;
const TAPA: Readonly<Record<Estilo, Tapa>> = {
  gema(ctx, casa, p) {
    const c = PAREDES.gema,
      y0 = -altoDe(casa),
      T = altoTecho(casa);
    const [a, b, f, g, h, i] = p,
      q: Punto = [f[0] * 0.75, a[1]],
      r: Punto = [g[0] * 0.55, a[1]];
    [
      [a, b, q],
      [b, f, q],
      [f, g, r, q],
      [g, h, r],
      [h, i, r],
    ].forEach((cara, k) => {
      traza(ctx, cara);
      pintar(ctx, c.corteTecho[k]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = c.corteTecho[k];
      ctx.stroke();
    });
    traza(ctx, [f, [f[0] + 42, f[1]], [q[0] + 30, q[1]], q]);
    pintar(ctx, 'rgba(255,255,255,.2)');
    linea(ctx, 'rgba(255,225,245,.8)', 4, [f[0] + 8, f[1] + 6], [g[0] - 60, g[1] + 6]);
    linea(ctx, 'rgba(255,225,245,.55)', 3.4, [b[0] + 8, b[1] - 1], [f[0] - 6, f[1] + 11]);
    ctx.save();
    traza(ctx, p);
    ctx.clip();
    ctx.fillStyle = 'rgba(70,0,80,.16)';
    ctx.fillRect(a[0], y0 - 12, 2 * i[0], 20);
    ctx.restore();
    traza(ctx, p);
    pintar(ctx, null, 3.2);
    // A small round window up in the roof.
    const y = y0 - T / 2;
    elipse(ctx, 0, y, 30, 30, '#fff8ea', 2.8);
    elipse(ctx, 0, y, 22, 22, '#ffd96a', 2.4);
    linea(ctx, TINTA, 2.6, [0, y - 22], [0, y + 22]);
    linea(ctx, TINTA, 2.6, [-22, y], [22, y]);
  },
  hongo(ctx, casa, p) {
    const y0 = -altoDe(casa),
      T = altoTecho(casa),
      rx = -p[0][0];
    const sombrero = (): void => {
      traza(ctx, p, false);
      ctx.quadraticCurveTo(0, y0 + 44, ...p[0]);
      ctx.closePath();
    };
    conDibujo(ctx, sombrero, PAREDES.hongo.corteTecho[0], 3.2, () => {
      elipse(ctx, -rx * 0.3, y0 - T * 0.72, rx * 0.62, T * 0.34, '#e9805c', 0, -0.2);
      elipse(ctx, 0, y0 + 26, rx, 30, 'rgba(110,20,60,.28)');
      for (const [x, y, r] of [
        [-0.62, 0.26, 23],
        [-0.2, 0.7, 31],
        [0.34, 0.5, 26],
        [0.7, 0.2, 17],
        [-0.26, 0.24, 15],
        [0.1, 0.18, 19],
        [0.52, 0.76, 13],
        [-0.5, 0.62, 13],
      ])
        elipse(ctx, x * rx, y0 - y * T, r, r * 0.76, '#fff1dc');
    });
  },
  taller(ctx, casa, p) {
    const n = casa.cols * 3 + 1,
      izq = p[0][0],
      w = (-2 * izq) / n,
      c = PAREDES.taller,
      y0 = -altoDe(casa),
      T = altoTecho(casa);
    for (let k = 0; k < n; k++) {
      const a = izq + k * w,
        b = a + w;
      ctx.beginPath();
      ctx.moveTo(a * 0.84, y0 - T);
      ctx.lineTo(b * 0.84, y0 - T);
      ctx.lineTo(b, y0 + 10);
      ctx.arc((a + b) / 2, y0 + 10, w / 2, 0, Math.PI);
      ctx.closePath();
      pintar(ctx, c.corteTecho[k % 2]);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(90,40,100,.16)';
      ctx.fillRect(a - 30, y0 - 6, w + 60, 40);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(a - 60, y0 - T, w + 120, 15);
      ctx.restore();
      pintar(ctx, null, 2.6);
    }
    rect(ctx, izq * 0.84 - 6, y0 - T - 9, -izq * 1.68 + 12, 13, 4, '#a8704a', 2.6);
  },
};
