/* What is painted flat on the ground: water, paths, squares and the earth of a garden. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { contorno, trazar } from './contorno';
import { NIVEL_DEL_AGUA, P, R2, U } from './iso';
import { bloque, celda, xDe, yDe } from './mapa';
import type { Borde, Celdas, Lienzo, Lugar } from './tipos';
import { ovalo, placa } from './dibujo/trazos';

/** Shapes to fill in a row, each one with its color. */
type Capas = readonly (readonly [color: string, forma: Path2D])[];
export interface Charco {
  readonly celdas: Celdas;
  readonly orilla: Capas;
  readonly hoyo: Path2D;
  readonly fondo: Capas;
  readonly espuma: Path2D;
}
const rellenar = (c: Lienzo, capas: Capas): void => {
  for (const [color, forma] of capas) {
    c.fillStyle = color;
    c.fill(forma);
  }
};

/**
 * The squares in the middle of four of water, named by the first of the four. To go more than half of a square
 * inside of the edge would turn a narrow river inside out: this is that half, and it leaves the river out.
 */
const entreCuatro = (agua: Celdas): Celdas =>
  new Set([...agua].filter((c) => bloque({ x: xDe(c), y: yDe(c) }, 2).every((q) => agua.has(q))));

/** The shore, the hole and the water in it, that gets deeper towards the middle. */
export function charcoDe(agua: Celdas, cascadas: readonly Borde[]): Charco {
  const celdas = new Set(agua);
  // Where it falls it goes on past the edge, so that there is no shore there.
  for (const { x, y, a, b } of cascadas)
    for (let k = 1; k < 5; k++) celdas.add(celda(x + a * k, y + b * k));
  const forma = (margen: number, z = 0, radio = 0.46): Path2D =>
      trazar(contorno(celdas, { margen, radio }), z),
    z = NIVEL_DEL_AGUA,
    hoyo = forma(-0.04),
    superficie = forma(0.02, z);
  return {
    celdas,
    orilla: [
      ['#8fbf83', forma(-0.33, 0, 0.5)],
      ['#d9bd8a', forma(-0.23, -2, 0.5)],
      ['#f5e2b4', forma(-0.23, 0, 0.5)],
    ],
    hoyo,
    fondo: [
      ['#a57a58', hoyo],
      ['#7d5a52', forma(-0.04, z * 0.55)],
      ['#8fe0e0', superficie],
      ['#5fc8da', forma(0.27, z, 0.42)],
      [
        '#48b1cf',
        trazar(contorno(entreCuatro(celdas), { margen: 0.1, radio: 0.3 }), z, U / 2, U / 2),
      ],
    ],
    espuma: superficie,
  };
}
export function pintarAgua(c: Lienzo, { celdas, orilla, hoyo, fondo, espuma }: Charco): void {
  rellenar(c, orilla);
  c.save();
  c.clip(hoyo);
  rellenar(c, fondo);
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(236,255,250,.85)';
  c.stroke(espuma);
  c.restore();
  c.lineWidth = 1.6;
  c.strokeStyle = '#a88a5e';
  c.stroke(hoyo);
  c.beginPath();
  for (const s of celdas) {
    const x = xDe(s),
      y = yDe(s),
      q = azar(x * 3.1 + y * 7.9);
    if (q > 0.5) continue;
    const [sx, sy] = P((x + 0.3 + q) * U, (y + 0.4 + q * 0.4) * U, NIVEL_DEL_AGUA);
    c.moveTo(sx - 10, sy);
    c.quadraticCurveTo(sx, sy - 4, sx + 10, sy);
  }
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(240,255,252,.6)';
  c.stroke();
}

export function calleDe(celdas: Celdas, z: number): Capas {
  const borde = contorno(celdas, { margen: 0.07 });
  return [
    ['rgba(92,140,92,.55)', trazar(contorno(celdas, { margen: 0.01 }), z)],
    ['#d3b07c', trazar(borde, z - 2.4)],
    ['#f3dfb4', trazar(borde, z)],
    ['#fbeccb', trazar(contorno(celdas, { margen: 0.2, radio: 0.42 }), z)],
  ];
}
export function pintarCalle(c: Lienzo, forma: Capas, celdas: Iterable<number>, z: number): void {
  rellenar(c, forma);
  for (const s of celdas) {
    const x = xDe(s),
      y = yDe(s);
    for (let k = 0; k < 5; k++) {
      const q = azar(x * 5.3 + y * 9.7 + k * 2.1),
        u = 0.2 + 0.6 * azar(x + y * 3.3 + k * 5.9),
        r = 2.4 + 3 * azar(q * 91),
        [sx, sy] = P((x + u) * U, (y + 0.2 + 0.6 * q) * U, z);
      ovalo(c, sx, sy + 0.8, r * 1.5, r * 0.8, '#d9bd8d');
      ovalo(c, sx, sy, r * 1.4, r * 0.7, k % 2 ? '#fff6e0' : '#efd7a8');
    }
  }
}

/** Rings of stones: from where to where, how many, their colors, and how much each ring is turned. */
const ANILLOS = [
  [66, 78, 26, ['#f6cfc4', '#fbe9d2'], 0],
  [52, 64.6, 20, ['#fbe9d2', '#f3dcbc', '#fdf0dc'], 0.4],
  [38, 50.6, 16, ['#f6cfc4', '#fdf0dc'], 0.1],
] as const;
export function pintarPlaza(c: Lienzo, { x, y }: Lugar, z: number): void {
  const [sx, sy] = P((x + 0.5) * U, (y + 0.5) * U, z),
    disco = (r: number, color: string, baja = 0): void =>
      ovalo(c, sx, sy + baja, r * R2, r / R2, color);
  disco(84, '#b98d6c', 4);
  disco(84, '#e6c4a0');
  disco(80, '#f7dfc2');
  disco(79, '#cfa584');
  for (const [r0, r1, n, colores, giro] of ANILLOS)
    for (let k = 0; k < n; k++) {
      const a0 = ((k + giro) / n) * TAU,
        a1 = ((k + 0.92 + giro) / n) * TAU;
      c.beginPath();
      c.ellipse(sx, sy, r1 * R2, r1 / R2, 0, a0, a1);
      c.ellipse(sx, sy, r0 * R2, r0 / R2, 0, a1, a0, true);
      c.closePath();
      c.fillStyle = colores[k % colores.length];
      c.fill();
    }
  disco(37, '#e9cba8');
}

export function huertaDe(celdas: Celdas, z: number): Capas {
  const borde = contorno(celdas, { margen: 0.03, radio: 0.2 });
  return [
    ['#7a4d3c', trazar(borde, z - 3)],
    ['#94603f', trazar(borde, z)],
  ];
}
export function pintarHuerta(c: Lienzo, forma: Capas, celdas: Iterable<number>, z: number): void {
  rellenar(c, forma);
  for (const s of celdas) {
    c.save();
    // Lying on the ground, one unit is one unit: the furrows are drawn as seen from above.
    c.transform(1, 0.5, -1, 0.5, ...P(xDe(s) * U, yDe(s) * U, z));
    placa(c, [3.4, 3.4, 41.2, 41.2], 9, '#b57a50');
    for (let k = 0; k < 4; k++) {
      placa(c, [7, 7.6 + k * 9.2, 34, 5], 2.5, '#8f5b3e');
      placa(c, [7, 6.4 + k * 9.2, 34, 2.2], 1.1, '#d29a6c');
    }
    c.restore();
  }
}
