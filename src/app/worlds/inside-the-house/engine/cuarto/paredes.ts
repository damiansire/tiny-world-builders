/* The shell of a room: its ceiling, its back wall and its two sides. */
import { limitar } from '../../../../drawings/azar';
import { mezclarColor } from '../../../../drawings/pincel';
import { D, mitadDe, perfil } from '../casa';
import { PAREDES } from '../colores';
import type { Pincel } from '../proyeccion';
import type { Casa, Lienzo, Punto } from '../tipos';
import { cara, traza } from '../trazos';
import { pintarFondo } from './fondo';

/** From the front edge to the back one: the ceiling under the roof, and the back wall, cut to its shape. */
export function pintarParedes(ctx: Lienzo, v: Pincel, casa: Casa): void {
  const linea = perfil(casa, v.p),
    alFondo = linea.map(([x, y]) => v.P(x, y, D)),
    ultimo = v.p === casa.pisos - 1;
  techos(v, casa, linea);
  ctx.save();
  traza(ctx, alFondo);
  ctx.clip();
  v.plano(0, 0, D, (c) => pintarFondo(c, casa, v.p));
  ctx.restore();
  laterales(v, casa, linea[1][1]);
  if (ultimo && casa.estilo === 'hongo') laminas(v, casa);
  else if (ultimo) vigas(v, casa, linea);
  cara(ctx, alFondo, null, 2);
  if (ultimo && casa.estilo === 'taller') claraboyas(v, casa, linea[2][1]);
}
/** Each stretch of the opening goes back to the wall: the ones that look more to the light are lighter. */
function techos(v: Pincel, casa: Casa, linea: readonly Punto[]): void {
  const c = PAREDES[casa.estilo],
    lisa = casa.estilo === 'hongo';
  for (let k = 1; k < linea.length; k++) {
    const [ax, ay] = linea[k - 1],
      [bx, by] = linea[k];
    if (Math.abs(ax - bx) < 1) {
      v.parada(ax, ay, by, 0, D, c.lado, 1.4);
      continue;
    }
    const claro = limitar(0.5 - (by - ay) / Math.hypot(bx - ax, by - ay) / 2, 0, 1);
    v.cara(
      [
        [ax, ay, 0],
        [bx, by, 0],
        [bx, by, D],
        [ax, ay, D],
      ],
      mezclarColor(...c.techo, claro),
      lisa ? 0 : 1.4,
    );
    if (!lisa)
      for (let n = 1; n < 5; n++) {
        const z = (n / 5) * D;
        v.raya([ax, ay, z], [bx, by, z], 'rgba(90,40,60,.22)', 1.5);
      }
  }
}
/** Their own lower part, and the posts of the corners. */
function laterales(v: Pincel, casa: Casa, alto: number): void {
  const m = mitadDe(casa),
    c = PAREDES[casa.estilo];
  for (const x of [-m, m]) {
    v.parada(x, 0, 40, 0, D, c.zocalo[1], 0);
    for (let k = 0; k < 4; k++) v.parada(x, 6, 32, 6 + k * 31, 28 + k * 31, c.zocalo[0], 0);
    v.parada(x, 39, 45, 0, D, c.maderaClara, 1.6);
    v.parada(x, 0, alto, 62, 71, c.madera, 1.6);
    v.parada(x, 0, alto, D - 9, D, c.madera, 1.4);
  }
}
function vigas(v: Pincel, casa: Casa, linea: readonly Punto[]): void {
  const c = PAREDES[casa.estilo];
  for (const [x, y] of linea.slice(2, -2)) {
    v.acostada(y, x - 5, x + 5, 0, D, c.madera, 1.7);
    v.deFrente(0, x - 4, x + 4, y - 9, y - 1, c.maderaClara, 1.5);
  }
}
/** The gills under the cap, all from the same point. */
function laminas(v: Pincel, casa: Casa): void {
  const techo = perfil(casa, v.p).slice(1, -1),
    n = 46;
  const en = (t: number): Punto => {
    const k = t * (techo.length - 1),
      i = Math.min(techo.length - 2, Math.floor(k)),
      f = k - i;
    return [
      techo[i][0] + (techo[i + 1][0] - techo[i][0]) * f,
      techo[i][1] + (techo[i + 1][1] - techo[i][1]) * f,
    ];
  };
  for (let k = 1; k < n; k++) {
    const [x, y] = en(k / n);
    v.raya(
      [x, y, 0],
      [x, y, D],
      k % 2 ? 'rgba(150,84,66,.5)' : 'rgba(255,246,224,.7)',
      k % 2 ? 1.8 : 2.4,
    );
  }
}
/** A roof light: two panes on the ceiling. */
function claraboyas(v: Pincel, casa: Casa, y: number): void {
  const c = PAREDES[casa.estilo];
  for (const x of [-92, 14]) {
    v.acostada(y, x, x + 78, 24, D - 24, '#8f8ad0', 2.2);
    v.raya([x + 39, y, 24], [x + 39, y, D - 24], c.madera, 3);
    v.raya([x + 12, y, 40], [x + 26, y, D - 40], 'rgba(255,255,255,.5)', 2.4);
  }
}
