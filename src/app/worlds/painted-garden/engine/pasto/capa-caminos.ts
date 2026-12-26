/* The second layer: the paths, their squares and steps, and the stones that go to each door. */
import { TAU, poligono } from '../../../../drawings/pincel';
import { ovalo } from '../dibujos/solido';
import { azar } from '../numeros';
import { CP, CZ, NIVEL, TECHO, en } from '../suelo';
import type { Campo, Lienzo, Linea, Losas, Peldano, Plaza, Punto } from '../tipos';
import type { Pinceles } from './matas';
import type { Pedazo } from './pedazo';
import type { Suelo } from './prado';
import { CAMINO, DE_CAMINO } from './tintas';

export interface Caminos {
  readonly lineas: readonly Linea[];
  readonly plazas: readonly Plaza[];
  readonly peldanos: readonly Peldano[];
  readonly losas: readonly Losas[];
}

export function pintarCaminos(
  ctx: Lienzo,
  p: Pinceles,
  { z, lineas, plazas, peldanos, losas }: Suelo & Caminos,
  pedazo: Pedazo,
): void {
  const { caja, toca } = pedazo,
    seVe = (x: number, y: number): number => y - en(z, x, y) * CZ;
  const cerca = lineas.filter(
    ({ caja: [x0, y0, x1, y1] }) =>
      x0 < caja[2] + 40 && x1 > caja[0] - 40 && y0 - TECHO * CZ < caja[3] + 40 && y1 > caja[1] - 40,
  );
  // In three passes, the edge, the sand and the light: so one path does not cut another.
  for (const pasada of [pintarBorde, pintarArena, pintarLuz])
    for (const linea of cerca)
      recorrer(linea, z, pedazo, (x, y, k, a, b) => pasada(ctx, p, x, y, k, a, b));
  for (const plaza of plazas) {
    const y = seVe(plaza.x, plaza.y);
    if (toca(plaza.x, y, plaza.r + 20)) pintarPlaza(ctx, plaza, y);
  }
  for (const e of peldanos) {
    const y = e.y - e.z * CZ;
    if (toca(e.x, y, 40)) pintarPeldano(ctx, e, y);
  }
  for (const { id, puntos } of losas)
    puntos.forEach(([x, py], k) => {
      const y = seVe(x, py);
      if (toca(x, y, 20)) pintarLosa(ctx, x, y, 10 + azar(k, id, 3) * 3, k % 2 === 0);
    });
}

type Pasada = (
  ctx: Lienzo,
  p: Pinceles,
  x: number,
  y: number,
  k: number,
  a: number,
  b: number,
) => void;
/** Each point of the path that is seen in the piece, with its two numbers of chance. */
function recorrer(
  { de, desde, puntos }: Linea,
  z: Campo,
  { toca }: Pedazo,
  fn: (x: number, y: number, k: number, a: number, b: number) => void,
): void {
  puntos.forEach(([x, py], i) => {
    const alto = en(z, x, py),
      y = py - alto * CZ,
      k = desde + i;
    // Over the water goes a bridge.
    if (alto >= NIVEL - 2 && toca(x, y, 40)) fn(x, y, k, azar(k, de, 8), azar(k, de, 9));
  });
}
const pintarBorde: Pasada = (ctx, p, x, y, k, a, b) =>
  p.brocha(ctx, DE_CAMINO, x + (a - 0.5) * 5, y + (b - 0.5) * 4, 1.16 + a * 0.12, k % 3);
const pintarArena: Pasada = (ctx, p, x, y, k, a, b) => {
  const color = DE_CAMINO + (a > 0.62 ? 1 : 2);
  p.brocha(ctx, color, x + 2 + (a - 0.5) * 7, y + 2 + (b - 0.5) * 5, 0.94 + b * 0.12, k % 3);
};
const pintarLuz: Pasada = (ctx, p, x, y, k, a, b) => {
  if (k % 2) return;
  if (a > 0.45) {
    const e = 0.34 + b * 0.24;
    p.brocha(ctx, DE_CAMINO + 3, x + (b - 0.5) * 22, y + (a - 0.7) * 22, e, k % 3);
    return;
  }
  // A pebble.
  ctx.fillStyle = b > 0.5 ? CAMINO[0] : CAMINO[3];
  ovalo(ctx, x + (b - 0.5) * 34, y + (a - 0.25) * 42, 1.6 + a * 3, 1.2 + a * 2, a * 3);
  ctx.fill();
};

const PIEDRAS = ['#f5e6c9', '#ecd8b6', '#e2cbb0', '#faf0da', '#dccbd0', '#efd9c4'];
/** Rings of stones. With four paths or more, two of the rings have color. */
function pintarPlaza(ctx: Lienzo, { x, r, brazos }: Plaza, y: number): void {
  const suya = Math.round(x);
  ctx.fillStyle = CAMINO[0];
  ctx.beginPath();
  for (let k = 0; k <= 26; k++) {
    const a = (k / 26) * TAU,
      e = r + 6 + azar(k % 26, suya, 3) * 7;
    ctx.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e * CP);
  }
  ctx.fill();
  const anillos = Math.round(r / 12);
  for (let a = 0; a < anillos; a++) {
    const radio = ((a + 0.5) / anillos) * r,
      piedras = Math.max(5, Math.round((TAU * radio) / 15)),
      deColor = brazos > 3 && (a === anillos - 2 || a === 2),
      w = (Math.PI * radio) / piedras - 0.9,
      h = r / anillos / 2 - 0.7;
    for (let k = 0; k < piedras; k++) {
      const g = ((k + (a % 2) * 0.5) / piedras) * TAU,
        neutra = PIEDRAS[Math.floor(azar(k, a, suya) * PIEDRAS.length)];
      ctx.save();
      ctx.translate(x + Math.cos(g) * radio, y + Math.sin(g) * radio * CP);
      ctx.scale(1, CP);
      ctx.rotate(g + Math.PI / 2);
      ctx.fillStyle = 'rgba(116,82,84,.45)';
      ctx.beginPath();
      ctx.roundRect(-w + 0.7, -h + 1.3, w * 2, h * 2, 3.4);
      ctx.fill();
      ctx.fillStyle = deColor ? ['#8fcdbd', '#f0a9b6'][k % 2] : neutra;
      ctx.beginPath();
      ctx.roundRect(-w, -h, w * 2, h * 2, 3.4);
      ctx.fill();
      ctx.restore();
    }
  }
}

/** A flat stone across the path, with its shade below and the light on its edge. */
function pintarPeldano(ctx: Lienzo, { x, ang }: Peldano, y: number): void {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    ancho = 21;
  const q = (a: number, b: number, alto: number): Punto => [
    x + c * a - s * b,
    y + (s * a + c * b) * CP - alto,
  ];
  const losa = (alto: number, color: string, m = 0): void => {
    const l = 5 + m,
      w = ancho + m;
    ctx.fillStyle = color;
    poligono(ctx, [q(-l, -w, alto), q(l, -w, alto), q(l, w, alto), q(-l, w, alto)]);
    ctx.fill();
  };
  losa(-4, 'rgba(84,54,75,.5)', 1);
  losa(-1, '#8a5a3c');
  losa(3, '#c98f5e');
  ctx.strokeStyle = '#f0c48f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...q(-4, -ancho + 2, 3));
  ctx.lineTo(...q(-4, ancho - 2, 3));
  ctx.stroke();
}

function pintarLosa(ctx: Lienzo, x: number, y: number, r: number, par: boolean): void {
  const mancha = (color: string, dx: number, dy: number, rx: number, ry: number, g = 0): void => {
    ctx.fillStyle = color;
    ovalo(ctx, x + dx, y + dy, rx, ry, g);
    ctx.fill();
  };
  mancha('rgba(38,62,72,.45)', 2, 4, r + 1, r * 0.8);
  mancha('#b9a994', 0, 2.5, r, r * 0.76);
  mancha(par ? '#e4d3bb' : '#efe2c8', 0, 0, r, r * 0.74);
  mancha('#fbf3de', -r * 0.25, -r * 0.2, r * 0.5, r * 0.3, -0.3);
}
