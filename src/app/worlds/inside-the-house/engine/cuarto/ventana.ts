/* The windows of the back wall, and what is seen through them. */
import { azar, limitar } from '../../../../drawings/azar';
import { TAU, TINTA } from '../../../../drawings/pincel';
import { TAMANOS, contorno } from '../catalogo';
import { PAREDES, TELAS, type Telas } from '../colores';
import type { Cosa, Estilo, Lienzo, Punto, Ventana } from '../tipos';
import {
  elipse,
  florcita,
  forma,
  hoja,
  linea,
  maceta,
  pintar,
  rect,
  traza,
  varilla,
} from '../trazos';

const CIELO = [
  [0, '#272463'],
  [0.42, '#4d3d8a'],
  [0.68, '#a06aae'],
  [0.86, '#ec9c9d'],
  [1, '#ffd2a0'],
] as const;
/** X, Y, how big, its color, and whether it has a ring. */
const PLANETAS = [
  [52, -104, 8, '#f2ab6a', true],
  [-172, -108, 9, '#8fd0c0', false],
  [6, -214, 13, '#f2ab6a', true],
  [-58, -106, 6, '#c9b6ea', false],
  [250, -110, 9, '#f58ab3', true],
] as const;

/** The four panes of a window. The light goes through them, and not through the wood between them. */
export function vidriosDe(tipo: Ventana): readonly (readonly Punto[])[] {
  const c = contorno(tipo).map(([x, y]): Punto => [x * 0.9, y * 0.9]);
  return [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]
    .map(([a, b]) => recorta(recorta(c, 0, a, a * 1.8), 1, b, b * 1.8))
    .filter((p) => p.length > 2);
}
/** The part of a shape that is on one side of a line. */
function recorta(
  pts: readonly Punto[],
  eje: 0 | 1,
  signo: number,
  borde: number,
): readonly Punto[] {
  const out: Punto[] = [],
    dentro = (p: Punto): boolean => signo * (p[eje] - borde) >= 0;
  pts.forEach((a, k) => {
    const b = pts[(k + 1) % pts.length];
    if (dentro(a)) out.push(a);
    if (dentro(a) !== dentro(b)) {
      const t = (borde - a[eje]) / (b[eje] - a[eje]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

/** The space behind the house. */
function panorama(ctx: Lienzo, x0: number, y0: number, w: number, h: number, p: number): void {
  const g = ctx.createLinearGradient(0, -250, 0, -34);
  CIELO.forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, h);
  for (let k = 0; k < 170; k++) {
    const x = azar(k * 2.3 + 1) * 1000 - 500,
      y = -30 - azar(k * 5.1 + p) * 240,
      r = 0.7 + azar(k) * 0.9,
      brillo = (0.35 + 0.6 * azar(k * 9)) * limitar((-y - 50) / 50, 0.1, 1);
    elipse(ctx, x, y, r, r, `rgba(255,248,228,${brillo})`);
  }
  for (const [x, y, r, c, anillo] of PLANETAS) {
    elipse(ctx, x, y, r, r, c);
    elipse(ctx, x + r * 0.32, y - r * 0.2, r * 0.66, r * 0.7, 'rgba(255,255,255,.22)');
    if (anillo) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.35, 0, TAU);
      ctx.strokeStyle = '#ffe3b8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  const baja = 14 * p;
  // The planet of this house, that goes down behind it.
  elipse(ctx, 40, 640 + baja, 700, 700, '#f0e6a4');
  elipse(ctx, 42, 643 + baja, 700, 700, '#86b88c');
  elipse(ctx, 60, 660 + baja, 700, 700, '#6a9f86');
  for (let k = 0; k < 26; k++) {
    const x = -470 + k * 37 + azar(k) * 20,
      y = 640 + baja - Math.sqrt(700 ** 2 - (x - 40) ** 2),
      r = 4 + azar(k * 3) * 5;
    elipse(ctx, x, y - r * 0.7, r, r * 1.15, k % 3 ? '#4f8a78' : '#5f9a7c');
  }
}

/** In the plane of the back wall, that goes from the floor up. */
export function pintarVentana(ctx: Lienzo, v: Cosa<Ventana>, estilo: Estilo): void {
  const c = PAREDES[estilo],
    { w, h } = TAMANOS[v.tipo],
    pts = contorno(v.tipo).map(([x, y]): Punto => [v.x + x, -v.y - y]);
  ctx.save();
  traza(ctx, pts);
  ctx.lineJoin = 'round';
  pintar(ctx, null, 14);
  ctx.lineWidth = 9.6;
  ctx.strokeStyle = c.maderaClara;
  ctx.stroke();
  // Everything behind the house is one landscape, and each window shows its piece of it.
  ctx.clip();
  panorama(ctx, v.x - w, -v.y - h, w * 2, h * 2, v.piso);
  forma(
    ctx,
    'rgba(255,255,255,.2)',
    0,
    [v.x - w * 0.36, -v.y - h],
    [v.x - w * 0.1, -v.y - h],
    [v.x - w * 0.42, -v.y + h],
    [v.x - w * 0.68, -v.y + h],
  );
  ctx.restore();
  for (const [ancho, color] of [
    [5.4, TINTA],
    [3, '#d9a069'],
  ] as const) {
    linea(ctx, color, ancho, [v.x, -v.y - h / 2 + 2], [v.x, -v.y + h / 2 - 2]);
    linea(ctx, color, ancho, [v.x - w / 2 + 2, -v.y], [v.x + w / 2 - 2, -v.y]);
  }
  traza(ctx, pts);
  pintar(ctx, null, 2.2);
  const y = -v.y + h / 2;
  rect(ctx, v.x - w / 2 - 9, y + 2, w + 18, 7, 2, c.maderaClara, 2);
  if (v.tipo === 'arco') cortinas(ctx, v.x, y, TELAS[estilo]);
  else if (v.id % 2 || v.tipo === 'cuadrada') {
    // A pot on its ledge.
    ctx.save();
    ctx.translate(v.x - w * 0.2, y + 2);
    ctx.scale(0.62, 0.62);
    for (const [a, l] of [
      [-0.8, 20],
      [0, 26],
      [0.8, 20],
    ])
      hoja(ctx, 0, -14, l, 6, a, '#5fb37f', '#3c7a5e');
    florcita(ctx, 2, -40, 5, '#fff3df');
    maceta(ctx, 20, 14, '#d9764f', '#eb9a72');
    ctx.restore();
  }
}
/** Two curtains, tied in the middle, under their rod. */
function cortinas(ctx: Lienzo, x: number, y: number, tela: Telas): void {
  const { w, h } = TAMANOS.arco;
  varilla(ctx, '#f2c27a', 2.2, 4.6, [x - w / 2 - 10, y - h - 6], [x + w / 2 + 10, y - h - 6]);
  for (const l of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + l * (w / 2 + 9), y - h - 6);
    ctx.lineTo(x + l * (w * 0.2), y - h - 6);
    ctx.quadraticCurveTo(x + l * w * 0.24, y - h * 0.62, x + l * (w / 2 + 1), y - h * 0.4);
    ctx.quadraticCurveTo(x + l * (w / 2 - 3), y - h * 0.2, x + l * (w / 2 + 1), y - 2);
    ctx.lineTo(x + l * (w / 2 + 11), y - 2);
    ctx.closePath();
    pintar(ctx, tela.clara, 1.9);
    linea(
      ctx,
      tela.fuerte,
      2.4,
      [x + l * (w / 2 - 1), y - h * 0.41],
      [x + l * (w / 2 + 10), y - h * 0.41],
    );
  }
}
