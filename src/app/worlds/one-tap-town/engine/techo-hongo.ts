/* The roof of the mushroom houses: one soft hat, over as many pieces as there are together. */
import { azar, limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { centro, type Parte } from './huella';
import type { Celda } from './tablero';
import { punto } from './tablero';
import { ESQUINAS, abiertos, enLoAbierto, nudo, type Nudo } from './techo';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { giro, tintar, type Linea } from './trazos';

const N = 12;
const ROJO = '#d9603f',
  SOMBRA = '#bd4a3a',
  LUZ = '#ea8763';
/** Where the white spots are, and how big. */
const LUNARES = [
  [0.5, 0.5, 0.1],
  [0.24, 0.72, 0.075],
  [0.74, 0.76, 0.085],
  [0.78, 0.3, 0.065],
  [0.2, 0.3, 0.06],
  [0.5, 0.86, 0.055],
  [0.9, 0.55, 0.05],
  [0.08, 0.52, 0.05],
] as const;

type EnElTecho = (u: number, v: number) => Nudo;
/** Goes up from 0 at the edge to 1 in the middle, and it is already flat when it gets there. */
const loma = (x: number): number => (x >= 0.5 ? 1 : 1 - (1 - 2 * x) ** 2);

/** The soft hat, as a function: the same point gives the same height in the two pieces that share it. */
function sombrero(c: Celda, d: Dibujo, h0: number): EnElTecho {
  const lado = abiertos(d),
    alto = d.torre ? 74 : 47,
    // The corners where there is nobody, and the ones where the roof goes around an elbow.
    sueltas = ESQUINAS.filter((_, i) => !lado[i] && !lado[(i + 3) % 4]),
    codos = ESQUINAS.filter((_, i) => lado[i] && lado[(i + 3) % 4] && !d.rincones[i]),
    entreAltas = ESQUINAS.filter(
      (_, i) => d.techo[i] === 2 && d.techo[(i + 3) % 4] === 2 && !d.rincones[i],
    );
  const sube = (u: number, v: number): number => {
    let k = 1;
    [v, 1 - u, 1 - v, u].forEach((lejos, i) => {
      if (!lado[i]) k *= loma(lejos);
    });
    for (const [a, b] of codos) k *= loma(Math.min(0.5, Math.hypot(u - a, v - b)));
    return k;
  };
  return (u, v) => {
    let [x, y] = punto(c, u, v);
    const mete = (cuanto: number): void => {
      x += (c.x - x) * cuanto;
      y += (c.y - y) * cuanto;
    };
    // A corner with nobody around is round.
    for (const [a, b] of sueltas)
      mete(0.27 * (1 - loma(Math.abs(u - a))) * (1 - loma(Math.abs(v - b))));
    // In the elbow between two taller walls the corner stays behind them.
    for (const [a, b] of entreAltas) mete(0.24 * Math.max(0, 1 - Math.hypot(u - a, v - b) / 0.3));
    const k = sube(u, v);
    return nudo(x, y, h0 + alto * (d.torre ? k ** 0.8 : Math.sqrt(k)));
  };
}
/** A round patch over the roof. */
const mancha = (en: EnElTecho, u: number, v: number, r: number): Nudo[] =>
  Array.from({ length: 20 }, (_, k) => {
    const a = (k / 20) * TAU;
    return en(limitar(u + Math.cos(a) * r, 0, 1), limitar(v + Math.sin(a) * r, 0, 1));
  });
/** Which way the light comes from, inside this piece: they are all turned. */
function haciaLaLuz(c: Celda): Punto {
  const o = punto(c, 0.5, 0.5);
  let mejor: Punto = [0, 0],
    menos = Infinity;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU,
      q = punto(c, 0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3),
      x = q[0] - o[0] + (q[1] - o[1]) * 0.25;
    if (x < menos) [menos, mejor] = [x, [Math.cos(a), Math.sin(a)]];
  }
  return mejor;
}

const pintar = (ctx: Lienzo, puntos: readonly Nudo[], color: string): void => {
  ctx.beginPath();
  for (const o of puntos) ctx.lineTo(...o.p);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
};

export function techoHongo(c: Celda, d: Dibujo, h0: number): Parte[] {
  return [{ ...centro(c, h0 + 10), dibujar: (ctx) => dibujar(ctx, c, d, h0) }];
}

function dibujar(ctx: Lienzo, c: Celda, d: Dibujo, h0: number): void {
  const en = sombrero(c, d, h0),
    lado = abiertos(d),
    abierto = enLoAbierto(c, lado),
    m = Array.from({ length: N + 1 }, (_, j) =>
      Array.from({ length: N + 1 }, (_, i) => en(i / N, j / N)),
    ),
    cuadro = (j: number, i: number) => [m[j][i], m[j][i + 1], m[j + 1][i + 1], m[j + 1][i]];
  /** If that bit of the roof looks at us. Outside, it does only where the roof goes on. */
  const seVe = (j: number, i: number): boolean => {
    if (j < 0) return lado[0];
    if (i >= N) return lado[1];
    if (j >= N) return lado[2];
    if (i < 0) return lado[3];
    const [a, b, e, f] = cuadro(j, i);
    return giro(a.p, b.p, e.p) + giro(a.p, e.p, f.p) > 0;
  };
  const linea = (p: Nudo, q: Nudo, baja = 0): Linea => [
    [p.p[0], p.p[1] + baja],
    [q.p[0], q.p[1] + baja],
    !!(abierto(p) | abierto(q)),
  ];

  const vistos: Nudo[][] = [],
    tinta: Linea[] = [],
    borde: [Nudo, Nudo][] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [a, b, e, f] = cuadro(j, i);
      if (j === 0 && !lado[0]) borde.push([a, b]);
      if (i === N - 1 && !lado[1]) borde.push([b, e]);
      if (j === N - 1 && !lado[2]) borde.push([e, f]);
      if (i === 0 && !lado[3]) borde.push([f, a]);
      if (!seVe(j, i)) continue;
      vistos.push([a, b, e, f]);
      if (!seVe(j - 1, i)) tinta.push(linea(a, b));
      if (!seVe(j, i + 1)) tinta.push(linea(b, e));
      if (!seVe(j + 1, i)) tinta.push(linea(e, f));
      if (!seVe(j, i - 1)) tinta.push(linea(f, a));
    }
  const deCerca = borde.filter(([p, q]) => p.x > q.x);

  // The gills, under the edge that looks at us.
  tintar(
    ctx,
    deCerca.map(([p, q]) => linea(p, q, 6)),
    4.8,
  );
  banda(ctx, deCerca, 6, '#e8c79c');
  tintar(ctx, tinta, 5);
  ctx.beginPath();
  for (const q of vistos) {
    q.forEach((o, k) => (k ? ctx.lineTo(...o.p) : ctx.moveTo(...o.p)));
    ctx.closePath();
  }
  ctx.fillStyle = ctx.strokeStyle = ROJO;
  ctx.lineWidth = 1.2;
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  const [lu, lv] = haciaLaLuz(c);
  if (lado.some(Boolean)) banda(ctx, deCerca, -7, SOMBRA);
  else {
    // One alone has its shade like a moon: all of it, but a circle on the side of the light.
    ctx.beginPath();
    ctx.rect(-4000, -4000, 8000, 8000);
    mancha(en, 0.5 + lu * 0.13, 0.5 + lv * 0.13, 0.46).forEach((o, k) =>
      k ? ctx.lineTo(...o.p) : ctx.moveTo(...o.p),
    );
    ctx.closePath();
    ctx.fillStyle = SOMBRA;
    ctx.fill('evenodd');
  }
  pintar(ctx, mancha(en, 0.5 + lu * 0.2, 0.5 + lv * 0.2, 0.17), LUZ);
  ctx.restore();

  LUNARES.forEach(([u, v, r], k) => {
    const du = (azar(c.id * 3 + k) - 0.5) * 0.12,
      dv = (azar(c.id * 5 + k) - 0.5) * 0.12,
      lunar = mancha(en, u + du, v + dv, r);
    if (giro(lunar[0].p, lunar[7].p, lunar[14].p) > 0) pintar(ctx, lunar, '#fff1dc');
  });
}
/** A strip along the edge, `alto` down from it or up. */
function banda(
  ctx: Lienzo,
  borde: readonly (readonly [Nudo, Nudo])[],
  alto: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [p, q] of borde) {
    ctx.moveTo(...p.p);
    ctx.lineTo(...q.p);
    ctx.lineTo(q.p[0], q.p[1] + alto);
    ctx.lineTo(p.p[0], p.p[1] + alto);
    ctx.closePath();
  }
  ctx.fill();
}
