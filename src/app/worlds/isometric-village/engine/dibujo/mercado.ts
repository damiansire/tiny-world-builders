/* The market: a counter under a striped awning, with a shelf of jars at the back. */
import { P, type Punto } from '../iso';
import {
  CREMA,
  TINTA,
  VERDE_AGUA,
  bola,
  cara,
  escribir,
  linea,
  luz,
  pintar,
  placa,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { Pared, caja } from './volumen';

export function dibujarMercado(c: Lienzo): void {
  caja(c, [-70, -46, 70, 46, 0, 4], '#d8b07c', { tinta: 1.8 });
  for (let x = -58; x < 70; x += 12) linea(c, [P(x, -46, 4), P(x, 46, 4)], 1, '#b58a58');
  estante(c);
  for (const x of [-60, 60]) caja(c, [x - 3, -41, x + 3, -35, 4, 116], '#8d5d3b', { tinta: 1.5 });
  mostrador(c);
  loQueVende(c);
  for (const x of [-60, 60]) caja(c, [x - 3, 37, x + 3, 43, 4, 92], '#a06b42', { tinta: 1.5 });
  techo(c);
  pizarra(c);
  flechas(c, ...P(80, 10));
}

function estante(c: Lienzo): void {
  caja(c, [-62, -42, 62, -30, 4, 72], '#b9814f', { tinta: 1.6 });
  const f = new Pared('i', -62, -30, 4, 124);
  for (const z of [24, 46]) {
    f.caja(c, [2, 122, z, z + 3, 0, 8], '#d39a62', { tinta: 1 });
    for (let k = 0; k < 9; k++) {
      const [x, y] = f.p(10 + k * 13, z + 3, 4),
        color = ['#ff9fc4', '#8fd0c0', '#ffc64f', '#c5b1f1', '#ff8a6b'][(k + z) % 5];
      placa(c, [x - 4, y - 11, 8, 11], 2, color, { tinta: 0.9 });
      placa(c, [x - 3.4, y - 13, 6.8, 3], 1, CREMA, { tinta: 0.6 });
    }
  }
}
function mostrador(c: Lienzo): void {
  const madera = '#cf9455',
    izq = new Pared('i', -62, 38, 0, 124),
    der = new Pared('d', 62, 38, 0, 26);
  caja(c, [-62, 12, 62, 38, 4, 38], madera, { tinta: 2 });
  for (const f of [izq, der])
    f.en(c, () => {
      const raya = (de: Punto, a: Punto, t: number): void =>
        linea(c, [de, a], 1.1, sombra(f.tono(madera), t));
      for (const z of [12, 21, 30]) raya([0, -z], [f.largo, -z], 0.34);
      for (let u = 20; u < f.largo; u += 21) raya([u, -4], [u, -38], 0.28);
    });
  // Little flags along the edge.
  izq.en(c, () => {
    for (let k = 0; k < 7; k++) {
      const u = 8 + k * 18;
      c.beginPath();
      c.moveTo(u - 9, -36);
      c.quadraticCurveTo(u, -24, u + 9, -36);
      c.closePath();
      trazo(c, 1.6);
      pintar(c, ['#ff8fb8', CREMA, '#ffc64f'][k % 3]);
    }
  });
  caja(c, [-66, 9, 66, 42, 38, 42], '#e7b777', { tinta: 1.6 });
}
function loQueVende(c: Lienzo): void {
  const fruta = (x: number, color: string, w = 24): void => {
    caja(c, [x, 16, x + w, 36, 42, 49], '#dba869', { tinta: 1.3 });
    for (let k = 0; k < 8; k++) {
      const p = P(x + 4 + ((k % 4) * (w - 8)) / 3, k < 4 ? 21 : 30, 51);
      bola(c, ...p, 4.2, color, 1);
      bola(c, p[0] - 1.2, p[1] - 1.4, 1.2, '#fff7e4');
    }
  };
  fruta(-60, '#f2556d');
  fruta(-33, '#ffae3b');
  fruta(-6, '#93cf6f', 20);
  // A tin with a cross on it, and a parcel.
  caja(c, [18, 18, 34, 34, 42, 62], '#ef5a4c', { tinta: 1.6 });
  new Pared('i', 18, 34, 42, 16).en(c, () => {
    linea(c, [[4, -4], [12, -16]], 2.2, '#8c2433'); // prettier-ignore
    linea(c, [[12, -4], [4, -16]], 2.2, '#8c2433'); // prettier-ignore
  });
  const [x, y] = P(26, 26, 62);
  placa(c, [x - 3, y - 6, 6, 6], 1.5, CREMA, { tinta: 1 });
  caja(c, [40, 17, 60, 36, 42, 60], '#e2b077', { tinta: 1.6 });
  new Pared('i', 40, 36, 42, 20).en(c, () => {
    c.fillStyle = '#c88f52';
    c.fillRect(7.6, -18, 5, 18);
  });
}

/** From the back to over the counter, with its hanging edges. */
function techo(c: Lienzo): void {
  const n = 12,
    arriba = (k: number): Punto => P(-70 + (k * 140) / n, -46, 122),
    abajo = (k: number): Punto => P(-70 + (k * 140) / n, 54, 90),
    entre = (a: Punto, b: Punto, t: number): Punto => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
  /** The wave that hangs from p to q. */
  const onda = (p: Punto, q: Punto, cae: number): void =>
    c.bezierCurveTo(p[0], p[1] + cae, q[0], q[1] + cae, ...q);
  c.beginPath();
  c.moveTo(...arriba(0));
  c.lineTo(...abajo(0));
  for (let k = 0; k < n; k++) onda(abajo(k), abajo(k + 1), 13);
  for (let k = 0; k < 7; k++)
    onda(entre(abajo(n), arriba(n), k / 7), entre(abajo(n), arriba(n), (k + 1) / 7), 12);
  c.closePath();
  trazo(c, 5);
  pintar(c, sombra(VERDE_AGUA, 0.3));
  for (let k = 0; k < n; k++) {
    const color = k % 2 ? '#fdf6ea' : VERDE_AGUA,
      [a, a2, b, b2] = [arriba(k), arriba(k + 1), abajo(k), abajo(k + 1)];
    cara(c, [a, a2, b2, b], color, 0.5, color);
    cara(c, [entre(a, b, 0.5), entre(a2, b2, 0.5), b2, b], sombra(color, 0.05));
    cara(c, [a, a2, entre(a2, b2, 0.13), entre(a, b, 0.13)], luz(color, 0.45));
    c.beginPath();
    c.moveTo(...b);
    onda(b, b2, 13);
    c.closePath();
    pintar(c, sombra(color, 0.15));
    trazo(c, 1.1, sombra(color, 0.5));
    linea(c, [a2, b2], 1, sombra(color, 0.35));
  }
  linea(c, [abajo(0), abajo(n)], 1.6, '#fffdf4');
}
/** The black board with the count, over the awning. */
function pizarra(c: Lienzo): void {
  for (const x of [-26, 26])
    caja(c, [x - 2.5, -4, x + 2.5, 1, 104, 126], '#8d5d3b', { tinta: 1.3 });
  caja(c, [-40, -7, 40, 1, 122, 156], '#33283f', { tinta: 2.2, tapa: '#584a68', der: '#221a2b' });
  new Pared('i', -40, 1, 122, 80).en(c, () => {
    placa(c, [3, -31, 74, 28], 4, '#2a2035');
    bola(c, 18, -17, 9, '#f2ab41', 1.4);
    bola(c, 18, -17, 5.8, '#ffe08a');
    escribir(c, '4', 41, -16, 22, '#fff8e6');
    bola(c, 63, -17, 7, '#6fe0b4', 1.4);
    bola(c, 61, -19, 2.4, '#dffbee');
  });
}
/** A post with two arrows: one points to each side. */
function flechas(c: Lienzo, x: number, y: number): void {
  placa(c, [x - 2.6, y - 62, 5.2, 64], 1.5, '#8a5a3c', { tinta: 1.4 });
  for (const [texto, color, d, alto] of [
    ['A', '#ffd58a', -1, -52],
    ['B', '#c9b8f4', 1, -34],
  ] as const) {
    const yy = y + alto,
      flecha: readonly Punto[] = [
        [x - 15 * d, yy - 7.5],
        [x + 13 * d, yy - 7.5],
        [x + 21 * d, yy],
        [x + 13 * d, yy + 7.5],
        [x - 15 * d, yy + 7.5],
      ];
    linea(c, [...flecha, flecha[0]], 3.4);
    cara(c, flecha, color);
    escribir(c, texto, x, yy + 0.5, 11, TINTA);
  }
}
