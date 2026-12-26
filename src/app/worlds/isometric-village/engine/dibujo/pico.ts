/* A peak of rock with its snow, two squares wide: cut like the gems, with the sun on the left. */
import { azar } from '../../../../drawings/azar';
import { poligono } from '../../../../drawings/pincel';
import type { Punto } from '../iso';
import { cara, linea, trazo, type Lienzo } from './trazos';

const entre = (p: Punto, q: Punto, t: number): Punto => [
  p[0] + (q[0] - p[0]) * t,
  p[1] + (q[1] - p[1]) * t,
];
/** Its foot, from the left and around by the front. */
const PIE: readonly Punto[] = [
  [-88, -2],
  [-50, 20],
  [-8, 40],
  [40, 24],
  [86, 0],
  [60, -26],
  [-58, -28],
];

export function dibujarPico(c: Lienzo, semilla: number): void {
  const v = (azar(semilla) - 0.5) * 10,
    cima: Punto = [2 + v, -104 - azar(semilla + 1) * 12],
    izq: Punto = [-34, -58 - v],
    der: Punto = [36 + v * 0.4, -52],
    medio: Punto = [-6 + v * 0.4, -44],
    [oeste, suroeste, sur, sureste, este, noreste, noroeste] = PIE;
  poligono(c, [oeste, suroeste, sur, sureste, este, noreste, der, cima, izq, noroeste]);
  trazo(c, 5);
  for (const [color, ...puntos] of [
    ['#b9b0d6', noroeste, oeste, izq],
    ['#cbc3e4', oeste, suroeste, izq],
    ['#aaa0cb', suroeste, sur, medio, izq],
    ['#ddd6ef', izq, medio, cima],
    ['#8478ac', medio, sur, sureste, der],
    ['#746899', sureste, este, noreste, der],
    ['#968abb', medio, der, cima],
  ] as const)
    cara(c, puntos, color, 0.8, color);
  linea(c, [cima, medio, sur], 1.5, 'rgba(255,255,255,.55)');
  linea(c, [izq, medio], 1.2, 'rgba(90,76,130,.6)');
  linea(c, [izq, suroeste], 1.2, 'rgba(90,76,130,.5)');
  linea(c, [der, sureste], 1.2, 'rgba(60,46,100,.6)');

  // The snow, one side with the sun and one without it.
  const borde = '#8f84b4',
    izquierda = entre(cima, izq, 0.72),
    centro = entre(cima, medio, 0.62),
    copos: readonly Punto[] = [
      [izquierda[0] + 9, izquierda[1] - 7],
      [-20 + v, -52],
      [-13 + v, -66],
      [-5 + v * 0.4, -54],
    ];
  cara(c, [cima, izquierda, ...copos, centro], '#ffffff', 1.2, borde);
  const sombraDeNieve: readonly Punto[] = [[7 + v, -50], [12 + v, -64], [21 + v, -52]]; // prettier-ignore
  cara(c, [cima, centro, ...sombraDeNieve, entre(cima, der, 0.66)], '#d5cdee', 1.2, borde);
  linea(c, [cima, entre(cima, medio, 0.6)], 1.4, '#ffffff');
  for (const [x, y, r] of [[-70, 8, 9], [58, 16, 10], [-30, 32, 8], [20, 38, 7]]) roca(c, x, y, r); // prettier-ignore
}
function roca(c: Lienzo, x: number, y: number, r: number): void {
  const a: Punto = [x - r * 0.6, y - r * 0.7],
    b: Punto = [x + r * 0.3, y - r];
  const contorno: readonly Punto[] = [[x - r, y + 3], a, b, [x + r, y], [x + r * 0.5, y + 5]];
  poligono(c, contorno);
  trazo(c, 3);
  cara(c, contorno, '#b3a9d0');
  cara(c, [a, b, [x + r * 0.2, y - r * 0.3]], '#fbf9ff');
}
