/* The front of the house, from the room: it is only seen while it is open. */
import { G, H, PLINTO, mitadDe, ventanasDelFrente, xDeLaPuerta } from '../casa';
import { PAREDES, TELAS } from '../colores';
import type { Casa, Lienzo } from '../tipos';
import { elipse, linea, pintar, rect } from '../trazos';
import { VANO, calar, hueco } from './vano';

export function pintarMuroPorDentro(ctx: Lienzo, casa: Casa): void {
  const m = mitadDe(casa) + G,
    alto = casa.pisos * H,
    e = casa.estilo,
    y0 = -PLINTO,
    c = PAREDES[e],
    tela = TELAS[e];
  rect(ctx, -m, y0 - alto - 4, 2 * m, alto + 4, 0, c.pared, 0);
  for (let p = 0; p < casa.pisos; p++) {
    const y = y0 - p * H;
    ctx.fillStyle = c.zocalo[0];
    ctx.fillRect(-m, y - 42, 2 * m, 42);
    for (let x = -m + 6; x < m; x += 34) rect(ctx, x, y - 35, 26, 28, 3, c.zocalo[1], 0);
    rect(ctx, -m, y - 47, 2 * m, 7, 1, c.maderaClara, 2);
    rect(ctx, -m, y - H + 2, 2 * m, 12, 0, c.madera, 2.2);
  }
  for (const { x, y } of ventanasDelFrente(casa)) {
    const [w, h] = VANO[e];
    hueco(ctx, e, x, y, 6);
    pintar(ctx, c.maderaClara, 2.4);
    calar(ctx, e, x, y);
    hueco(ctx, e, x, y);
    // Without glass: opened, the strips overlap a bit, and something translucent would be painted twice there.
    pintar(ctx, null, 2.4);
    linea(ctx, c.madera, 4, [x, y - h / 2 + 3], [x, y + h / 2 - 3]);
    linea(ctx, c.madera, 4, [x - w / 2 + 3, y], [x + w / 2 - 3, y]);
    for (const l of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + l * (w / 2 + 12), y - h / 2 - 10);
      ctx.lineTo(x + l * 10, y - h / 2 - 10);
      ctx.quadraticCurveTo(x + l * 14, y, x + l * (w / 2 + 2), y + h / 2 + 6);
      ctx.lineTo(x + l * (w / 2 + 14), y + h / 2 + 6);
      ctx.closePath();
      pintar(ctx, tela.clara, 2.2);
    }
  }
  puerta(ctx, casa);
  rect(ctx, -m, y0 - alto - 4, 2 * m, alto + 4, 0, null, 2.8);
}
function puerta(ctx: Lienzo, casa: Casa): void {
  const x = xDeLaPuerta(casa),
    y0 = -PLINTO,
    c = PAREDES[casa.estilo];
  rect(ctx, x - 34, y0 - 108, 68, 108, [34, 34, 0, 0], c.madera, 2.6);
  rect(ctx, x - 26, y0 - 99, 52, 99, [26, 26, 0, 0], c.maderaClara, 2.6);
  elipse(ctx, x - 17, y0 - 42, 4, 4, '#ffd45e', 2);
  rect(ctx, x - 26, y0 - 34, 52, 8, 0, c.madera, 1.6);
  rect(ctx, x - 26, y0 - 78, 52, 8, 0, c.madera, 1.6);
}
