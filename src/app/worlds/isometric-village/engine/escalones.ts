/* The step from one height to the next one: its wall, only where it looks to us, and the grass on top. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import type { Lazo } from './contorno';
import { ESCALON, P, type Punto } from './iso';
import type { Lienzo } from './tipos';
import { luz, ovalo, sombra } from './dibujo/trazos';

/** The grass of each height. The highest one has snow. */
export const PASTO = ['#a8d592', '#b0da97', '#bbe09f', '#c8d9ac', '#f8f5ff'] as const;
export const NIEVE = PASTO.length - 1;
/** A wall that looks to the left, one that looks to us and one that looks to the right. */
const paredDe = (nivel: number): readonly [string, string, string] =>
  nivel >= NIEVE
    ? ['#c3bbdc', '#a399c4', '#7f739f']
    : nivel === NIEVE - 1
      ? ['#c8a689', '#a8867a', '#80646c']
      : ['#cf9a68', '#b07b55', '#855852'];

/** `seVe` says whether a point of the drawing is worth painting. */
export function pintarEscalon(
  c: Lienzo,
  { lazos, tapa }: { readonly lazos: readonly Lazo[]; readonly tapa: Path2D },
  nivel: number,
  seVe: (x: number, y: number) => boolean,
): void {
  const pared = paredDe(nivel),
    verde = PASTO[nivel],
    nieve = nivel >= NIEVE;
  for (const lazo of lazos) {
    const n = lazo.length,
      vistos: number[] = [],
      mira = (k: number): boolean => daAlFrente(lazo[k % n], lazo[(k + 1) % n]);
    for (let k = 0; k < n; k++)
      if (mira(k) && seVe(...P(...lazo[k], nivel * ESCALON))) vistos.push(k);
    for (const k of vistos)
      tramo(c, lazo[k], lazo[(k + 1) % n], nivel, pared, [!mira(k + n - 1), !mira(k + 1)]);
    // The grass hangs over the edge.
    for (const k of vistos) {
      const [x, y] = lazo[k],
        [sx, sy] = P(x, y, nivel * ESCALON);
      ovalo(c, sx, sy + 1, 6, 3.4 + 4.4 * azar(x * 0.31 + y * 0.77), nieve ? '#ffffff' : sombra(verde, 0.12)); // prettier-ignore
    }
  }
  c.fillStyle = verde;
  c.fill(tapa);
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.strokeStyle = nieve ? '#c9c2e6' : luz(verde, 0.42);
  c.stroke(tapa);
}
/** The squares are on the right of the line, so it goes down on the screen where they look to us. */
const daAlFrente = (a: Punto, b: Punto): boolean => b[1] - a[1] - (b[0] - a[0]) > 0;

/** A piece of wall between two points, with its corners inked where the wall begins or ends. */
function tramo(
  c: Lienzo,
  a: Punto,
  b: Punto,
  nivel: number,
  [izquierda, frente, derecha]: readonly [string, string, string],
  [empieza, termina]: readonly [boolean, boolean],
): void {
  const z1 = nivel * ESCALON,
    [abajoA, abajoB] = [P(...a, z1 - ESCALON), P(...b, z1 - ESCALON)],
    [arribaA, arribaB] = [P(...a, z1), P(...b, z1)],
    largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    haciaX = (b[1] - a[1]) / largo,
    haciaY = (a[0] - b[0]) / largo,
    color = haciaY > 0.75 ? izquierda : haciaX > 0.75 ? derecha : frente;
  // A little bigger than it is, so that no line is seen between two of them. What looks to us goes to the left.
  c.beginPath();
  c.moveTo(arribaA[0] + 0.4, arribaA[1] - 1);
  c.lineTo(arribaB[0] - 0.4, arribaB[1] - 1);
  c.lineTo(abajoB[0] - 0.4, abajoB[1] + 0.6);
  c.lineTo(abajoA[0] + 0.4, abajoA[1] + 0.6);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.beginPath();
  c.moveTo(abajoA[0], abajoA[1] + 0.4);
  c.lineTo(abajoB[0], abajoB[1] + 0.4);
  if (empieza) {
    c.moveTo(...arribaA);
    c.lineTo(...abajoA);
  }
  if (termina) {
    c.moveTo(...arribaB);
    c.lineTo(...abajoB);
  }
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.strokeStyle = sombra(color, 0.5);
  c.stroke();
  // Here and there, a stone in the wall.
  const q = azar(a[0] * 0.7 + a[1] * 1.3 + nivel);
  if (q >= 0.2) return;
  c.beginPath();
  c.ellipse(
    (abajoA[0] + abajoB[0]) / 2,
    (arribaA[1] + abajoA[1]) / 2 + 3,
    4 + q * 16,
    3 + q * 7,
    0,
    0,
    TAU,
  );
  c.fillStyle = luz(color, 0.3);
  c.fill();
  c.lineWidth = 1;
  c.strokeStyle = sombra(color, 0.35);
  c.stroke();
}
