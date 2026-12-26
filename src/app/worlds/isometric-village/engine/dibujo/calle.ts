/* What a street has: a fountain, benches, lamps, and the fence of a garden. */
import { poligono } from '../../../../drawings/pincel';
import { P, R2, U, type Punto } from '../iso';
import { TAU, bola, cara, pintar, placa, recortar, sombra, trazo, type Lienzo } from './trazos';
import { caja, cilindro, juntas, type Caja } from './volumen';

/** Which way something long goes: down to the right, or down to the left. */
export type Eje = 'x' | 'y';
/** The same box, along one axis or the other. */
const alEje = (eje: Eje, [a0, b0, a1, b1, z0, z1]: Caja): Caja =>
  eje === 'x' ? [a0, b0, a1, b1, z0, z1] : [b0, a0, b1, a1, z0, z1];

const PIEDRA_CLARA = '#efe2c4',
  CENTRO: Punto = [0, 0];

/** Without its jets, that are drawn live. */
export function dibujarFuente(c: Lienzo): void {
  /** The water, and the same circle again, smaller and to the left, for its light. */
  const agua = (dx: number, z: number, r: number): void => {
    c.beginPath();
    c.ellipse(...P(-dx, dx, z), r * R2, r / R2, 0, 0, TAU);
  };
  cilindro(c, CENTRO, [37, 37], [0, 6], '#d5c39d', { tinta: 2 });
  cilindro(c, CENTRO, [31, 32], [6, 20], PIEDRA_CLARA, {
    tapa: '#f8eed6',
    dentro: (q) => juntas(c, q, 11, 14, sombra(PIEDRA_CLARA, 0.36)),
  });
  agua(0, 18, 27);
  trazo(c, 2.2, '#a08a72');
  pintar(c, '#56bfd2');
  recortar(
    c,
    () => agua(0, 18, 27),
    () => {
      agua(4, 14, 22);
      pintar(c, '#8fe0e2');
      agua(2, 13, 16);
      pintar(c, '#6fd0da');
    },
  );
  cilindro(c, CENTRO, [7, 5], [16, 42], PIEDRA_CLARA, { tinta: 1.8 });
  cilindro(c, CENTRO, [6, 15], [42, 49], '#e3d2ab', { tinta: 1.9, tapa: '#7fd8de' });
  gema(c, 0, -62, 15);
}
/** A cut gem that stands on its point. */
function gema(c: Lienzo, x: number, y: number, r: number): void {
  const en = (a: number, b: number): Punto => [x + a * r, y + b * r],
    [ai, ad, d, abajo, i] = [en(-0.5, -0.8), en(0.5, -0.8), en(1, -0.25), en(0, 1), en(-1, -0.25)],
    [mi, md] = [en(-0.38, -0.2), en(0.38, -0.2)];
  poligono(c, [ai, ad, d, abajo, i]);
  trazo(c, 4);
  for (const [color, ...puntos] of [
    ['#a9c8ff', ai, mi, i],
    ['#dbe9ff', ai, ad, md, mi],
    ['#6f92e6', ad, d, md],
    ['#8fb2fb', i, mi, abajo],
    ['#7ba0f0', mi, md, abajo],
    ['#5674c9', md, d, abajo],
  ] as const)
    cara(c, puntos, color, 0.6, color);
}

export function dibujarFarola(c: Lienzo): void {
  const hierro = '#7b6a86',
    vidrio = (puntos: readonly Punto[], color: string): void => cara(c, puntos, color);
  caja(c, [-5, -5, 5, 5, 0, 5], hierro, { tinta: 1.5 });
  placa(c, [-2.2, -58, 4.4, 55], 1, '#6d5a7a', { tinta: 1.6 });
  c.fillStyle = '#a08fb0';
  c.fillRect(-1.6, -57, 1.3, 52);
  bola(c, 0, -68, 15, 'rgba(255,225,130,.26)');
  const linterna: readonly Punto[] = [[-6, -59], [-8.4, -75], [8.4, -75], [6, -59]]; // prettier-ignore
  poligono(c, linterna);
  trazo(c, 3.6);
  vidrio(linterna, '#ffe48f');
  vidrio([[-4, -61], [-6, -74], [-1.4, -74], [-1.4, -61]], '#fffbe0'); // prettier-ignore
  vidrio([[3, -61], [4, -74], [7, -74], [5, -61]], '#ffc55e'); // prettier-ignore
  c.beginPath();
  c.moveTo(-10.5, -75);
  c.quadraticCurveTo(0, -90, 10.5, -75);
  c.closePath();
  trazo(c, 3.4);
  pintar(c, hierro);
  bola(c, 0, -84.5, 2.4, '#ffd36b', 1);
}

export function dibujarBanco(c: Lienzo, eje: Eje): void {
  const tabla = (medidas: Caja, color: string): void =>
    caja(c, alEje(eje, medidas), color, { tinta: 1.2 });
  for (const u of [-15, 13]) tabla([u, -5, u + 2.5, 5, 0, 9], '#6d5a7a');
  for (const z of [15, 20.5]) tabla([-18, -7, 18, -5.4, z, z + 4], '#e5ab62');
  for (const b of [-4.6, -0.6, 3.4]) tabla([-18, b, 18, b + 3, 9, 11.4], '#f0bb74');
}

/** A stretch of white fence, one square long. */
export function dibujarCerca(c: Lienzo, eje: Eje): void {
  const blanco = '#fff8ea',
    pt = (a: number, b: number, z: number): Punto => (eje === 'x' ? P(a, b, z) : P(b, a, z)),
    filo = (puntos: readonly Punto[]): void => {
      poligono(c, puntos);
      trazo(c, 2.2, '#7d6a92');
    },
    tabla = (medidas: Caja): void =>
      caja(c, alEje(eje, medidas), blanco, {
        tinta: 0,
        der: '#d3c0dc',
        izq: eje === 'x' ? '#fff6e6' : '#eadbe0',
        tapa: '#fffdf6',
      });
  for (const z of [6, 13]) {
    filo([pt(0, 0.9, z), pt(U, 0.9, z), pt(U, 0.9, z + 2.8), pt(0, 0.9, z + 2.8)]);
    tabla([0, -0.9, U, 0.9, z, z + 2.8]);
  }
  // The farthest one first.
  for (const a of eje === 'x' ? [4, 16, 28, 40] : [40, 28, 16, 4]) {
    filo([
      pt(a, 2.4, 0),
      pt(a + 4, 2.4, 0),
      pt(a + 4, 2.4, 17),
      pt(a + 2, 1.4, 21),
      pt(a, 2.4, 17),
    ]);
    tabla([a, 0.4, a + 4, 2.4, 0, 17]);
    const p = pt(a, 1.4, 17),
      q = pt(a + 4, 1.4, 17);
    cara(c, [p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 4.4]], blanco);
  }
}
