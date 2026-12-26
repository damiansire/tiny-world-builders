/* What a wall has: its door, its windows, the arch of a way that goes under, and a few bricks. */
import { azar } from '../../../drawings/azar';
import type { Estilo } from '../../../drawings/casas';
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import type { Muro } from './huella';
import type { Celda } from './tablero';
import type { Dibujo, Lienzo } from './tipos';
import { cinta, sombrea } from './trazos';

export const MADERA = '#a8704a';
const PUERTAS: Readonly<Record<Estilo, string>> = {
  gema: '#55b7a3',
  hongo: '#4f9f78',
  taller: '#e0803c',
};
const POSTIGOS = ['#55b7a3', '#e8788a', '#8f7bc0', '#e9a34b'],
  VENTANA = '#ffd96a';

function dibujarPuerta(ctx: Lienzo, estilo: Estilo, x: number): void {
  const hoja = (r: number, y: number, color: string, tinta: number): void => {
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-r, y);
    ctx.arc(0, y, r, Math.PI, 0);
    ctx.lineTo(r, 0);
    ctx.closePath();
    figura(ctx, color, tinta);
  };
  ctx.save();
  ctx.translate(x, 0);
  hoja(12.5, -23, '#d8b68c', 2);
  hoja(9, -22, PUERTAS[estilo], 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-6.5, -21, 3, 19);
  bola(ctx, 0, -21, 3.4, '#ffe08a');
  bola(ctx, 5.5, -11, 1.5, TINTA);
  ctx.restore();
}

/** `k` is its own number: it says if it has shutters, and flowers. */
function dibujarVentana(ctx: Lienzo, estilo: Estilo, x: number, k: number): void {
  const redonda = estilo === 'hongo';
  ctx.save();
  ctx.translate(x, -24);
  if (!redonda && azar(k * 5.3) < 0.55)
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(s * 11.5 - 3.5, -10, 7, 20, 1.5);
      figura(ctx, POSTIGOS[Math.floor(azar(k * 2.7) * 4)], 1.4);
    }
  ctx.beginPath();
  if (redonda) ctx.arc(0, 0, 8.6, 0, TAU);
  else ctx.roundRect(-8, -10, 16, 20, estilo === 'gema' ? [8, 8, 1, 1] : 2);
  figura(ctx, VENTANA, 2);
  ctx.fillStyle = '#fff3b8';
  ctx.beginPath();
  for (const [px, py] of [[-6, -1], [-6, -4], [-1, -8], [-1, -1]]) ctx.lineTo(px, py); // prettier-ignore
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 9);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  if (!redonda) {
    ctx.beginPath();
    ctx.rect(-10.5, 9.5, 21, 4.5);
    figura(ctx, MADERA, 1.5);
  }
  if (azar(k * 8.1) < 0.5) flores(ctx, redonda ? 9 : 8, k);
  ctx.restore();
}
function flores(ctx: Lienzo, y: number, k: number): void {
  for (const [x, r] of [[-7, 3.4], [-1, 4], [6, 3.4]]) bola(ctx, x, y, r, '#4f9f78'); // prettier-ignore
  for (const [x, dy] of [
    [-8, -1.5],
    [-3, 1],
    [1.5, -2],
    [6.5, 0],
  ])
    bola(ctx, x, y + dy, 1.9, azar(k + x) < 0.5 ? '#ff8fbc' : '#fff1c9');
}

/** The stones around the way that goes under a house. The path of the hole is `hueco`. */
const radioDeArco = (m: Muro): number => Math.min(26, m.ancho * 0.32);
export function hueco(ctx: Lienzo, m: Muro, abajo: number): void {
  const r = radioDeArco(m);
  ctx.moveTo(r, abajo);
  ctx.lineTo(r, -14);
  ctx.arc(0, -14, r, 0, Math.PI, true);
  ctx.lineTo(-r, abajo);
}
export function piedrasDelArco(ctx: Lienzo, m: Muro): void {
  const r = radioDeArco(m);
  ctx.lineCap = 'butt';
  ctx.beginPath();
  hueco(ctx, m, 1);
  ctx.lineWidth = 8.5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = sombrea('#d9c39a', m.nx);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(43,27,51,0.55)';
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI + (k / 6) * Math.PI;
    ctx.moveTo(Math.cos(a) * (r - 2.5), -14 + Math.sin(a) * (r - 2.5));
    ctx.lineTo(Math.cos(a) * (r + 2.5), -14 + Math.sin(a) * (r + 2.5));
  }
  ctx.stroke();
}
/** A few bricks that show through. */
export function ladrillos(ctx: Lienzo, ancho: number, clave: number): void {
  ctx.strokeStyle = 'rgba(150, 95, 90, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const k of [0, 1]) {
    const x = (azar(clave + k * 3) - 0.5) * (ancho - 22),
      y = -7 - azar(clave + k * 5) * 30;
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + 3, y);
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x + 6, y + 4);
  }
  ctx.stroke();
}
/** One, two or three columns of windows. The door, or the one of the balcony, takes the place of one. */
export function aberturas(
  ctx: Lienzo,
  c: Celda,
  d: Dibujo,
  m: Muro,
  piso: number,
  clave: number,
): void {
  const { estilo } = d.volumen!,
    columnas = m.ancho < 56 ? 1 : m.ancho < 88 ? 2 : 3,
    paso = (m.ancho - 6) / columnas,
    en = (k: number) => -m.ancho / 2 + 3 + paso * (k + 0.5),
    conPuerta = piso === 0 && m.lado === d.puerta,
    conBalcon = piso === 1 && d.balcones.includes(m.lado),
    donde = columnas === 1 ? 0 : columnas === 3 ? 1 : azar(c.id * 1.7) < 0.5 ? 0 : 1;
  for (let k = 0; k < columnas; k++) {
    if ((conPuerta || conBalcon) && k === donde) dibujarPuerta(ctx, estilo, en(k));
    else if (columnas < 3 || !conPuerta || paso > 28)
      dibujarVentana(ctx, estilo, en(k), clave + k * 11);
  }
  if (!conPuerta || columnas === 1) return;
  // A lamp beside the door.
  const x = en(donde) + (donde ? -1 : 1) * 17;
  cinta(ctx, [[x, -31], [x, -34]], 1.6); // prettier-ignore
  ctx.beginPath();
  ctx.roundRect(x - 3, -31, 6, 8, 2);
  figura(ctx, '#ffe08a', 1.5);
}
