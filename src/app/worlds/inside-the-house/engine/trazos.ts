/* The strokes that every drawing of the house is made of, and the little things that many of them share. */
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Lienzo, Punto } from './tipos';

export function lienzo(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** A canvas that is not needed gives its memory back now, and not when somebody collects it. */
export function soltar(...lienzos: readonly (HTMLCanvasElement | null | undefined)[]): void {
  for (const c of lienzos) if (c) c.width = c.height = 0;
}

/** The shape that is open now: its color, and ink around it. */
export function pintar(ctx: Lienzo, color: string | null, tinta = 0): void {
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (!tinta) return;
  ctx.lineWidth = tinta;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = TINTA;
  ctx.stroke();
}
/** A shape with something on it: its color, what `encima` paints without going out of it, and its ink. */
export function conDibujo(
  ctx: Lienzo,
  abrir: () => void,
  color: string,
  tinta: number,
  encima: () => void,
): void {
  abrir();
  pintar(ctx, color);
  ctx.save();
  ctx.clip();
  encima();
  ctx.restore();
  // What was painted on it opened other shapes.
  abrir();
  pintar(ctx, null, tinta);
}
export function traza(ctx: Lienzo, pts: readonly Punto[], cierra = true): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  if (cierra) ctx.closePath();
}
export function cara(ctx: Lienzo, pts: readonly Punto[], color: string | null, tinta = 2.2): void {
  traza(ctx, pts);
  pintar(ctx, color, tinta);
}
/** The same with its corners one by one. */
export const forma = (
  ctx: Lienzo,
  color: string | null,
  tinta: number,
  ...pts: readonly Punto[]
): void => cara(ctx, pts, color, tinta);
export function rect(
  ctx: Lienzo,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[],
  color: string | null,
  tinta = 2.2,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  pintar(ctx, color, tinta);
}
export function elipse(
  ctx: Lienzo,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string | null,
  tinta = 0,
  giro = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, giro, 0, TAU);
  pintar(ctx, color, tinta);
}
export function linea(ctx: Lienzo, color: string, ancho: number, ...pts: readonly Punto[]): void {
  traza(ctx, pts, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
}
/** A line with ink around it: `ancho` is the one of the color, `tinta` the whole. */
export function varilla(
  ctx: Lienzo,
  color: string,
  ancho: number,
  tinta: number,
  ...pts: readonly Punto[]
): void {
  linea(ctx, TINTA, tinta, ...pts);
  linea(ctx, color, ancho, ...pts);
}

export function estrella(ctx: Lienzo, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU - Math.PI / 2,
      q = k % 2 ? r * 0.36 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
export function hoja(
  ctx: Lienzo,
  x: number,
  y: number,
  largo: number,
  ancho: number,
  giro: number,
  color: string,
  nervio: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-ancho, -largo * 0.32, -ancho * 0.8, -largo * 0.82, 0, -largo);
  ctx.bezierCurveTo(ancho * 0.8, -largo * 0.82, ancho, -largo * 0.32, 0, 0);
  pintar(ctx, color, 1.6);
  linea(ctx, nervio, 1.3, [0, -3], [0, -largo * 0.8]);
  ctx.restore();
}
export function florcita(ctx: Lienzo, x: number, y: number, r: number, color: string): void {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU;
    elipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.78, r * 0.78, color);
  }
  elipse(ctx, x, y, r * 0.62, r * 0.62, '#ffd45e');
}
export function maceta(ctx: Lienzo, w: number, h: number, color: string, borde: string): void {
  const cuerpo: readonly Punto[] = [
    [-w / 2, -h],
    [w / 2, -h],
    [w * 0.36, 0],
    [-w * 0.36, 0],
  ];
  conDibujo(
    ctx,
    () => traza(ctx, cuerpo),
    color,
    2,
    () => {
      ctx.fillStyle = 'rgba(60,25,60,.2)';
      ctx.fillRect(w * 0.12, -h, w, h);
      estrella(ctx, -w * 0.06, -h * 0.45, w * 0.13, 'rgba(255,244,214,.75)');
    },
  );
  rect(ctx, -w / 2 - 2.4, -h - 5, w + 4.8, 7.4, 2.6, borde, 2);
}
/** What comes out of something hot. */
export function vapor(c: Lienzo, x: number, y: number, t: number, k: number): void {
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = '#fff6e6';
  for (let n = 0; n < 3; n++) {
    const u = (t * 0.4 + n / 3 + k * 0.1) % 1,
      x0 = x - 6 + n * 6,
      y0 = y - u * 24;
    c.globalAlpha = 0.5 * Math.sin(u * Math.PI);
    c.lineWidth = 3 + 2 * u;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(x0 + Math.sin(t * 2 + n) * 5, y0 - 7, x0, y0 - 13);
    c.stroke();
  }
  c.restore();
}

const SE_APAGA = [
  [0, 1],
  [0.2, 0.84],
  [0.4, 0.55],
  [0.6, 0.29],
  [0.8, 0.09],
  [1, 0],
] as const;
/** A soft round light. `color` is «r,g,b». */
export function mancha(
  ctx: Lienzo,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  fuerza: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [t, a] of SE_APAGA) g.addColorStop(t, `rgba(${color},${a * fuerza})`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/** The smallest shape without dents that has all these points inside. */
export function envolvente(pts: readonly Punto[]): readonly Punto[] {
  const orden = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    gira = (a: Punto, b: Punto, c: Punto): number =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const media = (xs: readonly Punto[]): Punto[] => {
    const h: Punto[] = [];
    for (const p of xs) {
      while (h.length > 1 && gira(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...media(orden), ...media(orden.reverse())];
}
