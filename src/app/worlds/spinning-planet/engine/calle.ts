/* What a path brings: its lamps, its fountain, its steps, and the water that falls beside it. */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { palo } from './piezas';
import { anillo, esfera, figura, silueta, torre } from './redondo';
import type { V3 } from './vector';
import type { Volumen } from './volumen';

/** The windows are lit all day, and more at night. */
export const luzDeAdentro = ({ f }: Volumen): string => (f.noche > 0.2 ? '#ffd45c' : '#ffe39a');

/** A pool of light on the ground at night, in two flat steps. */
export function charco(v: Volumen, x: number, z: number, r: number): void {
  const { ctx, noche, uz } = v.f,
    a = limitar((noche - 0.14) * 1.5, 0, 0.62);
  if (a <= 0 || uz < 0.02) return;
  v.enPared([x, 1, z], [1, 0, 0], [0, 0, 1]);
  for (const [q, w] of [
    [1, 0.34],
    [0.6, 0.5],
  ]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * q, 0, TAU);
    v.rellenar(`rgba(255, 206, 110, ${(a * w).toFixed(3)})`);
  }
  v.recto();
}

export function farol(v: Volumen): void {
  charco(v, 0, 0, 46);
  palo(v, 0, 0, [-2, 46], 4.5, '#6a567c');
  esfera(v, [0, 52, 0], 8, v.f.noche > 0.12 ? '#ffd45c' : '#fff0c4', '#fffbe8');
  v.deCanto();
  silueta(
    v,
    [
      [9.5, 56],
      [8, 61],
      [4, 65],
      [0, 66],
    ],
    12,
  );
  figura(v, v.deNoche('#6a567c'), 2.2);
  v.recto();
}

const PIEDRA = '#d9cbe0',
  CHORROS = 7;
export function fuente(v: Volumen, t: number): void {
  const { f } = v,
    { ctx } = f;
  v.deCanto();
  torre(v, [40, -2], [38, 13], PIEDRA, '#efe6f2');
  if (f.uz > 0) {
    anillo(v, 32, 12);
    figura(v, v.deNoche('#5bc0cc'), 2);
    anillo(v, 22 + Math.sin(t * 3) * 2, 12);
    v.tinta(1.8, 'rgba(255, 255, 255, 0.6)');
  }
  torre(v, [6, 10], [5, 34], PIEDRA);
  torre(v, [9, 32], [17, 40], PIEDRA, '#7fd3da');
  // The water jumps out in arcs.
  ctx.strokeStyle = v.tono('#d8f5f7', f.noche * 0.5);
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 5]);
  for (let i = 0; i < CHORROS; i++) {
    const a = (i / CHORROS) * TAU + 0.3;
    ctx.beginPath();
    for (let k = 0; k <= 5; k++) {
      const q = k / 5,
        r = 4 + q * 23,
        y = 40 + Math.sin(q * 2.2 + 0.2) * 22 - q * q * 42;
      ctx.lineTo(Math.cos(a) * r, -y * f.len + Math.sin(a) * r * f.k);
    }
    ctx.lineDashOffset = -t * 44 - i * 5;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  v.recto();
}

const PELDANO = 10,
  cuantosPeldanos = (alto: number): number => Math.round(alto / 7.5);
/** How far the steps go from the wall. */
export const largoDeEscalera = (alto: number): number => cuantosPeldanos(alto) * PELDANO;
/** Between two steps of the ground, `alto` high. It looks down. */
export function escalera(v: Volumen, alto: number): void {
  const n = cuantosPeldanos(alto),
    dh = alto / n;
  for (let i = 0; i < n; i++) {
    const hondo = (n - i) * PELDANO;
    v.caja([0, i * dh, hondo / 2 - 3], [44, dh, hondo + 6], i % 2 ? '#e9d9c2' : '#dccab0');
  }
}

/** Water that falls `h`, from where it stands. */
export function cascada(v: Volumen, h: number, w: number, t: number): void {
  const { f, X, Y } = v,
    { ctx } = f;
  // From the side it is only a line with foam, but without it the river would look cut.
  if (v.hondo(0, 0, 1) < -0.3) return;
  v.poligono([
    [-w, 0, 3],
    [w, 0, 3],
    [w * 1.15, -h, 9],
    [-w * 1.15, -h, 9],
  ]);
  v.tinta(3 * f.s, v.deNoche('#3b87a8'));
  v.rellenar(v.deNoche('#7fd6de'));
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = -w * 0.7 + (w * 1.4 * i) / 3;
    ctx.moveTo(X(x, 0, 4), Y(x, 0, 4));
    ctx.lineTo(X(x * 1.12, -h, 10), Y(x * 1.12, -h, 10));
  }
  ctx.setLineDash([13 * f.s, 9 * f.s]);
  ctx.lineDashOffset = -t * 90 * f.s;
  v.tinta(3.4 * f.s, v.tono('#eafcfb', f.noche * 0.6));
  ctx.setLineDash([]);
  for (let i = 0; i < 5; i++) {
    const p: V3 = [-w + (w * 2 * i) / 4, 2 - h, 13];
    ctx.beginPath();
    ctx.arc(X(...p), Y(...p), (5 + 2 * Math.sin(t * 7 + i * 2)) * f.s, 0, TAU);
    v.rellenar(v.tono('#f4fdfc', f.noche * 0.6));
  }
}
