/* What the hand writes, in ink: on the flat page all of it, and while it writes, still wet. */
import { TAU } from '../../../drawings/pincel';
import { aporte, en, silueta } from './campo';
import { P0, tam, type Proyeccion } from './camara';
import { capa, tiembla, type Capa } from './hoja';
import { fino } from './lineas';
import { PAGINA, PAGINA_H } from './pagina';
import type { Casa, Escrito, Lienzo, Linea, Trazo } from './tipos';

const TIERRA = '#9a5a34',
  AGUA = '#2477a8',
  CAMINO = '#7a4a22',
  CASA = '#2c2a78',
  SEMILLA = '#2a8657';
/** What is going to be erased. */
export const ROJA = '#c22f45';
type Par = readonly [number, number];

/** The outline of a stroke of land, with little marks towards the side where the sheet is. */
export function tintaDeTierra(g: Lienzo, P: Proyeccion, t: Trazo, h = PAGINA_H): void {
  const f = aporte(t);
  g.strokeStyle = t.sube > 0 ? TIERRA : AGUA;
  g.lineCap = g.lineJoin = 'round';
  for (const l of silueta(t)) {
    g.lineWidth = 3;
    tiembla(
      g,
      l.map(([x, z]) => P(x, z, h)),
      true,
    );
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k < l.length; k += 4) {
      const [x, z] = l[k],
        [x1, z1] = l[(k + 1) % l.length],
        d = Math.hypot(x1 - x, z1 - z) || 1,
        nx = -(z1 - z) / d,
        nz = (x1 - x) / d,
        s = en(f, x + nx * 20, z + nz * 20) > 0.5 ? 15 : -15;
      g.moveTo(...P(x, z, h));
      g.lineTo(...P(x + nx * s, z + nz * s, h));
    }
    g.stroke();
  }
}
export interface Pluma {
  readonly color?: string;
  readonly ancho?: number;
  /** Without spaces. */
  readonly seguida?: boolean;
}
export function tintaDeCamino(
  g: Lienzo,
  P: Proyeccion,
  puntos: Linea,
  h: (x: number, z: number) => number = () => PAGINA_H,
  { color = CAMINO, ancho = 8, seguida = false }: Pluma = {},
): void {
  if (puntos.length < 2) return;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = color;
  g.lineWidth = ancho;
  if (!seguida) g.setLineDash([20, 15]);
  tiembla(
    g,
    puntos.map(([x, z]) => P(x, z, h(x, z))),
  );
  g.stroke();
  g.setLineDash([]);
}
/** The plan of a house: its walls, its roof, its door, and one mark for each floor. */
export function tintaDeCasa(g: Lienzo, P: Proyeccion, c: Casa, h = PAGINA_H, color = CASA): void {
  const a = c.ancho / 2,
    esquina = (u: number, v: number): Par => P(c.x + u, c.z + v, h),
    k = [esquina(-a, -8), esquina(a, -8), esquina(a, 72), esquina(-a, 72)],
    x = (k[0][0] + k[2][0]) / 2,
    y = (k[0][1] + k[2][1]) / 2,
    linea = (p: Par, q: Par): void => {
      g.beginPath();
      g.moveTo(...p);
      g.lineTo(...q);
      g.stroke();
    };
  g.strokeStyle = g.fillStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 3.6;
  tiembla(g, k, true);
  g.stroke();
  g.lineWidth = 2.4;
  if (c.estilo === 'gema') {
    const centro = k.map(([u, v]): Par => [x + (u - x) * 0.36, y + (v - y) * 0.3]);
    k.forEach((p, n) => linea(p, centro[n]));
    tiembla(g, centro, true);
    g.stroke();
  } else if (c.estilo === 'hongo')
    for (const [u, v, r] of [
      [-0.45, 0.1, 9],
      [0.1, -0.3, 11],
      [0.5, 0.25, 8],
    ]) {
      g.beginPath();
      g.ellipse(x + u * a, y + v * 40, r, r * 0.6, 0, 0, TAU);
      g.stroke();
    }
  else
    for (let n = 1; n < 6; n++) {
      const en = (p: Par, q: Par): Par => [p[0] + ((q[0] - p[0]) * n) / 6, p[1]];
      linea(en(k[3], k[2]), en(k[0], k[1]));
    }
  g.lineWidth = 4;
  for (let n = 0; n < c.pisos; n++) {
    const u = k[1][0] + 12 + n * 9;
    linea([u, k[1][1] - 2], [u + 2, k[1][1] - 20]);
  }
  const s = tam(c.z);
  g.fillRect((k[0][0] + k[1][0]) / 2 - 10 * s, k[0][1] - 4, 20 * s, 8);
}
export function tintaDeSemilla(
  g: Lienzo,
  P: Proyeccion,
  { x, z }: { readonly x: number; readonly z: number },
  h = PAGINA_H,
): void {
  const [u, v] = P(x, z, h);
  g.strokeStyle = g.fillStyle = SEMILLA;
  g.lineCap = 'round';
  g.lineWidth = 2.6;
  g.beginPath();
  g.ellipse(u, v, 5, 3.4, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.moveTo(u, v);
  g.quadraticCurveTo(u + 1, v - 8, u, v - 14);
  g.moveTo(u, v - 11);
  g.quadraticCurveTo(u - 9, v - 11, u - 10, v - 19);
  g.moveTo(u, v - 13);
  g.quadraticCurveTo(u + 8, v - 14, u + 10, v - 22);
  g.stroke();
}

/** The whole map. It only needs what was written. */
export function pintarTinta(e: number, m: Escrito): Capa {
  const [x, y] = P0(PAGINA.ancho / 2, 0, PAGINA_H),
    arriba = P0(0, PAGINA.fondo, PAGINA_H)[1];
  return capa([-x, arriba, x * 2, y - arriba], e, (g) => {
    for (const t of m.terreno) tintaDeTierra(g, P0, t);
    for (const t of m.camino) tintaDeCamino(g, P0, fino(t.puntos));
    for (const s of m.semillas) tintaDeSemilla(g, P0, s);
    for (const c of m.casas) tintaDeCasa(g, P0, c);
  });
}
