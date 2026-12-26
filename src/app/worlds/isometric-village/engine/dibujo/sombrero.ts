/* The cap of a mushroom: a dome with spots that follow its round, and the window of the attic. */
import { P, R2, type Punto } from '../iso';
import {
  TAU,
  VIDRIO,
  bola,
  cara,
  linea,
  luz,
  mezcla,
  pintar,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';

/** Each spot, in degrees around the cap and up it, and its size. */
const LUNARES = [
  [24, 18, 11],
  [98, 26, 10],
  [30, 52, 12],
  [-10, 40, 9],
  [140, 48, 9],
  [102, 2, 6],
  [44, 6, 7],
  [2, 4, 7],
  [122, 12, 6],
  [88, 72, 11],
  [52, 30, 5],
] as const;
const RADIO = 55,
  ALTO = 76,
  CREMA = '#fff1dc',
  MARCO = '#d99c68';

/** It sits on a tower that is `H` tall. */
export function sombrero(c: Lienzo, H: number, rojo: string): void {
  const rx = RADIO * R2,
    ry = RADIO / R2,
    y0 = 4 - H,
    /** A point of the dome: from -1 to 1 across, and how high from 0 to 1. */
    en = (u: number, h: number): Punto => [rx * u, y0 - ALTO * h];
  const forma = (): void => {
    c.beginPath();
    c.moveTo(-rx, y0);
    c.bezierCurveTo(-rx * 1.03, y0 - 20, ...en(-0.84, 0.5), ...en(-0.62, 0.78));
    c.bezierCurveTo(...en(-0.4, 1.08), ...en(-0.16, 1.16), 1, y0 - ALTO * 1.16);
    c.bezierCurveTo(...en(0.18, 1.16), ...en(0.42, 1.08), ...en(0.64, 0.76));
    c.bezierCurveTo(...en(0.86, 0.48), rx * 1.03, y0 - 20, rx, y0);
    c.ellipse(0, y0, rx, ry, 0, 0, Math.PI);
    c.closePath();
  };
  const brillo = ([x, y]: Punto, a: number, b: number, giro: number, t: number): void => {
    c.beginPath();
    c.ellipse(x, y, rx * a, ALTO * b, giro, 0, TAU);
    pintar(c, luz(rojo, t));
  };
  forma();
  trazo(c, 4.8);
  pintar(c, rojo);
  recortar(c, forma, () => {
    // The side away from the sun, and what turns under the edge.
    c.beginPath();
    c.moveTo(...en(0.42, 1.3));
    c.quadraticCurveTo(...en(0.86, 0.4), rx * 0.36, y0 + ry * 1.1);
    c.lineTo(rx * 1.2, y0 + ry);
    c.lineTo(...en(1.2, 1.3));
    pintar(c, sombra(rojo, 0.24));
    c.beginPath();
    c.ellipse(0, y0, rx, ry, 0, 0, Math.PI);
    c.ellipse(0, y0 - 7, rx, ry * 0.96, 0, Math.PI, 0, true);
    pintar(c, sombra(rojo, 0.36));
    brillo(en(-0.36, 0.52), 0.5, 0.42, -0.42, 0.26);
    brillo(en(-0.42, 0.72), 0.27, 0.17, -0.5, 0.46);
    for (const [az, el, r] of LUNARES) {
      const puntos = lunar(az, el, r, H);
      cara(
        c,
        puntos.map(([x, y]): Punto => [x + 1.4, y + 2]),
        sombra(rojo, 0.36),
      );
      cara(c, puntos, az < 34 ? mezcla(CREMA, rojo, 0.26) : CREMA);
    }
  });
  c.beginPath();
  c.ellipse(0, y0 - 6, rx * 0.985, ry * 0.95, 0, 0.5, Math.PI - 0.12);
  trazo(c, 1.6, luz(rojo, 0.45));
  buhardilla(c, ...P(26, 42, H + 26), luz(rojo, 0.2));
}

/** A circle on a dome, seen from here. */
function lunar(az: number, el: number, r: number, H: number): readonly Punto[] {
  const a = (az * Math.PI) / 180,
    b = (el * Math.PI) / 180;
  return Array.from({ length: 18 }, (_, k) => {
    const q = (k / 18) * TAU,
      vuelta = a + (Math.cos(q) * r) / RADIO / Math.max(0.35, Math.cos(b)),
      sube = b + (Math.sin(q) * r) / 62,
      lejos = RADIO * Math.cos(sube);
    return P(lejos * Math.cos(vuelta), lejos * Math.sin(vuelta), H - 3 + 66 * Math.sin(sube));
  });
}
/** The little window of the attic, with its own hat. */
function buhardilla(c: Lienzo, x: number, y: number, color: string): void {
  c.beginPath();
  c.moveTo(x - 12, y + 13);
  c.lineTo(x - 12, y - 2);
  c.arc(x, y - 2, 12, Math.PI, 0);
  c.lineTo(x + 12, y + 13);
  c.quadraticCurveTo(x, y + 18, x - 12, y + 13);
  c.closePath();
  trazo(c, 4);
  pintar(c, '#f9e6c8');
  bola(c, x, y, 7.6, MARCO, 1.2);
  bola(c, x, y, 5.6, VIDRIO, 0.8);
  linea(c, [[x - 5.4, y], [x + 5.4, y]], 1.5, MARCO); // prettier-ignore
  linea(c, [[x, y - 5.4], [x, y + 5.4]], 1.5, MARCO); // prettier-ignore
  c.beginPath();
  c.moveTo(x - 17, y - 3);
  c.bezierCurveTo(x - 15, y - 24, x + 15, y - 24, x + 17, y - 3);
  c.quadraticCurveTo(x, y - 14, x - 17, y - 3);
  c.closePath();
  trazo(c, 3.6);
  pintar(c, color);
}
