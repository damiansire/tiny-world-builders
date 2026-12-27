/* The front of the house, from outside: what somebody sees before opening it. */
import { azar } from '../../../../drawings/azar';
import { G, H, MOD, PLINTO, mitadDe, ventanasDelFrente } from '../casa';
import type { Casa, Estilo, Lienzo, Punto } from '../tipos';
import { elipse, forma, hoja, linea, rect } from '../trazos';
import { pintarPuerta, pintarVentana } from './frente';

const MURO: Readonly<Record<Estilo, string>> = {
  gema: '#fbeede',
  hongo: '#f3e3c8',
  taller: '#dcefe9',
};

export function pintarMuro(ctx: Lienzo, casa: Casa, encendidos: readonly number[]): void {
  const m = mitadDe(casa) + G,
    alto = casa.pisos * H,
    e = casa.estilo,
    y0 = -PLINTO;
  rect(ctx, -m, y0 - alto - 4, 2 * m, alto + 4, 0, MURO[e], 0);
  REVOQUE[e](ctx, m, alto);
  piedras(ctx, m, alto);
  // A shadow under the eaves; the light side is the left one.
  ctx.fillStyle = 'rgba(110,50,100,.2)';
  ctx.fillRect(-m, y0 - alto - 4, 2 * m, 24);
  ctx.fillStyle = 'rgba(110,50,100,.12)';
  ctx.fillRect(-m, y0 - alto + 20, 2 * m, 12);
  ctx.fillRect(m - 46, y0 - alto, 46, alto);
  vigas(ctx, casa, m);
  for (const v of ventanasDelFrente(casa)) pintarVentana(ctx, casa.estilo, v, encendidos[v.p] > 0);
  pintarPuerta(ctx, casa);
  if (e !== 'taller')
    hiedra(ctx, e === 'gema' ? m - 14 : -m + 12, y0, alto * 0.92, e === 'gema' ? -1 : 1, casa.cols);
  rect(ctx, -m, y0 - alto - 4, 2 * m, alto + 4, 0, null, 2.8);
}
type Revoque = (ctx: Lienzo, m: number, alto: number) => void;
const REVOQUE: Readonly<Record<Estilo, Revoque>> = {
  gema(ctx, m, alto) {
    const y0 = -PLINTO;
    for (let k = 0; k < 30; k++) {
      const x = azar(k * 3.9) * 2 * m - m,
        y = y0 - azar(k * 8.3) * alto;
      forma(ctx, 'rgba(240,150,140,.17)', 0, [x, y - 6], [x + 4, y], [x, y + 6], [x - 4, y]);
    }
  },
  hongo(ctx, m, alto) {
    const y0 = -PLINTO;
    for (let k = 0; k < 34; k++) {
      const x = azar(k * 3.9) * 2 * m - m,
        y = y0 - azar(k * 8.3) * alto;
      linea(ctx, 'rgba(160,110,70,.3)', 2, [x, y], [x + 11, y + 1]);
      if (k % 3 === 0) linea(ctx, 'rgba(160,110,70,.3)', 2, [x + 5, y + 6], [x + 14, y + 7]);
    }
  },
  taller(ctx, m, alto) {
    const y0 = -PLINTO;
    for (let y = 0; y < alto; y += 19) {
      ctx.fillStyle = azar(y) > 0.5 ? 'rgba(90,150,140,.1)' : 'rgba(255,255,255,.2)';
      ctx.fillRect(-m, y0 - y - 19, 2 * m, 18);
      linea(ctx, 'rgba(60,110,110,.26)', 1.4, [-m, y0 - y], [m, y0 - y]);
    }
  },
};
/** At the corners, and along the ground. */
function piedras(ctx: Lienzo, m: number, alto: number): void {
  const y0 = -PLINTO;
  for (const l of [-1, 1])
    for (let y = 0, k = 0; y < alto - 10; y += 21, k++)
      rect(
        ctx,
        l > 0 ? m - 20 - (k % 2) * 9 : -m + 1,
        y0 - y - 20,
        19 + (k % 2) * 9,
        18,
        3,
        ['#dcc6a4', '#cdb593', '#e6d3b2'][k % 3],
        1.6,
      );
  for (let x = -m + 30, k = 0; x < m - 30; k++) {
    const w = 26 + azar(k * 4.1) * 22,
      b = Math.min(x + w, m - 28);
    rect(
      ctx,
      x,
      y0 - 13 - azar(k) * 5,
      b - x - 2,
      19,
      4,
      ['#d3bd9b', '#c4ad8c', '#dfcba9'][k % 3],
      1.6,
    );
    x += w;
  }
}
/** Between a floor and the next one. */
function vigas(ctx: Lienzo, casa: Casa, m: number): void {
  const y0 = -PLINTO,
    alto = casa.pisos * H;
  for (let p = 1; p < casa.pisos; p++) {
    const y = y0 - p * H;
    rect(ctx, -m - 5, y - 8, 2 * m + 10, 16, 3, '#a8704a', 2.6);
    ctx.fillStyle = '#c98f63';
    ctx.fillRect(-m - 2, y - 6, 2 * m + 4, 4);
    for (let x = -m + 24; x < m; x += 61) elipse(ctx, x, y + 2, 2, 2, '#6b3f2f');
    ctx.fillStyle = 'rgba(110,50,100,.16)';
    ctx.fillRect(-m, y + 9, 2 * m, 9);
  }
  if (casa.estilo === 'gema' && casa.pisos > 1)
    for (let k = 1; k < casa.cols; k++) {
      const x = -m + G + k * MOD;
      rect(ctx, x - 4.5, y0 - alto + 2, 9, alto - H - 10, 0, '#a8704a', 2.2);
    }
}
/** Ivy that climbs from (x0, y0), leaning to one side. */
function hiedra(ctx: Lienzo, x0: number, y0: number, alto: number, lado: number, k: number): void {
  for (let r = 0; r < 3; r++) {
    let x = x0 + r * 13 * lado,
      y = y0;
    const pts: Punto[] = [[x, y]];
    while (y > y0 - alto * (1 - r * 0.24)) {
      y -= 13;
      x += (azar(k + y * 0.3 + r * 7) - 0.46) * 11 * lado;
      pts.push([x, y]);
    }
    linea(ctx, '#5d7a4f', 2.6, ...pts);
    pts.forEach(([a, b], i) => {
      const s = azar(i * 3.3 + r + k);
      hoja(
        ctx,
        a,
        b,
        12 + s * 5,
        6.5,
        (i % 2 ? 1.4 : -1.4) + s,
        s > 0.5 ? '#6fb07c' : '#4f9470',
        '#3a7358',
      );
    });
  }
}
