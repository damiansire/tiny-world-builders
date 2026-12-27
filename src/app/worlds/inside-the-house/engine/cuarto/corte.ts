/* Where the house is cut: its walls, its floors and its roof, and the chimney that goes on over it. */
import { azar } from '../../../../drawings/azar';
import { TINTA } from '../../../../drawings/pincel';
import {
  G,
  LOSA,
  PLINTO,
  altoDe,
  altoTecho,
  anchoDe,
  mitadDe,
  perfil,
  siluetaTecho,
} from '../casa';
import { PAREDES } from '../colores';
import { base } from '../proyeccion';
import type { Casa, Lienzo, Punto } from '../tipos';
import { elipse, forma, linea, pintar, rect, traza } from '../trazos';

export function pintarCorte(ctx: Lienzo, casa: Casa): void {
  const c = PAREDES[casa.estilo],
    m = mitadDe(casa),
    alto = altoDe(casa);
  // The walls, cut.
  for (const l of [-1, 1]) {
    const x = l > 0 ? m : -m - G;
    rect(ctx, x, -alto - 6, G, alto + 6 - PLINTO + 2, 0, c.corte, 0);
    for (let y = 8, k = 0; y < alto - PLINTO - 6; y += 17, k++)
      rect(ctx, x + 2 + (k % 2) * 2, -PLINTO - y - 12, G - 6, 11, 2, 'rgba(150,90,80,.2)', 0);
    ctx.fillStyle = 'rgba(70,30,80,.22)';
    ctx.fillRect(l > 0 ? x : x + G - 4, -alto, 4, alto - PLINTO);
    linea(ctx, TINTA, 2.6, [x, -PLINTO], [x, -alto - 4]);
    linea(ctx, TINTA, 2.6, [x + G, -PLINTO], [x + G, -alto - 4]);
  }
  // The floors, cut: the ends of the beams are seen.
  for (let p = 1; p < casa.pisos; p++) {
    const y = base(p);
    rect(ctx, -m - 1, y, 2 * m + 2, LOSA, 0, c.madera, 2.4);
    ctx.fillStyle = c.maderaClara;
    ctx.fillRect(-m, y + 1, 2 * m, 3.4);
    for (let x = -m + 20; x < m - 10; x += 40.6) rect(ctx, x, y + 5.4, 9, 7, 1.5, '#d8a271', 1.3);
  }
  rect(ctx, -m - G - 14, -PLINTO, 2 * (m + G + 14), PLINTO + 8, 5, '#cbb691', 2.8);
  ctx.fillStyle = '#e6d5b0';
  ctx.fillRect(-m - G - 10, -PLINTO + 2, 2 * (m + G + 10), 4);
  for (let x = -m - G + 8, k = 0; x < m + G - 20; x += 44, k++)
    linea(ctx, 'rgba(110,80,80,.35)', 1.8, [x + azar(k) * 16, -6], [x + 12 + azar(k) * 16, -6]);
}
/** Between the outside of the roof and the room under it. */
export function pintarCorteDelTecho(ctx: Lienzo, casa: Casa): void {
  const y0 = -altoDe(casa),
    c = PAREDES[casa.estilo],
    p = casa.pisos - 1,
    m = mitadDe(casa);
  const afuera = siluetaTecho(casa).map(([x, y]): Punto => [x, y0 - y]),
    adentro = perfil(casa, p)
      .slice(1, -1)
      .map(([x, y]): Punto => [x, base(p) - y]);
  // Over the roof to the right, and back under it, over the room.
  const todo: readonly Punto[] = [
    ...afuera,
    [m + G, y0 + 2],
    [m, y0 + 2],
    ...[...adentro].reverse(),
    [-m, y0 + 2],
    [-m - G, y0 + 2],
  ];
  traza(ctx, todo);
  pintar(ctx, c.corteTecho[0]);
  ctx.save();
  ctx.clip();
  if (casa.estilo === 'gema')
    afuera.slice(1).forEach((b, k) => {
      const a = afuera[k];
      forma(ctx, c.corteTecho[k], 0, a, b, [b[0] * 0.8, b[1] + 60], [a[0] * 0.8, a[1] + 60]);
    });
  else if (casa.estilo === 'taller') {
    const n = casa.cols * 4 + 2,
      w = (afuera[afuera.length - 1][0] - afuera[0][0]) / n;
    for (let k = 0; k < n; k++) {
      const x = afuera[0][0] + k * w;
      forma(
        ctx,
        c.corteTecho[k % 2],
        0,
        [x * 0.84, y0 - 120],
        [(x + w) * 0.84, y0 - 120],
        [x + w, y0 + 10],
        [x, y0 + 10],
      );
    }
  } else {
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#e9805c';
    traza(
      ctx,
      afuera.map(([x, y]): Punto => [x * 0.985, y + 7]),
      false,
    );
    ctx.stroke();
    for (const t of [0.16, 0.3, 0.46, 0.62, 0.77, 0.88]) {
      const [x, y] = afuera[Math.round(t * 40)];
      elipse(ctx, x, y + 6, 17, 12, '#fff1dc');
    }
  }
  // The cut itself is wood: a lighter line that follows the room.
  traza(ctx, adentro, false);
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = casa.estilo === 'hongo' ? '#fbe7cf' : '#c98d5f';
  ctx.stroke();
  ctx.restore();
  traza(ctx, todo);
  pintar(ctx, null, 2.8);
}

/** Where the smoke comes out. */
export const bocaDeLaChimenea = (casa: Casa): Punto => [
  anchoDe(casa) * 0.3,
  -altoDe(casa) - altoTecho(casa) * (casa.estilo === 'taller' ? 1 : 0.72) - 76,
];
const LEJOS = 3000;
/** Only what comes out of the roof: under it there is a room. */
export function pintarChimenea(ctx: Lienzo, casa: Casa): void {
  const y0 = -altoDe(casa),
    [x, boca] = bocaDeLaChimenea(casa);
  ctx.save();
  traza(ctx, [
    ...siluetaTecho(casa).map(([a, b]): Punto => [a, y0 - b]),
    [LEJOS, y0 - 6],
    [LEJOS, -LEJOS],
    [-LEJOS, -LEJOS],
    [-LEJOS, y0 - 6],
  ]);
  ctx.clip();
  rect(ctx, x - 21, boca + 14, 42, 110, 2, '#b98a6a', 2.8);
  for (let f = 0; f < 6; f++)
    for (const k of [0, 1])
      rect(
        ctx,
        x - 18 + k * 19 - (f % 2) * 5,
        boca + 26 + f * 14,
        15,
        10,
        2,
        'rgba(255,225,190,.22)',
        0,
      );
  rect(ctx, x - 28, boca + 2, 56, 17, 3, '#d0a583', 2.8);
  ctx.restore();
}
