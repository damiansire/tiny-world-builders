/* The two trees whose crown is not round. */
import { limitar } from '../../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../../drawings/pincel';
import { azar, mez } from '../numeros';
import { CP } from '../suelo';
import type { Lienzo, Punto } from '../tipos';
import { RAMPAS, tronco } from './copa';
import { figura } from './solido';

const PISOS = 5;
/** A pine: skirts of needles, each one smaller than the one below. */
export function dibujarPino(ctx: Lienzo, cual: number): void {
  const rampa = RAMPAS.pino;
  tronco(ctx, 5, 16, '#7a4f38');
  for (let piso = 0; piso < PISOS; piso++) {
    const r = mez(40, 11, piso / (PISOS - 1)),
      y = -12 - piso * 17;
    falda(ctx, r, y, piso, cual);
    figura(ctx, rampa[1], 3);
    ctx.save();
    falda(ctx, r, y, piso, cual);
    ctx.clip();
    bola(ctx, -r * 0.2, y - r * 0.2, r * 0.86, rampa[2]);
    bola(ctx, -r * 0.34, y - r * 0.32, r * 0.58, rampa[3]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.3;
    for (let k = 0; k < 34; k++) {
      const a = azar(k, piso, cual + 61) * TAU,
        luz = -(Math.cos(a) * 0.6 + Math.sin(a) * 0.74) + (azar(k, piso, cual + 62) - 0.5) * 0.7,
        dx = Math.cos(a) * r,
        dy = Math.sin(a) * r * CP;
      ctx.strokeStyle = rampa[limitar(Math.round(mez(0.4, 4.9, (luz + 1) / 2)), 0, 5)];
      ctx.beginPath();
      ctx.moveTo(dx * 0.42, y + dy * 0.42);
      ctx.lineTo(dx * 0.9, y + dy * 0.9 + 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}
/** Its edge goes in and out, with soft points. */
function falda(ctx: Lienzo, r: number, y: number, piso: number, cual: number): void {
  const n = (13 - piso) * 2;
  const puntos = Array.from({ length: n }, (_, k): Punto => {
    const a = (k / n) * TAU + piso * 0.7 + cual,
      e = k % 2 ? 0.74 : 1 + (azar(k, piso, cual) - 0.5) * 0.16;
    return [Math.cos(a) * r * e, y + Math.sin(a) * r * CP * e + (k % 2 ? 0 : 3)];
  });
  ctx.beginPath();
  for (let k = 0; k <= n; k++) {
    const [x, q] = puntos[k % n],
      [x2, q2] = puntos[(k + 1) % n];
    if (k) ctx.quadraticCurveTo(x, q, (x + x2) / 2, (q + q2) / 2);
    else ctx.moveTo((x + x2) / 2, (q + q2) / 2);
  }
  ctx.closePath();
}

const TIRAS = 150;
/** A willow: strands that go up from the middle and fall around. */
export function dibujarSauce(ctx: Lienzo, cual: number): void {
  const rampa = RAMPAS.sauce;
  tronco(ctx, 8, 40, '#7d5a44');
  const tiras = Array.from({ length: TIRAS }, (_, k) => {
    const a = azar(k, cual, 71) * TAU,
      r = 46 + azar(k, cual, 72) * 14,
      suya = azar(k, cual, 73),
      c = Math.cos(a),
      s = Math.sin(a);
    return {
      c,
      s,
      x: c * r,
      y: -62 + s * r * 0.7 + (s > 0 ? 16 + suya * 16 : 4),
      luz: -(c * 0.62 + s * 0.6) + (suya - 0.5) * 1.1,
    };
  });
  const cae = ({ c, s, x, y }: (typeof tiras)[number], ancho: number, color: string): void => {
    ctx.strokeStyle = color;
    ctx.lineWidth = ancho;
    ctx.beginPath();
    ctx.moveTo(c * 6, -72);
    ctx.bezierCurveTo(x * 0.62, -74 + s * 30, x * 0.98, -66 + s * 34, x, y);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  for (const t of tiras) cae(t, 11, TINTA);
  for (const t of tiras) cae(t, 6, rampa[1]);
  for (const t of [...tiras].sort((p, q) => p.luz - q.luz))
    cae(t, 3, rampa[limitar(Math.round(mez(0.3, 5, (t.luz + 1.2) / 2.4)), 0, 5)]);
}
