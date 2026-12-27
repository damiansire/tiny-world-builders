/* Where the planet is looked at from: outside, all of it; inside, one house that fills the screen. */
import { limitar } from '../../../drawings/azar';
import { R, SITIOS } from './afuera/planeta';
import { G, altoDe, altoTecho, anchoDe } from './casa';
import type { Casa } from './tipos';

export interface Camara {
  /** The turn of the planet. */
  readonly g: number;
  /** The point in the middle of the screen, once turned. */
  readonly x: number;
  readonly y: number;
  /** Pixels for each unit. */
  readonly z: number;
}
export interface Pantalla {
  readonly w: number;
  readonly h: number;
}
/** How much closer, and how far to a side. */
export interface Acercada {
  readonly zoom: number;
  readonly px: number;
  readonly py: number;
}
/** As wide as this, or as low, the drawer of furniture goes at the side of the house. If not, under it. */
const ANCHA = 900,
  BAJA = (w: number): number => (w > 640 ? 349 : 357), // Without the bars.
  /** Wide and not taller than this, the drawer has one more column. */
  DE_TRES = 700;
/** What the drawer takes, once at each side: the house stays in the middle. */
const alLado = ({ w, h }: Pantalla): number => (w >= ANCHA && h <= DE_TRES ? 580 : 420);
const ABAJO = { ancha: 66, angosta: 158 },
  ARRIBA = 12;

export function camaraAfuera(casas: readonly Casa[], giro: number, { w, h }: Pantalla): Camara {
  // The tallest house has to fit, with its chimney.
  const suelo = w < 640 ? 0.55 : 0.7,
    alto = Math.max(...casas.map((c) => altoDe(c) + altoTecho(c) + 90)),
    z = Math.min(h / 1010, w / 850, (suelo * h + 60) / alto);
  return { g: giro, x: 0, y: SITIOS.gema.baja - R - (suelo - 0.5) * (h / z), z };
}
/** The size of an open house: as big as it fits, but on a narrow screen it is not made tiny to fit whole. */
export function encuadre(casa: Casa, { w, h }: Pantalla) {
  const ancha = w >= ANCHA || h < BAJA(w),
    W = anchoDe(casa) + 2 * G,
    alto = altoDe(casa) + altoTecho(casa) + 62,
    abajo = ancha ? ABAJO.ancha : ABAJO.angosta,
    aLoAlto = (h - abajo - ARRIBA) / alto,
    aLoAncho = ancha ? (w - alLado({ w, h })) / (W + 40) : (w - 24) / (W + 90),
    z = Math.max(0.05, Math.min(aLoAlto, Math.max(aLoAncho, limitar(aLoAlto * 0.72, 0.92, 1.25)))); // prettier-ignore
  return { z, abajo, W, ancha };
}
export function camaraAdentro(casa: Casa, { zoom, px, py }: Acercada, p: Pantalla): Camara {
  const { giro, baja } = SITIOS[casa.id],
    e = encuadre(casa, p),
    y0 = baja - R + 10 - (p.h / 2 - e.abajo) / e.z;
  return { g: giro, x: px, y: y0 + py, z: e.z * zoom };
}
/** How far the view of an open house can go to each side, and up and down. */
export function topes(casa: Casa, zoom: number, p: Pantalla): readonly [x: number, y: number] {
  const e = encuadre(casa, p),
    z = e.z * zoom,
    margen = e.ancha ? 40 + alLado(p) / z : 150;
  return [Math.max(0, (e.W + margen - p.w / z) / 2), zoom > 1 ? (p.h / e.z - p.h / z) / 2 + 20 : 0];
}
/** From one to another. What is looked at moves with the zoom, so that the house never leaves the screen. */
export function entreCamaras(a: Camara, b: Camara, k: number): Camara {
  const z = a.z * (b.z / a.z) ** k,
    f = Math.abs(b.z / a.z - 1) < 0.01 ? k : (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z);
  return {
    g: a.g + (b.g - a.g) * k,
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z,
  };
}
