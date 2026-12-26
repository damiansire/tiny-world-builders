/* The treasury: a strongbox with a hopper of coins on its lid. */
import { poligono } from '../../../../drawings/pincel';
import { P, type Punto } from '../iso';
import { pieDePiedra } from './muros';
import {
  TAU,
  TINTA,
  bola,
  cara,
  escribir,
  linea,
  luz,
  palo,
  pintar,
  placa,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { Pared, caja, dosParedes } from './volumen';

const ORO = '#f4b04a',
  /** Where the box begins and ends, how wide it is, and how much its corners are cut. */
  Z0 = 16,
  Z1 = 112,
  ANCHO = 43,
  CORTE = 9,
  LARGO = (ANCHO - CORTE) * 2;

export function dibujarTesoreria(c: Lienzo): void {
  const izq = new Pared('i', -ANCHO + CORTE, ANCHO, Z0, LARGO),
    der = new Pared('d', ANCHO, ANCHO - CORTE, Z0, LARGO),
    entrada = new Pared('i', -66, 66, 0, 132);
  pieDePiedra(c, 66, 8, '#cdb78d');
  caja(c, [-57, -57, 57, 57, 8, Z0], '#e3d2ab', { tinta: 1.8 });
  entrada.caja(c, [46, 86, 0, 5.4, 0, 9], '#efe0bd', { tinta: 1.4 });
  entrada.caja(c, [48, 84, 0, 10.4, -9, 0], '#efe0bd', { tinta: 1.4 });
  cofre(c, izq, der);
  reloj(c, izq);
  manivela(c, der);
  tapa(c);
  tolva(c);
  campana(c, ...P(-32, 32, Z1 + 15));
  // Coins that spilled.
  for (const [x, y, z, n] of [
    [70, 34, 0, 3],
    [78, 24, 0, 1],
    [71, 18, 0, 2],
    [60, 60, 8, 1],
  ])
    for (let k = 0; k < n; k++) moneda(c, P(x, y, z + k * 3));
  cartel(c, ...P(-52, 72));
}

function cofre(c: Lienzo, izq: Pared, der: Pared): void {
  const alto = Z1 - Z0,
    a = ANCHO,
    b = a - CORTE;
  const esquinas = (z: number): readonly Punto[] => [
    P(-a, b, z),
    P(-b, a, z),
    P(b, a, z),
    P(a, b, z),
    P(a, -b, z),
  ];
  const abajo = esquinas(Z0),
    arriba = esquinas(Z1);
  poligono(c, [...abajo, ...[...arriba].reverse()]);
  trazo(c, 5);
  [luz(ORO, 0.1), ORO, luz(ORO, 0.34), sombra(ORO, 0.2)].forEach((tono, k) =>
    cara(c, [abajo[k], abajo[k + 1], arriba[k + 1], arriba[k]], tono, 0.6, tono),
  );
  const banda = (y: number, h: number, color: string): void => {
    c.fillStyle = color;
    c.fillRect(0, y, LARGO, h);
  };
  izq.en(c, () => {
    banda(6 - alto, 5, luz(ORO, 0.42));
    banda(-13, 13, 'rgba(150,70,40,.18)');
    banda(-alto, 6, 'rgba(90,40,90,.18)');
  });
  der.en(c, () => {
    banda(-13, 13, 'rgba(90,40,90,.16)');
    banda(-alto, 8, 'rgba(90,40,90,.16)');
  });
  for (const f of [izq, der])
    for (const u of [1, LARGO - 12]) {
      f.caja(c, [u, u + 11, 0, alto, 0, 2.6], '#ad6531', { tinta: 1.3 });
      for (const z of [12, 48, 84]) bola(c, ...f.p(u + 5.5, z, 2.7), 2.5, '#ffe3a4', 0.8);
    }
}
/** The dial, which counts: it looks to the sun. */
function reloj(c: Lienzo, f: Pared): void {
  f.en(c, () => {
    const u = LARGO / 2,
      y = -52,
      r = 22.4;
    bola(c, u, y, 26, '#ad6531', 2);
    bola(c, u, y, r, '#fff8e6', 1.4);
    c.beginPath();
    c.arc(u, y, r, -2.6, -0.1);
    c.arc(u + 1.6, y + 4, 22, -0.3, -2.5, true);
    pintar(c, '#efdcb8');
    for (let k = 0; k < 12; k++) {
      const q = (k / 12) * TAU,
        en = (d: number): Punto => [u + Math.cos(q) * d, y + Math.sin(q) * d];
      linea(c, [en(19), en(21)], 1.3, '#a08468');
    }
    escribir(c, '32', u, y + 1, 23);
  });
}
/** The crank, and the tray where the coins come out. */
function manivela(c: Lienzo, f: Pared): void {
  const u = LARGO / 2,
    eje = f.p(u, 58, 0),
    saca = f.p(u, 58, 12),
    codo = f.p(u + 17, 58, 12),
    punta = f.p(u + 17, 82, 12);
  f.en(c, () => placa(c, [u - 17, -26, 34, 15], 3, sombra('#8a4a2a', 0.2), { tinta: 1.4 }));
  bola(c, ...eje, 13, '#8a6fc4', 2);
  bola(c, eje[0] - 3, eje[1] - 3, 5, '#b9a2ea');
  palo(c, [eje, saca], 10, 6, '#7f6aa8');
  palo(c, [saca, codo, punta], 10, 6, '#cbb8f2');
  bola(c, ...punta, 8, '#ff6f5e', 2);
  bola(c, punta[0] - 2.4, punta[1] - 2.6, 2.6, '#ffd3c6');
}
/** The four corners of a square at the height z: left, front, right and back. */
const cuadro = (a: number, z: number): readonly [Punto, Punto, Punto, Punto] => [
  P(-a, a, z),
  P(a, a, z),
  P(a, -a, z),
  P(-a, -a, z),
];
function tapa(c: Lienzo): void {
  const z = Z1 + 9,
    lado = sombra(ORO, 0.14),
    [i, f, d] = cuadro(41, z),
    [I, F, D, B] = cuadro(24, z + 17);
  caja(c, [-48, -48, 48, 48, Z1, z], '#b9702f', { tinta: 2, tapa: '#e6a04a' });
  for (const p of dosParedes(48, Z1))
    p.en(c, () => {
      for (let u = 8; u < 96; u += 16) bola(c, u, -4.5, 2, p.tono('#ffe3a4'), 0.6);
    });
  poligono(c, [i, f, d, D, B, I]);
  trazo(c, 4);
  cara(c, [i, f, F, I], '#ffc866', 0.6, '#ffc866');
  cara(c, [f, d, D, F], lado, 0.6, lado);
  cara(c, [I, F, D, B], '#ffe0a0', 0.6, '#ffe0a0');
  linea(c, [I, F, D], 1.3, '#fff3cf');
  linea(c, [F, f], 1.3, '#b9702f');
}
/** Where the coins go in: wide above and narrow below. */
function tolva(c: Lienzo): void {
  const z0 = Z1 + 25,
    z1 = z0 + 34,
    [i, f, d] = cuadro(8, z0),
    [I, F, D, B] = cuadro(25, z1);
  poligono(c, [i, f, d, D, B, I]);
  trazo(c, 4.4);
  cara(c, [i, f, F, I], '#c5b1f1');
  cara(c, [f, d, D, F], '#9179c6');
  cara(c, [I, F, D, B], '#eadffc', 1.4);
  cara(c, cuadro(20, z1 - 2), '#5b4588');
  for (const [x, y] of [[-8, 2], [4, 8], [9, -4], [-2, -8], [1, 0]]) moneda(c, P(x, y, z1 - 1)); // prettier-ignore
  linea(c, [P(-20.5, 20.5, z1 - 8), P(20.5, 20.5, z1 - 8)], 1.5, '#f1eaff');
}
function campana(c: Lienzo, x: number, y: number): void {
  linea(c, [[x, y + 4], [x, y - 6]], 5); // prettier-ignore
  c.beginPath();
  c.moveTo(x - 13, y - 4);
  c.bezierCurveTo(x - 11, y - 30, x + 11, y - 30, x + 13, y - 4);
  c.closePath();
  trazo(c, 4);
  pintar(c, '#ffe08a');
  c.beginPath();
  c.moveTo(x - 6, y - 10);
  c.quadraticCurveTo(x - 6, y - 19, x - 1, y - 21);
  trazo(c, 2.6, '#fffbe6');
}
/** The board, with its padlock. */
function cartel(c: Lienzo, x: number, y: number): void {
  placa(c, [x - 2.6, y - 32, 5.2, 34], 1.5, '#8a5a3c', { tinta: 1.4 });
  c.save();
  c.transform(1, 0.5, 0, 1, x, y - 40);
  placa(c, [-21, -15, 42, 29], 5, '#e3f5f2', { tinta: 1.8 });
  escribir(c, '32', 0, 1, 16);
  c.restore();
  bola(c, x + 18, y - 47, 7.4, '#fff8e6', 1.6);
  placa(c, [x + 14.8, y - 48, 6.4, 5.4], 1, TINTA);
  c.beginPath();
  c.arc(x + 18, y - 48.4, 2.1, Math.PI, 0);
  trazo(c, 1.4);
}
function moneda(c: Lienzo, [x, y]: Punto): void {
  const disco = (dy: number, r: number, color: string): void => {
    c.beginPath();
    c.ellipse(x, y + dy, r, r * 0.55, 0, 0, TAU);
    if (dy) trazo(c, 2.2);
    pintar(c, color);
  };
  disco(1.8, 6, '#c97b22');
  disco(0, 6, '#f7bd4a');
  disco(0, 3.7, '#ffe08a');
}
