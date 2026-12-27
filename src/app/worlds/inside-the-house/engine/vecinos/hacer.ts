/* What who lives there does with each piece. (0, 0) is the floor under them. */
import { hoja, estrella, elipse, pintar, rect, vapor, varilla } from '../trazos';
import { TINTA } from '../../../../drawings/pincel';
import { dibujarVarado } from '../../../../drawings/gente';
import type { Lienzo, Oficio } from '../tipos';

/** Which ship it is, and where it looks. */
export interface Quien {
  readonly cual: number;
  readonly mira: number;
}
/** How much bigger they are here than in their drawing. */
export const E = 1.3;
/** They are always floating a bit: what they hold goes up and down with them. */
export const flota = (cual: number, t: number): number => Math.sin(t * 2 + cual) * 2.8;

export function pintarNave(
  c: Lienzo,
  v: Quien,
  t: number,
  { mira = v.mira, fuego = 0 } = {},
): void {
  c.save();
  c.scale(E, E);
  dibujarVarado(c, v.cual, t, { mira, fuego });
  c.restore();
}
/** Its eyes, closed. */
export function pintarParpados(c: Lienzo, cual: number, t: number): void {
  const y = -28 + Math.sin(t * 2 + cual) * 2.2;
  elipse(c, 0, y, 8.3, 8.3, '#e8f7fb');
  for (const x of [-3.6, 3.6]) {
    c.beginPath();
    c.arc(x, y - 0.6, 2.3, 0.25, 2.9);
    c.strokeStyle = TINTA;
    c.lineWidth = 1.4;
    c.lineCap = 'round';
    c.stroke();
  }
}
function gorro(c: Lienzo, y: number): void {
  rect(c, -9, y - 9, 18, 9, 2, '#fffdf6', 1.8);
  for (const [x, r] of [
    [-7, 7],
    [7, 7],
    [0, 9],
  ])
    elipse(c, x, y - 14, r, r, '#fffdf6', 1.8);
  c.fillStyle = '#fffdf6';
  c.fillRect(-8, y - 15, 16, 8);
}

/** `mira` is where the piece is: -1 to its left, 1 to its right. Sleeping goes in the bed, in `dormir.ts`. */
type Hacer = (c: Lienzo, v: Quien, t: number, mira: number) => void;
export const HACE: Readonly<Record<Exclude<Oficio, 'duerme'>, Hacer>> = {
  cocina(c, v, t, mira) {
    const b = flota(v.cual, t);
    pintarNave(c, v, t);
    gorro(c, -64 + b);
    const l = mira || 1;
    c.save();
    c.translate(l * 24, -38 + b);
    c.rotate(l * (0.5 + Math.sin(t * 5) * 0.25));
    varilla(c, '#d9a05e', 2.4, 4.6, [0, 0], [0, -26]);
    elipse(c, 0, -29, 4.6, 6, '#d9a05e', 1.6);
    c.restore();
  },
  lee(c, v, t) {
    pintarNave(c, v, t, { mira: Math.sin(t * 0.9) * 0.7 });
    const y = -20 + flota(v.cual, t);
    c.save();
    c.translate(0, y);
    for (const l of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(l * 10, -7, l * 20, -3);
      c.lineTo(l * 20, 13);
      c.quadraticCurveTo(l * 10, 9, 0, 16);
      c.closePath();
      pintar(c, '#e0437f', 2);
    }
    // Now and then, it turns the page.
    const p = (t * 0.35) % 1;
    if (p < 0.2) {
      const a = Math.cos((p / 0.2) * Math.PI);
      c.beginPath();
      c.moveTo(0, -1);
      c.quadraticCurveTo(a * 9, -10, a * 17, -7);
      c.lineTo(a * 17, 6);
      c.quadraticCurveTo(a * 9, 3, 0, 13);
      c.closePath();
      pintar(c, '#fff6e2', 1.4);
    }
    c.restore();
  },
  arregla(c, v, t) {
    pintarNave(c, v, t);
    // The hammer goes up slowly, and down fast.
    const g = (t * 1.6) % 1,
      a = g < 0.7 ? -1.1 * (g / 0.7) : -1.1 + 1.5 * ((g - 0.7) / 0.3);
    c.save();
    c.translate(20, -30);
    c.rotate(a + 0.5);
    varilla(c, '#c98a57', 3, 5.4, [0, 0], [0, -24]);
    rect(c, -9, -32, 18, 10, 2, '#8a93a8', 1.8);
    c.restore();
    if (g < 0.22)
      for (let k = 0; k < 5; k++) {
        const q = -0.4 - k * 0.55,
          r = 8 + g * 90;
        estrella(c, 34 + Math.cos(q) * r, -34 + Math.sin(q) * r, 4.5 * (1 - g * 4), '#ffd45e');
      }
    // The visor.
    rect(c, -12, -45 + flota(v.cual, t), 24, 7, 3, 'rgba(240,150,60,.85)', 1.6);
  },
  escribe(c, v, t) {
    pintarNave(c, v, t, { mira: 0.6 });
    c.save();
    c.translate(22 + Math.sin(t * 6) * 3, -34 + Math.sin(t * 11) * 1.5);
    c.rotate(0.5);
    hoja(c, 0, 0, 26, 5, 0, '#fff6e6', '#cbb7d6');
    c.restore();
  },
  riega(c, v, t, mira) {
    const l = mira || 1;
    pintarNave(c, v, t);
    c.save();
    c.translate(l * 24, -34 + flota(v.cual, t));
    c.scale(l, 1);
    c.rotate(0.35 + Math.sin(t * 1.5) * 0.08);
    varilla(c, '#8fd0c0', 3.2, 6, [6, 0], [22, -9]);
    rect(c, -9, -9, 17, 17, 4, '#4aa894', 2);
    c.beginPath();
    c.arc(-9, 0, 6.5, 1.2, 5);
    pintar(c, null, 2.4);
    c.restore();
    for (let k = 0; k < 5; k++) {
      const u = (t * 1.5 + k / 5) % 1;
      elipse(c, l * (46 + u * 5 + k), -40 + u * u * 34, 1.7, 2.9, '#9fe0ec');
    }
  },
  mira(c, v, t) {
    pintarNave(c, v, t, { mira: Math.sin(t * 0.5) });
  },
  descansa(c, v, t) {
    pintarNave(c, v, t);
    if (Math.sin(t * 0.7) > 0.2) {
      c.save();
      c.scale(E, E);
      pintarParpados(c, v.cual, t);
      c.restore();
    }
    const y = -24 + flota(v.cual, t);
    rect(c, 14, y - 7, 13, 12, 3, '#fff6e2', 1.8);
    c.beginPath();
    c.arc(28, y - 1, 3.6, -1.5, 1.5);
    pintar(c, null, 2);
    vapor(c, 20, y - 8, t, 1);
  },
};
