/* The roof of a gem and the one of a workshop. */
import { poligono } from '../../../../drawings/pincel';
import { P, type Punto } from '../iso';
import type { Pieza } from './fachada';
import { tejas } from './tejas';
import { CREMA, VIDRIO, bola, cara, linea, sombra, trazo, type Lienzo } from './trazos';
import type { Lado } from './volumen';

/** A star of four points: something that shines. */
export function destello(c: Lienzo, x: number, y: number, r: number, ancho = r * 0.7): void {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + ancho, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - ancho, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}

/** Cut like a gem: its eaves, its belt and its table, and flat faces between them. */
export function techoDeGema(H: number): readonly Pieza[] {
  /** The corners that are seen of a square, and the middle of its two sides. */
  const anillo = (a: number, z: number) => ({
    i: P(-a, a, z),
    f: P(a, a, z),
    d: P(a, -a, z),
    mi: P(0, a, z),
    md: P(a, 0, z),
  });
  const alero = anillo(48, H - 4),
    cinto = anillo(40, H + 25),
    mesa = anillo(17, H + 60),
    fondo = P(-17, -17, H + 60);
  const caras: readonly (readonly [string, ...Punto[]])[] = [
    ['#c8026a', alero.d, cinto.d, alero.md],
    ['#a80058', cinto.d, cinto.f, alero.md],
    ['#bd0263', alero.md, cinto.f, alero.f],
    ['#b0035f', cinto.d, mesa.d, cinto.md],
    ['#d30a72', mesa.d, mesa.f, cinto.md],
    ['#c20567', mesa.f, cinto.f, cinto.md],
    ['#e90a74', alero.i, cinto.i, alero.mi],
    ['#ff4fae', cinto.i, cinto.f, alero.mi],
    ['#e0046b', alero.mi, cinto.f, alero.f],
    ['#ff7cc4', cinto.i, mesa.i, cinto.mi],
    ['#ff9ad3', mesa.i, mesa.f, cinto.mi],
    ['#f637a8', mesa.f, cinto.f, cinto.mi],
    ['#ffc4e4', mesa.i, mesa.f, mesa.d, fondo],
  ];
  const aristas: readonly (readonly Punto[])[] = [
    [cinto.i, cinto.f, cinto.d],
    [mesa.i, mesa.f, mesa.d],
    [cinto.f, mesa.f],
    [cinto.f, alero.f],
    [cinto.i, alero.mi, cinto.f, alero.md, cinto.d],
    [mesa.i, cinto.mi, mesa.f, cinto.md, mesa.d],
  ];
  const debajo = anillo(48, H - 9);
  return [
    {
      x: 0,
      y: -H,
      quieta: true,
      dibujar: (c) =>
        cara(c, [debajo.i, debajo.f, debajo.d, alero.d, alero.f, alero.i], '#8c0a55', 2.2),
    },
    ...caras.map(([color, ...puntos]): Pieza => ({
      x: puntos.reduce((n, p) => n + p[0], 0) / puntos.length,
      y: puntos.reduce((n, p) => n + p[1], 0) / puntos.length,
      dibujar: (c) => cara(c, puntos, color, 0.8, color),
    })),
    {
      x: 0,
      y: -H,
      quieta: true,
      dibujar(c) {
        poligono(c, [alero.i, alero.f, alero.d, cinto.d, mesa.d, fondo, mesa.i, cinto.i]);
        trazo(c, 2.4);
        for (const a of aristas) linea(c, a, 1.1, 'rgba(255,226,242,.72)');
        const [x, y] = P(-24, 31, H + 35);
        c.fillStyle = 'rgba(255,255,255,.9)';
        destello(c, x, y, 7);
        destello(c, x + 11, y + 14, 3.6);
      },
    },
  ];
}

/** A gable of tiles. Its ridge goes along the wall of the door. */
export function techoDeTaller(H: number, lado: Lado): readonly Pieza[] {
  const alSol = lado === 'i',
    /** Along the wall of the door, out of it, and up. */
    pt = (a: number, b: number, z: number): Punto => (alSol ? P(a, b, z) : P(b, a, z)),
    e = 47,
    ex = 48,
    alto = 45,
    pared = alSol ? sombra('#d3ece3', 0.27) : '#d3ece3',
    // The light of the slope is that of its wall; the gable looks the other way.
    crema = sombra(CREMA, 0.2),
    [O, Q, R, S] = [pt(-ex, e, H - 6), pt(ex, e, H - 6), pt(ex, 0, H + alto), pt(-ex, 0, H + alto)];

  function hastial(c: Lienzo): void {
    cara(c, [pt(38, 38, H), pt(38, -38, H), pt(38, 0, H + alto - 7)], pared, 2);
    for (let z = 7; z < alto - 8; z += 7) {
      const m = 38 * (1 - z / (alto - 7));
      linea(c, [pt(38, m, H + z), pt(38, -m, H + z)], 1.1, sombra(pared, 0.22));
    }
    c.save();
    c.transform(1, alSol ? -0.5 : 0.5, 0, 1, ...pt(38, 0, H + 15));
    bola(c, 0, 0, 8.6, alSol ? sombra(CREMA) : CREMA, 1.4);
    bola(c, 0, 0, 5.8, VIDRIO, 0.9);
    c.beginPath();
    c.moveTo(-6, 0);
    c.lineTo(6, 0);
    c.moveTo(0, -6);
    c.lineTo(0, 6);
    trazo(c, 1.6, CREMA);
    c.restore();
  }
  function cumbrera(c: Lienzo): void {
    const tramo = (k: number, corto: number): readonly [Punto, Punto] => [
      pt(-ex + (k * ex) / 4 + corto, 0, H + alto + 1),
      pt(-ex + ((k + 1) * ex) / 4 - corto, 0, H + alto + 1),
    ];
    for (let k = 0; k < 8; k++) linea(c, tramo(k, 0), 8.4);
    for (let k = 0; k < 8; k++) {
      const [a, b] = tramo(k, 1.4);
      linea(c, [a, b], 5, k % 2 ? '#3b8f86' : '#46a093');
      linea(
        c,
        [
          [a[0], a[1] - 1.4],
          [b[0], b[1] - 1.4],
        ],
        1.2,
        '#a5e0cf',
      );
    }
  }
  return [
    { ...en(pt(38, 0, H + 14)), dibujar: hastial },
    {
      ...en(pt(0, e / 2, H + alto / 2)),
      dibujar(c) {
        const borde = [O, Q, R, S],
          largo = Math.hypot(e, alto + 6),
          tamano = { an: 12, al: 9.4 };
        cara(
          c,
          [Q, R, pt(ex, -e, H - 6), pt(ex, -e, H - 11), pt(ex, 0, H + alto - 7), pt(ex, e, H - 11)],
          alSol ? crema : CREMA,
          2,
        );
        cara(c, [O, Q, pt(ex, e, H - 11), pt(-ex, e, H - 11)], alSol ? CREMA : crema, 2);
        poligono(c, borde);
        trazo(c, 4.4);
        if (alSol)
          tejas(c, borde, O, [Q, ex * 2], [S, largo], '#4fb0a0', { ...tamano, semilla: 3 });
        else
          tejas(c, borde, Q, [O, ex * 2], [R, largo], sombra('#4fb0a0', 0.2), {
            ...tamano,
            semilla: 5,
          });
        cumbrera(c);
      },
    },
  ];
}
const en = ([x, y]: Punto): { readonly x: number; readonly y: number } => ({ x, y });
