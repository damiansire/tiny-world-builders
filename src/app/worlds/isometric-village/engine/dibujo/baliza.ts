/* The beacon: a round tower with a red light that beats. */
import { P, R2 } from '../iso';
import { puerta } from './aberturas';
import {
  CREMA,
  PIEDRA,
  TAU,
  VIDRIO,
  bola,
  linea,
  ovalo,
  palo,
  pintar,
  placa,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { Pared, cilindro, enCilindro, juntas } from './volumen';

const PIE: readonly [number, number] = [0, 0],
  BRONCE = '#8f5a3c';
/** The tower gets narrower as it goes up. */
const radio = (z: number): number => 30 - (z - 13) * 0.105;

export function dibujarBaliza(c: Lienzo): void {
  cilindro(c, PIE, [41, 41], [0, 7], '#cdb78d', {
    tinta: 2,
    dentro: (q) => juntas(c, q, 15, 7, sombra(PIEDRA, 0.42)),
  });
  cilindro(c, PIE, [35, 35], [7, 13], '#e3d2ab', { tinta: 1.8 });
  const tramo = (z0: number, z1: number, color: string, tinta: number): void =>
    cilindro(c, PIE, [radio(z0), radio(z1)], [z0, z1], color, { tinta, tapa: null });
  tramo(13, 113, '#c4b0ee', 2.4);
  tramo(46, 73, CREMA, 1.1);
  tramo(100, 113, CREMA, 1.1);
  for (const [z, a] of [
    [30, 30],
    [58, 74],
    [58, 14],
    [88, 52],
    [30, 86],
  ])
    // prettier-ignore
    enCilindro(c, radio(z), a, z, () => {
      placa(c, [-4, -2, 8, 3.6], 1.6, 'rgba(110,70,150,.24)');
      placa(c, [1, 3, 8, 3.6], 1.6, 'rgba(110,70,150,.2)');
    });
  enCilindro(c, radio(13), 66, 13, () =>
    puerta(c, { tono: (color) => color, en: (_, dibujar) => dibujar() }, 0, '#5b4588', {
      w: 18,
      h: 29,
    }),
  );
  for (const [a, z] of [
    [28, 56],
    [62, 84],
  ])
    // prettier-ignore
    enCilindro(c, radio(z), a, z, () => {
      placa(c, [-7, -9, 14, 18], 7, '#e8d2ab', { tinta: 1.5 });
      placa(c, [-4.4, -6.6, 8.8, 13.4], 4.4, VIDRIO, { tinta: 0.8 });
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.fillRect(-3, -5, 2.4, 9);
    });
  new Pared('i', -10, 32, 0, 28).caja(c, [-4, 24, 0, 6, 8, 17], '#efe0bd', { tinta: 1.3 });
  // The gallery goes around the light: its far half is behind.
  cilindro(c, PIE, [24, 29], [111, 118], BRONCE, { tapa: '#c48a5c' });
  baranda(c, Math.PI);
  cilindro(c, PIE, [14, 14], [118, 124], '#6b4a4a', { tinta: 1.8 });
  luzRoja(c, -124);
  baranda(c, 0);
  cartel(c, ...P(40, 14));
}

/** Half of the rail, from the angle `de`. */
function baranda(c: Lienzo, de: number): void {
  const rx = 26 * R2,
    ry = 26 / R2,
    color = '#f2d6ae';
  for (let k = 0; k <= 9; k++) {
    const q = de + (Math.PI * k) / 9,
      x = Math.cos(q) * rx,
      y = -118 + Math.sin(q) * ry;
    palo(c, [[x, y], [x, y - 13]], 3, 1.4, color); // prettier-ignore
  }
  for (const [ancho, tinta] of [[4.4], [2.2, color]] as const) {
    c.beginPath();
    c.ellipse(0, -131, rx, ry, 0, de, de + Math.PI);
    trazo(c, ancho, tinta);
  }
}
function luzRoja(c: Lienzo, y: number): void {
  const forma = (): void => {
    c.beginPath();
    c.moveTo(-18, y);
    c.lineTo(-18, y - 20);
    c.bezierCurveTo(-18, y - 52, 18, y - 52, 18, y - 20);
    c.lineTo(18, y);
    c.ellipse(0, y, 18, 9, 0, 0, Math.PI);
    c.closePath();
  };
  forma();
  trazo(c, 4.6);
  pintar(c, '#ff5f4e');
  recortar(c, forma, () => {
    c.fillStyle = '#d83a4c';
    c.fillRect(7, y - 60, 20, 80);
    c.fillStyle = '#ff8f78';
    c.fillRect(-13, y - 60, 9, 80);
    ovalo(c, -6, y - 28, 4, 10, '#ffe2d2', 0.25);
  });
  for (const u of [-8.55, 8.55]) linea(c, [[u, y + 7], [u, y - 26], [0, y - 42]], 1.6, '#7c2140'); // prettier-ignore
  cilindro(c, PIE, [3, 3], [164, 170], BRONCE, { tinta: 1.4 });
}
function cartel(c: Lienzo, x: number, y: number): void {
  placa(c, [x - 2.4, y - 30, 4.8, 32], 1.4, '#8a5a3c', { tinta: 1.4 });
  placa(c, [x - 11, y - 52, 22, 25], 5, '#ffd58a', { tinta: 1.9 });
  bola(c, x, y - 38, 6.4, '#5b4152');
  linea(c, [[x, y - 38], [x + 4, y - 44]], 2.2, '#ffd58a'); // prettier-ignore
}
/** It beats: `q` goes from 0 to 1 and back. */
export function resplandor(c: Lienzo, q: number): void {
  c.beginPath();
  c.arc(0, -146, 27 + q * 9, 0, TAU);
  pintar(c, `rgba(255,170,140,${(0.1 + 0.16 * q).toFixed(3)})`);
}
