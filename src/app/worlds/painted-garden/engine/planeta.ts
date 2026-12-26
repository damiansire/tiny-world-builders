/* The planet before any hand touched it: its hills, its river, and what each place is like. It never changes. */
import { escalon } from '../../../drawings/pincel';
import { suave } from './contornos';
import { mez, ruido } from './numeros';
import { N, R, aplanar, campoDe, lejos } from './suelo';
import type { Campo, Punto } from './tipos';

export type NombreDeObra = 'tesoreria' | 'mercado' | 'baliza' | 'remache';
/** The buildings that were already here. `r` is the room they take: nothing is built there. */
export const OBRAS: readonly {
  readonly id: NombreDeObra;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}[] = [
  { id: 'tesoreria', x: -205, y: -590, r: 112 },
  { id: 'mercado', x: 222, y: -600, r: 126 },
  { id: 'baliza', x: 566, y: -712, r: 80 },
  { id: 'remache', x: 372, y: -362, r: 104 },
];

/** The river that comes in from the back, and the one that takes the water out of the lake. */
const RIO: readonly Punto[] = [
  [-640, -925],
  [-585, -850],
  [-520, -780],
  [-450, -715],
  [-405, -635],
  [-420, -545],
  [-402, -440],
  [-325, -345],
  [-205, -282],
  [-60, -240],
  [90, -222],
  [225, -180],
  [360, -140],
  [480, -150],
];
const DESAGUE: readonly Punto[] = [
  [650, -90],
  [668, 10],
  [600, 130],
  [470, 220],
  [370, 330],
  [330, 450],
];
/** Each lake: its middle, half of its width and half of its depth. */
const LAGOS = [
  [590, -165, 175, 96],
  [-660, -950, 62, 44],
  [325, 500, 150, 92],
  [-540, 420, 130, 80],
] as const;
/** Each hill: its middle, how far it gets and how high it is. */
const LOMAS = [
  [566, -712, 236, 112],
  [-800, -765, 270, 88],
  [905, -640, 180, 26],
  [-300, -930, 190, 24],
  [-880, 180, 270, 72],
  [820, 420, 250, 78],
  [-60, 700, 330, 52],
  [-250, 130, 150, 20],
] as const;
const LECHO = -38;

/** The heights of the planet as it comes. */
export const DE_FABRICA: Campo = (() => {
  const rio = suave(RIO, 14),
    desague = suave(DESAGUE, 14);
  const hasta = (x: number, y: number, puntos: readonly Punto[]): number =>
    puntos.reduce((d, p) => Math.min(d, lejos(x, y, ...p)), Infinity);
  const z = campoDe((x, y) => {
    let h = (ruido(x / 240, y / 200, 8) - 0.4) * 11;
    const tiembla = (ruido(x / 90, y / 80, 9) - 0.5) * 34;
    for (const [a, b, r, alto] of LOMAS)
      h += alto * escalon(r, r * 0.44, lejos(x, y, a, b) + tiembla);
    const hunde = (cuanto: number): void => {
      if (cuanto > 0) h = mez(h, LECHO, cuanto);
    };
    const orilla = ruido(x / 70, y / 60, 10) - 0.5;
    hunde(escalon(66, 14, hasta(x, y, rio) + orilla * 16));
    hunde(escalon(54, 10, hasta(x, y, desague) + orilla * 14));
    const costa = (ruido(x / 80, y / 70, 11) - 0.5) * 0.24;
    for (const [a, b, rx, ry] of LAGOS)
      hunde(escalon(1.22, 0.62, Math.hypot((x - a) / rx, (y - b) / ry) + costa));
    // No water at the rim: it would spill.
    return Math.hypot(x, y) > R - 20 ? Math.max(0, h) : h;
  });
  for (const o of OBRAS) aplanar(z, o.x, o.y, o.r * 0.95, 60);
  return z;
})();

/** How much of a pull each place takes, from 0 to 1: nothing under the buildings nor at the rim. */
export const SUELTO: Campo = campoDe((x, y) =>
  OBRAS.reduce(
    (m, o) => m * escalon(o.r * 0.95, o.r * 1.35, lejos(x, y, o.x, o.y)),
    escalon(R - 20, R - 110, Math.hypot(x, y)),
  ),
);

/** What takes the circle out of a pull, of a patch of long grass and of the edge of a path. */
export const TEMBLOR: Campo = campoDe(
    (_x, _y, k) => (ruido((k % N) / 3.1, k / N / 3.1, 14) - 0.5) * 22,
  ),
  MANCHAS: Campo = campoDe((x, y) => 0.72 + ruido(x / 130, y / 100, 12) * 0.6),
  ORILLAS: Campo = campoDe((x, y) => (ruido(x / 46, y / 40, 13) - 0.5) * 38);
