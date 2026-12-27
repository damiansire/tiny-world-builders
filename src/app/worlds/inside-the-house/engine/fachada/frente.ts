/* The windows and the door of the front. The glass has a hole behind: what is inside is seen through it. */
import { azar } from '../../../../drawings/azar';
import { TINTA } from '../../../../drawings/pincel';
import { PLINTO, type Vano, xDeLaPuerta } from '../casa';
import { TELAS } from '../colores';
import type { Casa, Estilo, Lienzo } from '../tipos';
import { conDibujo, elipse, florcita, forma, hoja, linea, pintar, rect } from '../trazos';
import { VANO, calar, hueco } from './vano';

export function pintarVentana(ctx: Lienzo, e: Estilo, vano: Vano, luz: boolean): void {
  const { x, y } = vano,
    [w, h] = VANO[e],
    y1 = y + h / 2;
  hueco(ctx, e, x, y, 6);
  pintar(ctx, e === 'taller' ? '#fdf6ea' : '#fff8ea', 2.4);
  calar(ctx, e, x, y);
  hueco(ctx, e, x, y);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = luz ? 'rgba(255,200,84,.6)' : 'rgba(38,34,88,.66)';
  ctx.fillRect(x - w, y - h, 2 * w, 2 * h);
  if (luz) {
    ctx.fillStyle = 'rgba(255,238,170,.34)';
    ctx.fillRect(x - w, y - h, 2 * w, h * 0.92);
  }
  const brillo = `rgba(255,255,255,${luz ? 0.26 : 0.13})`;
  forma(ctx, brillo, 0, [x - 16, y - h], [x - 3, y - h], [x - 19, y + h], [x - 32, y + h]);
  ctx.restore();
  for (const [t, col] of [
    [6, TINTA],
    [3.2, '#fff8ea'],
  ] as const) {
    linea(ctx, col, t, [x, y - h / 2 + 3], [x, y1 - 3]);
    linea(ctx, col, t, [x - w / 2 + 3, y + 1], [x + w / 2 - 3, y + 1]);
  }
  hueco(ctx, e, x, y);
  pintar(ctx, null, 2.4);
  adornos(ctx, e, vano);
}
/** What each style has around a window: shutters or an awning, and a box with flowers under some of them. */
function adornos(ctx: Lienzo, e: Estilo, { x, y, p, k }: Vano): void {
  const [w, h] = VANO[e],
    y1 = y + h / 2,
    tela = TELAS[e];
  if (e === 'gema')
    for (const l of [x - w / 2 - 22, x + w / 2 + 8]) {
      rect(ctx, l, y - h / 2 + 15, 14, h - 14, 3, '#55b7a3', 2.2);
      for (let q = 0; q < 5; q++) {
        const a = y - h / 2 + 23 + q * 9;
        linea(ctx, '#3b8f7e', 1.8, [l + 3, a], [l + 11, a]);
      }
    }
  if (e === 'taller') {
    const m = w / 2,
      arriba = y - h / 2 - 8,
      abajo = arriba + 17;
    // prettier-ignore
    forma(ctx, '#e0803c', 2.2, [x - m - 6, arriba], [x + m + 6, arriba], [x + m + 13, abajo], [x - m - 13, abajo]);
  }
  if ((k + p) % 2 === 0 || e === 'taller') {
    for (let q = 0; q < 8; q++) {
      const a = x - w / 2 - 2 + (q + 0.5) * ((w + 4) / 8),
        s = azar(q * 3 + k * 7 + p);
      hoja(
        ctx,
        a,
        y1 + 7,
        12 + s * 6,
        5,
        (s - 0.5) * 1.5,
        s > 0.5 ? '#5fae84' : '#4a9672',
        '#3a7358',
      );
      if (q % 2)
        florcita(ctx, a, y1 - 3 - s * 4, 3.4, [tela.clara, '#fff3df', tela.fuerte][(q + k) % 3]);
    }
    rect(ctx, x - w / 2 - 7, y1 + 6, w + 14, 13, 3, '#a8704a', 2.4);
    linea(ctx, '#c98f63', 2, [x - w / 2 - 3, y1 + 10], [x + w / 2 + 3, y1 + 10]);
  } else rect(ctx, x - w / 2 - 8, y1 + 5, w + 16, 8, 3, '#a8704a', 2.4);
}

const PUERTA: Readonly<Record<Estilo, readonly [string, string, string]>> = {
  gema: ['#55b7a3', '#3b8f7e', '#7fd0bd'],
  hongo: ['#5a9f7f', '#417c62', '#7dbd9b'],
  taller: ['#e0803c', '#b9602a', '#f29c5a'],
};
/** The door, with its lamps. */
export function pintarPuerta(ctx: Lienzo, casa: Casa): void {
  const x = xDeLaPuerta(casa),
    y0 = -PLINTO,
    e = casa.estilo,
    col = PUERTA[e];
  rect(ctx, x - 39, y0 - 113, 78, 113, [39, 39, 0, 0], '#dcc6a4', 2.6);
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (k / 8);
    linea(
      ctx,
      'rgba(90,50,70,.4)',
      1.6,
      [x - Math.cos(a) * 31, y0 - 74 - Math.sin(a) * 31],
      [x - Math.cos(a) * 38, y0 - 74 - Math.sin(a) * 38],
    );
  }
  const hojaDeLaPuerta = (): void => rect(ctx, x - 30, y0 - 104, 60, 104, [30, 30, 0, 0], null, 0);
  conDibujo(ctx, hojaDeLaPuerta, col[0], 2.6, () => {
    for (const a of [-15, 0, 15]) linea(ctx, col[1], 2, [x + a, y0], [x + a, y0 - 110]);
    linea(ctx, col[2], 4, [x - 26, y0 - 4], [x - 26, y0 - 74]);
  });
  elipse(ctx, x, y0 - 70, 13, 13, '#ffe08a', 2.4);
  linea(ctx, TINTA, 2, [x, y0 - 82], [x, y0 - 58]);
  linea(ctx, TINTA, 2, [x - 12, y0 - 70], [x + 12, y0 - 70]);
  elipse(ctx, x + 20, y0 - 42, 4, 4, '#ffd45e', 2);
  if (e === 'gema') {
    const y = y0 - 122;
    forma(ctx, '#f637a8', 2.2, [x - 13, y], [x, y - 10], [x + 13, y], [x, y + 15]);
  }
  if (e === 'taller') {
    rect(ctx, x - 52, y0 - 146, 104, 26, 6, '#fdf6ea', 2.4);
    linea(ctx, '#e0803c', 6, [x - 30, y0 - 133], [x + 8, y0 - 133]);
    elipse(ctx, x + 24, y0 - 133, 8, 8, '#8a93a8', 2);
    elipse(ctx, x + 24, y0 - 133, 3, 3, '#fdf6ea', 1.4);
  }
  for (const l of [-1, 1]) {
    const a = x + l * 52;
    linea(ctx, TINTA, 4, [a, y0 - 96], [a, y0 - 88]);
    rect(ctx, a - 8, y0 - 88, 16, 20, 4, '#ffe08a', 2.2);
    rect(ctx, a - 10, y0 - 91, 20, 6, 3, '#8c563a', 2);
  }
}
