/* What is printed on a sheet of the ground: spots, the paths, the squares and the grass. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { P0, tam } from './camara';
import { en } from './campo';
import { blando, redondel } from './hoja';
import { fino } from './lineas';
import { CHATO, FIJAS, HOJA } from './pagina';
import type { TallerDePapel } from './papel';
import type { Recortes } from './recortes';
import type { Campo, Fachada, Lienzo, Linea, Mata, Papel, Plaza, Punto } from './tipos';

const SOMBRA = 'rgba(34, 21, 63, .2)';
const TONOS = [
  ['#8fc08b', '#acd6a0', '#84b784'],
  ['#a5cd8d', '#c3e2a8', '#9ac585'],
  ['#c2da90', '#dcedb4', '#b9d189'],
  ['#bcadd2', '#d6cbe6', '#b1a1c9'],
  ['#f1ebf3', '#ffffff', '#eae2f0'],
] as const;

/** Soft pieces of other tones, and marks of a pencil. They are always in the same place. */
export function imprimirManchas(g: Lienzo, nivel: number, h: number): void {
  for (let n = 0; n < 44; n++) {
    const x = (azar(n * 4.1 + nivel) - 0.5) * 2400,
      z = azar(n * 7.7 + nivel * 3) * 1230,
      r = 60 + azar(n + nivel * 11) * 170;
    const forma = Array.from({ length: 18 }, (_, q) => {
      const a = (q / 18) * TAU,
        d = r * (0.72 + 0.2 * Math.sin(a * 3 + n) + 0.14 * Math.sin(a * 5 + n * 2));
      return P0(x + Math.cos(a) * d * 1.5, z + Math.sin(a) * d, h);
    });
    blando(g, forma);
    g.fillStyle = TONOS[nivel][n % 3];
    g.globalAlpha = 0.62;
    g.fill();
    g.globalAlpha = 1;
  }
  if (nivel > 2) return;
  g.lineCap = 'round';
  g.lineWidth = 1.7;
  for (const [resto, color] of [
    [false, 'rgba(255, 253, 225, .5)'],
    [true, 'rgba(58, 120, 88, .34)'],
  ] as const) {
    g.strokeStyle = color;
    g.beginPath();
    for (let n = 0; n < 620; n++) {
      if (n % 3 > 0 !== resto) continue;
      const x = (azar(n * 1.31 + nivel * 5) - 0.5) * 2400,
        [u, v] = P0(x, azar(n * 2.17 + nivel) * 1230, h);
      g.moveTo(u - 5, v - 4);
      g.lineTo(u - 2, v);
      g.lineTo(u + 1, v - 6);
      g.moveTo(u + 1, v);
      g.lineTo(u + 6, v - 4);
    }
    g.stroke();
  }
}

/** The round floor where each building stands. */
export function imprimirPies(g: Lienzo, h: number): void {
  for (const { x, z, r } of FIJAS) {
    const disco = (radio: number, dz = 0): void => redondel(g, x, z + dz, h, radio, CHATO);
    disco(r + 5, -4);
    g.fillStyle = SOMBRA;
    g.fill();
    disco(r);
    g.lineWidth = 4.5;
    g.strokeStyle = '#8a6238';
    g.stroke();
    g.fillStyle = '#fff3d6';
    g.fill();
    disco(r - 6);
    g.fillStyle = '#efdcb2';
    g.fill();
    disco(r - 16);
    g.setLineDash([8, 7]);
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(150, 104, 58, .6)';
    g.stroke();
    g.setLineDash([]);
  }
}

/** What a step of a path needs around it: half of its strip, with its shadow. */
const DEL_PASO = 38;
/**
 * A step of a path, or a stone, is printed on that sheet, in part at least. On the others it is only work. The key
 * of a sheet asks here too: what is printed and what it says are the same.
 */
export function pisa(f: Campo, nivel: number, x: number, z: number): boolean {
  const desde = nivel - 0.9;
  if (en(f, x, z) >= desde) return true;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    if (en(f, x + Math.cos(a) * DEL_PASO, z + Math.sin(a) * DEL_PASO) >= desde) return true;
  }
  return false;
}
/** Some paths as one strip of paper, r units wide to each side. It is only to be filled: nothing closes it. */
function cinta(
  g: Lienzo,
  lineas: readonly Linea[],
  h: number,
  r: number,
  hay: (p: Punto) => boolean,
): void {
  const suma = (puntos: readonly Punto[]): void =>
    puntos.forEach(([x, z], k) => (k ? g.lineTo(...P0(x, z, h)) : g.moveTo(...P0(x, z, h))));
  g.beginPath();
  for (const p of lineas) {
    for (let k = 0; k < p.length; k += 2) {
      if (!hay(p[k])) continue;
      const [x, z] = p[k],
        [x1, z1] = p[Math.min(p.length - 1, k + 2)],
        l = Math.hypot(x1 - x, z1 - z);
      suma(
        Array.from({ length: 12 }, (_, q): Punto => {
          const a = (q / 12) * TAU;
          return [x + Math.cos(a) * r, z + Math.sin(a) * r];
        }),
      );
      if (l < 1) continue;
      // It turns the same way as the circles, or the two would cancel each other.
      const nx = (-(z1 - z) / l) * r,
        nz = ((x1 - x) / l) * r;
      suma([
        [x - nx, z - nz],
        [x1 - nx, z1 - nz],
        [x1 + nx, z1 + nz],
        [x + nx, z + nz],
      ]);
    }
  }
}
export function imprimirCaminos(
  g: Lienzo,
  { altura, camino, plazas, fachadas }: Pick<Papel, 'altura' | 'camino' | 'plazas' | 'fachadas'>,
  nivel: number,
  h: number,
): void {
  const pisan = new Set<Punto>(),
    lineas = camino
      .map((t) => fino(t.puntos))
      .filter((l) => {
        const suyos = l.filter(([x, z]) => pisa(altura, nivel, x, z));
        for (const p of suyos) pisan.add(p);
        return suyos.length > 0;
      });
  for (const c of fachadas)
    losas(c).forEach((q, k) => pisa(altura, nivel, ...q) && losa(g, q, k, h));
  const todo = (r: number, color: string): void => {
    g.fillStyle = color;
    if (lineas.length) {
      cinta(g, lineas, h, r, (p) => pisan.has(p));
      g.fill();
    }
    for (const p of plazas) {
      redondel(g, p.x, p.z, h, p.radio + r - 23);
      g.fill();
    }
  };
  g.save();
  g.translate(5, 6);
  todo(29, SOMBRA);
  g.restore();
  todo(27, '#8a6238');
  todo(25, '#fff3d6');
  todo(21, '#e9cd98');
  todo(12, '#f3deb2');
  // Stitches, as if the strip were sewn to the card.
  g.setLineDash([9, 9]);
  g.lineWidth = 2;
  g.strokeStyle = 'rgba(150, 104, 58, .5)';
  g.lineCap = 'butt';
  for (const l of lineas) for (const lado of [-16.5, 16.5]) costura(g, l, lado, h);
  g.setLineDash([]);
  for (const p of plazas) plaza(g, p, h);
}
/** Where the stones from a door to the path are. */
export function losas({ x, z, ancho, umbral }: Fachada): Punto[] {
  if (!umbral) return [];
  const z0 = z - ancho * 0.1 - 14,
    dx = umbral[0] - x,
    dz = umbral[1] - z0,
    n = Math.max(1, Math.round(Math.hypot(dx, dz) / 30));
  return Array.from({ length: n }, (_, k) => [x + (dx * (k + 0.2)) / n, z0 + (dz * (k + 0.2)) / n]);
}
function losa(g: Lienzo, [x, z]: Punto, k: number, h: number): void {
  redondel(g, x, z - 3, h, 14, 0.8);
  g.fillStyle = 'rgba(34, 21, 63, .25)';
  g.fill();
  redondel(g, x, z, h, 13, 0.8);
  g.lineWidth = 2;
  g.strokeStyle = '#a87f4c';
  g.stroke();
  g.fillStyle = k % 2 ? '#e6cf9f' : '#f2dfb6';
  g.fill();
}
/** A line that goes beside another one. */
function costura(g: Lienzo, p: Linea, lado: number, h: number): void {
  g.beginPath();
  p.forEach(([x, z], k) => {
    const a = p[Math.max(0, k - 1)],
      b = p[Math.min(p.length - 1, k + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    g.lineTo(...P0(x - ((b[1] - a[1]) / l) * lado, z + ((b[0] - a[0]) / l) * lado, h));
  });
  g.stroke();
}
function plaza(g: Lienzo, { x, z, radio }: Plaza, h: number): void {
  const disco = (r: number, color: string): void => {
    redondel(g, x, z, h, r);
    g.fillStyle = color;
    g.fill();
  };
  disco(radio - 3, '#f0d9a9');
  disco(radio * 0.9, '#dfbf86');
  disco(radio * 0.8, '#f8e8c4');
  disco(radio * 0.52, '#e6c990');
  g.strokeStyle = 'rgba(138, 98, 56, .5)';
  g.lineWidth = 2;
  g.beginPath();
  for (let k = 0; k < 18; k++) {
    const c = Math.cos((k / 18) * TAU) * radio,
      s = Math.sin((k / 18) * TAU) * radio;
    g.moveTo(...P0(x + c * 0.52, z + s * 0.52, h));
    g.lineTo(...P0(x + c * 0.8, z + s * 0.8, h));
  }
  g.stroke();
}

/** Grass and pebbles: too many to stand, they are printed with their shadow. */
export function imprimirMatas(
  g: Lienzo,
  matas: readonly Mata[],
  nivel: number,
  { listo }: TallerDePapel,
  recortes: Recortes,
): void {
  for (const m of matas) {
    if (m.nivel !== nivel) continue;
    const r = listo(recortes.mata(m.que, Math.floor(azar(m.k * 6.1) * 6)), true),
      [u, v] = P0(m.x, m.z, nivel * HOJA),
      s = tam(m.z) * (0.75 + azar(m.k) * 0.5),
      [x, y, w, a] = r.caja;
    g.save();
    g.globalAlpha = 0.2;
    g.transform(s, 0, -0.5 * s, 0.32 * s, u, v);
    g.drawImage(r.sombra, x, y, w, a);
    g.restore();
    g.drawImage(r.frente, u + x * s, v + y * s, w * s, a * s);
  }
}
