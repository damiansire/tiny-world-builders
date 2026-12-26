/* The deck of a bridge, of rope or of wood. */
import { TINTA, bola, figura } from '../../../drawings/pincel';
import { K } from './suelo';
import type { Lienzo, Punto } from './tipos';

const TABLA = 11;
const MADERAS = ['#d39a62', '#c4884f', '#dba872', '#b97d49'];
interface Tablero {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  /** How high it is on the way, from 0 to 1. */
  readonly z: (s: number) => number;
  readonly w: number;
  readonly alto?: number;
  /** Of rope, or of wood. */
  readonly cuerda: boolean;
  readonly canto?: number;
}
/** From one end to the other. `gente` draws who is crossing, between the two rails. */
export function tablero(
  g: Lienzo,
  { x0, y0, x1, y1, z, w: ancho, alto = 27, cuerda, canto = 0 }: Tablero,
  gente?: () => void,
): void {
  const dx = x1 - x0,
    dy = y1 - y0,
    l = Math.hypot(dx, dy) || 1,
    nx = ((-dy / l) * ancho) / 2,
    ny = (((dx / l) * ancho) / 2) * K,
    n = Math.max(3, Math.round(Math.hypot(dx, dy * K) / TABLA));
  const c = (s: number): Punto => [x0 + dx * s, (y0 + dy * s) * K - z(s)],
    atras = ny > 0 ? -1 : 1;
  const lado = (
    q: number,
    arriba: (s: number) => number,
    color: string,
    grueso: number,
    tramos = 14,
  ): void => {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.beginPath();
    for (let k = 0; k <= tramos; k++) {
      const s = k / tramos,
        p = c(s);
      g.lineTo(p[0] + nx * q, p[1] + ny * q - arriba(s));
    }
    g.stroke();
  };
  const cuelga = (s: number) => alto - (cuerda ? 7 * Math.sin(Math.PI * s) : 0);
  const baranda = (q: number): void => {
    const m = cuerda ? Math.max(2, Math.round(n / 3)) : Math.max(2, Math.round(n / 4));
    g.lineCap = 'round';
    for (const [color, a] of [
      [TINTA, 4.6],
      [cuerda ? '#f0dcae' : '#c4884f', 2],
    ] as const) {
      g.strokeStyle = color;
      g.lineWidth = cuerda ? a * 0.7 : a;
      g.beginPath();
      for (let k = 0; k <= m; k++) {
        const p = c(k / m),
          x = p[0] + nx * q,
          y = p[1] + ny * q;
        g.moveTo(x, y);
        g.lineTo(x, y - cuelga(k / m));
      }
      g.stroke();
    }
    lado(q, cuelga, TINTA, cuerda ? 5 : 8);
    lado(q, cuelga, cuerda ? '#f0dcae' : '#dba872', cuerda ? 2.6 : 4.4);
    if (cuerda)
      for (const s of [0, 1]) {
        const p = c(s),
          x = p[0] + nx * q,
          y = p[1] + ny * q;
        g.beginPath();
        g.roundRect(x - 4.5, y - alto - 9, 9, alto + 14, 3);
        figura(g, '#a8704a', 2.6);
        bola(g, x, y - alto - 9, 4.6, TINTA);
        bola(g, x, y - alto - 9, 3, '#ffd37a');
      }
  };
  g.lineJoin = 'round';
  baranda(atras);
  if (canto) {
    g.beginPath();
    for (let k = 0; k <= 14; k++) {
      const p = c(k / 14);
      g.lineTo(p[0] - nx * atras, p[1] - ny * atras);
    }
    for (let k = 14; k >= 0; k--) {
      const p = c(k / 14);
      g.lineTo(p[0] - nx * atras, p[1] - ny * atras + canto + 5);
    }
    g.closePath();
    figura(g, '#8b5836', 2.6);
  } else {
    lado(-1, () => -4, TINTA, 6);
    lado(1, () => -4, TINTA, 6);
  }
  const tabla = new Path2D(),
    tonos = MADERAS.map(() => new Path2D());
  for (let k = 0; k < n; k++) {
    const a = c((k + 0.09) / n),
      b = c((k + 0.91) / n),
      q = tonos[(k * 7 + (k >> 2)) % 4];
    for (const p of [tabla, q]) {
      p.moveTo(a[0] + nx, a[1] + ny);
      p.lineTo(b[0] + nx, b[1] + ny);
      p.lineTo(b[0] - nx, b[1] - ny);
      p.lineTo(a[0] - nx, a[1] - ny);
      p.closePath();
    }
  }
  g.strokeStyle = TINTA;
  g.lineWidth = 3.6;
  g.stroke(tabla);
  tonos.forEach((p, k) => {
    g.fillStyle = MADERAS[k];
    g.fill(p);
  });
  gente?.();
  baranda(-atras);
}
