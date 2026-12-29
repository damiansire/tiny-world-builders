/* An island, painted once in its own picture: rock, ground, water, paths, shadows. */
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import { ALTO, K, LARGO, cajaDe, contornos, dentro, hash, recorrer, ruido, ultimo } from './suelo';
import { cajaDeEscalera, cajaDePlaza, cajaDeSilvestre, cajaDeSombra, seTocan } from './parche';
import type {
  Caja,
  Camino,
  Escalera,
  Isla,
  Lienzo,
  Linea,
  Loma,
  Paso,
  Plaza,
  Punto,
  Silvestre,
} from './tipos';

/** What is painted on one level of an island: its ground, or its terraces. */
export interface Nivel {
  readonly agua: readonly Linea[];
  readonly honda: readonly Linea[];
  readonly caminos: readonly Camino[];
  readonly plazas: readonly Plaza[];
  readonly sombras: readonly Sombra[];
  readonly silvestre: readonly Silvestre[];
}
export interface Capa {
  readonly bajo: Nivel;
  readonly alto: Nivel;
  /** With where each one is seen: the terrace can be in front of it. */
  readonly escaleras: readonly (readonly [Escalera, Ventanas])[];
}
/** The shadow of something: a shape of its own, or an ellipse. */
export interface Sombra {
  readonly x: number;
  readonly y: number;
  readonly poli?: readonly Punto[];
  readonly rx?: number;
  readonly ry?: number;
}

export const HIERBA = {
  base: '#a3cf90',
  clara: '#b6dc9e',
  sol: '#c9e8ad',
  media: '#92c388',
  honda: '#7fb584',
  mata: '#5f9f76',
  labio: '#6cab78',
  labioHondo: '#4f8d6b',
};
export const ROCA = ['#f3e6ea', '#dfcbd9', '#c6aeca', '#a991b6', '#8a74a1', '#6c598b', '#514374'];
const TIERRA = ['#c79a72', '#a97a58', '#855a49'];
export const SOMBRA = 'rgba(24, 58, 92, 0.3)';
const AGUA = {
  base: '#58c0cb',
  honda: '#3da5bb',
  clara: '#93e0de',
  espuma: '#f1fbf6',
  orilla: '#ecd9a9',
  barro: '#a5825f',
};

/** Whether something is seen in what is being painted now. When it is all of the island, everything is. */
type SeVe = (c: Caja) => boolean;
const todo: SeVe = () => true;

/** A line of the ground, where it is seen. */
export const pantalla = (l: Linea, z = 0): Linea => l.map(([x, y]) => [x, y * K - z]);
/** A closed line through the middle of each side: no corners. */
export function curva(l: Linea, camino = new Path2D()): Path2D {
  const n = l.length,
    m = (a: Punto, b: Punto): Punto => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  camino.moveTo(...m(l[n - 1], l[0]));
  for (let k = 0; k < n; k++) camino.quadraticCurveTo(l[k][0], l[k][1], ...m(l[k], l[(k + 1) % n]));
  camino.closePath();
  return camino;
}
export const conHoyos = (l: Linea, hoyos: readonly Linea[], z = 0): Path2D => {
  const p = curva(pantalla(l, z));
  for (const h of hoyos) curva(pantalla(h, z), p);
  return p;
};

/** Shapes, filled with `evenodd`: what is seen of something is inside all of them. Without any, it is seen whole. */
export type Ventanas = readonly Path2D[];
export function por<T>(ctx: Lienzo, ventanas: Ventanas, dibujar: () => T): T {
  if (!ventanas.length) return dibujar();
  ctx.save();
  for (const v of ventanas) ctx.clip(v, 'evenodd');
  const r = dibujar();
  ctx.restore();
  return r;
}

/** The meadow is one picture that repeats: painting an island is filling its shape with it. */
const TW = 1200,
  TH = 672;
let hierba: { c: HTMLCanvasElement; e: number } | null = null;
function hacerHierba(): { c: HTMLCanvasElement; e: number } {
  const e = 1.6,
    c = document.createElement('canvas');
  c.width = TW * e;
  c.height = TH * e;
  const x = c.getContext('2d')!;
  x.scale(e, e);
  x.fillStyle = HIERBA.base;
  x.fillRect(0, 0, TW, TH);
  const paso = 12,
    m = 3,
    nx = TW / paso + 2 * m + 1,
    ny = TH / paso + 2 * m + 1;
  const campo = new Float32Array(nx * ny);
  const manchas = (signo: number, iso: number, color: string, s: number): void => {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const u = (i - m) * paso,
          v = (j - m) * paso;
        const r =
          ruido(u / 120, v / 67.2, s, 10, 10) * 0.66 + ruido(u / 50, v / 28, s + 1, 24, 24) * 0.34;
        campo[j * nx + i] = !i || !j || i === nx - 1 || j === ny - 1 ? -9 : signo * r;
      }
    x.fillStyle = color;
    for (const l of contornos(campo, iso, {
      nx,
      ny,
      cx: paso,
      cy: paso,
      x0: -m * paso,
      y0: -m * paso,
    }))
      x.fill(curva(l));
  };
  manchas(-1, -0.4, HIERBA.media, 5);
  manchas(-1, -0.29, HIERBA.honda, 5);
  manchas(1, 0.57, HIERBA.clara, 5);
  manchas(1, 0.69, HIERBA.sol, 5);
  // Three blades together, by the hundred, in the tones of the ground: from afar they are its texture.
  const tonos = [HIERBA.mata, HIERBA.honda, HIERBA.sol, HIERBA.media];
  for (let k = 0; k < 1500; k++) {
    const px = hash(k, 1, 4) * TW,
      py = hash(k, 2, 4) * TH,
      h = 4 + hash(k, 3, 4) * 6;
    x.globalAlpha = 0.45 + 0.4 * hash(k, 9, 4);
    x.strokeStyle = tonos[Math.floor(hash(k, 4, 4) * tonos.length)];
    x.lineWidth = 1.5;
    x.lineCap = 'round';
    for (const ox of px < 14 ? [0, TW] : px > TW - 14 ? [0, -TW] : [0])
      for (const oy of py < 14 ? [0, TH] : [0]) {
        x.beginPath();
        for (const d of [-1, 0, 1]) {
          x.moveTo(px + ox + d * 1.4, py + oy);
          x.quadraticCurveTo(
            px + ox + d * 1.6,
            py + oy - h * 0.6,
            px + ox + d * (2.5 + h * 0.35),
            py + oy - h * (d ? 0.8 : 1.15),
          );
        }
        x.stroke();
      }
  }
  x.globalAlpha = 1;
  return { c, e };
}
function hierbaDe(ctx: Lienzo): CanvasPattern {
  hierba ??= hacerHierba();
  const p = ctx.createPattern(hierba.c, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(1 / hierba.e));
  return p;
}

/** Outwards at each point of a clockwise line, seen on the screen. */
export function normales(l: Linea): Linea {
  const n = l.length;
  return l.map((_, k) => {
    const a = l[(k + n - 2) % n],
      b = l[(k + 2) % n],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1;
    return [dy / d, -dx / d];
  });
}
/** The parts of the line that look at us, as lists of indices. */
export function frentes(n: Linea, tope = 0.06): number[][] {
  const m = n.length,
    r: number[][] = [];
  const k0 = n.findIndex((p, k) => p[1] <= tope && n[(k + 1) % m][1] > tope);
  if (k0 < 0) return n[0][1] > tope ? [n.map((_, k) => k)] : [];
  let este: number[] | null = null;
  for (let q = 1; q <= m; q++) {
    const k = (k0 + q) % m;
    if (n[k][1] > tope) (este ??= []).push(k);
    else if (este) {
      r.push(este);
      este = null;
    }
  }
  if (este) r.push(este);
  return r.filter((x) => x.length > 2);
}

/**
 * The rock under a line: columns that go down and in, cut in flat faces, each with the light it gets. The sun is
 * always up on the left.
 */
/** One ring of the rock: how far down, and how much it goes in, to the sides and to the back. */
export type Anillo = readonly [baja: number, entra: number, entraAtras?: number];
interface Roca {
  readonly fondo: number;
  readonly centro: Punto;
  readonly semilla: number;
  readonly anillos: readonly Anillo[];
  readonly tinta?: number;
  readonly claro?: number;
  readonly recto?: boolean;
}
export const conMargen = ({ x0, y0, x1, y1 }: Caja, m: number): Caja => ({
  x0: x0 - m,
  y0: y0 - m,
  x1: x1 + m,
  y1: y1 + m,
});
/** One of its flat faces, that is painted after the ones with a smaller `y`. */
interface Cara {
  readonly p: Linea;
  readonly y: number;
  readonly r: number;
  readonly luz: number;
  readonly q: number;
  readonly semilla: number;
}
export function roca(ctx: Lienzo, linea: Linea, como: Roca, seVe = todo): void {
  pintarCaras(ctx, carasDe(linea, como, seVe), como.tinta);
}
function carasDe(
  linea: Linea,
  { fondo, centro, semilla, anillos, tinta = 6, claro = 0, recto = false }: Roca,
  seVe: SeVe,
): Cara[] {
  const n = linea.length,
    norm = normales(linea);
  const x0 = Math.min(...linea.map((p) => p[0])),
    x1 = Math.max(...linea.map((p) => p[0])),
    medio = (x0 + x1) / 2,
    ancho = (x1 - x0) / 2;
  // A face of the rock belongs to a place, not to a number of the line: if the island grows on one side, the rest stays.
  const columnas: number[] = [],
    suya: number[] = [];
  linea.forEach((p, k) => {
    const c = Math.floor((p[0] + 9000) / 33) * 7919 + Math.floor((p[1] + 9000) / 40) * 104729;
    if (c !== ultimo(suya) || !k) {
      columnas.push(k);
      suya.push(c);
    }
  });
  const pts = columnas.map((k, i) => {
    const q = suya[i],
      p = linea[k],
      punta = Math.sqrt(Math.max(0, 1 - ((p[0] - medio) / ancho) ** 2));
    const D = recto
      ? fondo
      : fondo *
        (0.5 + 0.5 * punta) *
        (0.7 + 0.42 * ruido(p[0] / 120, p[1] / 150, 12) + 0.16 * (hash(q, semilla, 13) - 0.5));
    return anillos.map(([f, g, gy = g], r): Punto => {
      const tiembla = r ? Math.min(9, fondo * 0.06) : 0;
      return [
        p[0] + (centro[0] - p[0]) * g + (hash(q, r, semilla + 14) - 0.5) * tiembla * 1.6,
        p[1] + (centro[1] - p[1]) * gy + D * f + (hash(q, r, semilla + 15) - 0.5) * tiembla * 1.4,
      ];
    });
  });
  const caras: Cara[] = [];
  columnas.forEach((k, i) => {
    const q = suya[i],
      s = (i + 1) % columnas.length,
      nn = norm[(k + 1) % n];
    if (nn[1] < -0.35) return;
    for (let r = anillos.length - 2; r >= 0; r--) {
      const a = pts[i][r],
        b = pts[s][r],
        c = pts[s][r + 1],
        d = pts[i][r + 1];
      const luz =
        -nn[0] * 1.5 + nn[1] * 0.35 + (hash(q, r, semilla + 16) - 0.5) * 1.1 + claro - r * 0.42;
      if (!seVe(conMargen(cajaDe([a, b, c, d]), tinta))) continue;
      // A straight wall hides all that is behind its edge, down to its foot.
      const y = recto
        ? (pts[i][0][1] + pts[s][0][1]) / 2 + r / 100
        : (a[1] + b[1]) / 2 + (r ? 0 : 0.5);
      caras.push({ p: [a, b, c, d], y, r, luz, q, semilla });
    }
  });
  return caras;
}
function pintarCaras(ctx: Lienzo, caras: Cara[], tinta = 6): void {
  caras.sort((a, b) => a.y - b.y || b.r - a.r);
  const ruta = (p: Linea): void => {
    ctx.beginPath();
    for (const [x, y] of p) ctx.lineTo(x, y);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = tinta;
  for (const c of caras) {
    ruta(c.p);
    ctx.stroke();
  }
  for (const { p, r, luz, q, semilla } of caras) {
    const tono = (v: number) =>
      ROCA[Math.max(0, Math.min(ROCA.length - 1, Math.round(2.6 - v * 1.25)))];
    ruta(p);
    ctx.fillStyle = ctx.strokeStyle = tono(luz);
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    // Half of the faces break in two: a chip of light on the edge above it.
    if (hash(q, r, semilla + 17) > 0.45) {
      const [a, b, c, d] = p,
        u = 0.25 + 0.5 * hash(q, r, semilla + 18),
        m: Punto = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      ruta(hash(q, r, semilla + 19) > 0.5 ? [a, m, d] : [m, b, c]);
      ctx.fillStyle = tono(luz + (hash(q, r, semilla + 20) > 0.4 ? 0.8 : -0.8));
      ctx.fill();
    }
  }
}

/** The strip that hangs from the edge of the meadow, and the earth that shows under it. */
function borde(
  ctx: Lienzo,
  linea: Linea,
  { tierra = 24, labio = 11 }: { tierra?: number; labio?: number } = {},
  seVe = todo,
): void {
  const norm = normales(linea);
  for (const t of frentes(norm)) {
    if (!seVe(conMargen(cajaDe(t.map((k) => linea[k])), 3 * tierra))) continue;
    const fin = (q: number) => Math.min(1, Math.min(q, t.length - 1 - q) / 3.5);
    const tira = (alto: (k: number, u: number) => number): Path2D => {
      const p = new Path2D();
      t.forEach((k, q) => (q ? p.lineTo(...linea[k]) : p.moveTo(...linea[k])));
      for (let q = t.length - 1; q > 0; q--) {
        const a = linea[t[q]],
          b = linea[t[q - 1]];
        for (const u of [0, 0.5])
          p.lineTo(
            a[0] + (b[0] - a[0]) * u,
            a[1] +
              (b[1] - a[1]) * u +
              alto((a[0] + (b[0] - a[0]) * u) / 7.5 + a[1] / 31, fin(q - u)),
          );
      }
      p.closePath();
      return p;
    };
    const onda = (s: number, f: number) => (k: number, u: number) =>
      u * (ruido(k * f, 0, s) * 1.1 + 0.45);
    const suelo = tira((k, u) => tierra * onda(31, 0.42)(k, u)),
      sueloHondo = tira(
        (k, u) => tierra * (onda(31, 0.42)(k, u) + 0.32 * u * ruido(k * 1.3, 0, 33)),
      );
    ctx.fillStyle = TIERRA[2];
    ctx.fill(sueloHondo);
    ctx.fillStyle = TIERRA[1];
    ctx.fill(suelo);
    ctx.fillStyle = TIERRA[0];
    ctx.fill(tira((k, u) => tierra * 0.62 * onda(35, 0.5)(k, u)));
    const cuelga = tira((k, u) => u * labio * (0.55 + 1.15 * ruido(k * 0.8, 0, 34)));
    ctx.strokeStyle = 'rgba(43, 27, 51, 0.55)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke(cuelga);
    ctx.fillStyle = HIERBA.labio;
    ctx.fill(cuelga);
  }
}

/** Blades along the edge: against the sky at the back, hanging over the rock in front. */
export function flecos(
  ctx: Lienzo,
  linea: Linea,
  semilla: number,
  alto = 1,
  atras: boolean | null = null,
  seVe = todo,
): void {
  const norm = normales(linea),
    n = linea.length,
    largo = 24 * alto;
  const tonos: [string, Path2D][] = [
    [HIERBA.labioHondo, new Path2D()],
    [HIERBA.mata, new Path2D()],
    [HIERBA.clara, new Path2D()],
    [HIERBA.labio, new Path2D()],
  ];
  for (let k = 0; k < n; k++)
    for (let v = 0; v < 3; v++) {
      if (
        hash(k, v, semilla + 40) < (atras ? 0.4 : 0.22) ||
        (atras !== null && atras !== norm[k][1] < 0.1)
      )
        continue;
      const u = hash(k, v, semilla + 41),
        a = linea[k],
        b = linea[(k + 1) % n],
        x = a[0] + (b[0] - a[0]) * u,
        y = a[1] + (b[1] - a[1]) * u;
      if (!seVe({ x0: x - largo, y0: y - largo, x1: x + largo, y1: y + largo })) continue;
      const [nx, ny] = norm[k],
        h = (6 + 10 * hash(k, v, semilla + 42)) * alto,
        p = tonos[Math.floor(hash(k, v, semilla + 43) * 4)][1];
      const punta = ny > 0.1 ? [nx * h * 0.7, h * 0.8] : [nx * h * 0.6, -h];
      for (const d of [-1, 0, 1]) {
        const px = x + d * 2.6,
          tx = px + punta[0] + d * h * 0.3,
          ty = y + punta[1] * (d ? 0.75 : 1);
        const g = atras ? 2.6 : 1.7;
        p.moveTo(px - g, y - ny * 2);
        p.quadraticCurveTo(px + punta[0] * 0.3 - 1, y + punta[1] * 0.6, tx, ty);
        p.quadraticCurveTo(px + punta[0] * 0.3 + 2, y + punta[1] * 0.5, px + g, y - ny * 2);
      }
    }
  if (atras) {
    ctx.strokeStyle = '#27474f';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (const [, p] of tonos) ctx.stroke(p);
  }
  for (const [c, p] of tonos) {
    ctx.fillStyle = c;
    ctx.fill(p);
  }
}

function enredaderas(ctx: Lienzo, linea: Linea, semilla: number, fondo: number, seVe: SeVe): void {
  const norm = normales(linea);
  for (let k = 0; k < linea.length; k++) {
    if (norm[k][1] < 0.3 || hash(k, semilla, 50) > 0.15) continue;
    const [x, y] = linea[k],
      l = (0.16 + 0.34 * hash(k, semilla, 51)) * Math.min(fondo, 230),
      raiz = hash(k, semilla, 52) < 0.3,
      hacia = (hash(k, semilla, 53) - 0.5) * 22;
    if (!seVe({ x0: x - 34, y0: y - 6, x1: x + 34, y1: y + l + 8 })) continue;
    ctx.lineCap = 'round';
    ctx.lineWidth = raiz ? 3.4 : 2.4;
    ctx.strokeStyle = raiz ? '#7a5346' : HIERBA.labioHondo;
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.bezierCurveTo(x + 6, y + l * 0.3, x + hacia - 8, y + l * 0.6, x + hacia, y + l);
    ctx.stroke();
    if (raiz) continue;
    for (let s = 0.12; s <= 1; s += 9 / l) {
      const px = x + hacia * s * s + 5 * Math.sin(s * 5),
        lado = Math.round((s * l) / 9) % 2 ? 1 : -1;
      ctx.fillStyle = hash(k, Math.round(s * 40), 54) > 0.45 ? HIERBA.labio : HIERBA.media;
      ctx.beginPath();
      ctx.ellipse(px + lado * 4.5, y + l * s, 5 * (1.15 - s * 0.5), 3.2, lado * 0.6, 0, TAU);
      ctx.fill();
    }
    if (hash(k, semilla, 55) > 0.6)
      for (const s of [0.35, 0.7, 1])
        bola(
          ctx,
          x + hacia * s * s + 3,
          y + l * s,
          3.4,
          hash(k, semilla, 56) > 0.5 ? '#ff9fc6' : '#ffd37a',
        );
  }
}

const PIEDRAS = ['#fdf1d4', '#f5e3bb', '#e9d2a2', '#f9e9c6'];
/** The stones of a path or of a square: all the ones of a color in one shape. */
interface Empedrado {
  readonly sombra: Path2D;
  readonly tonos: readonly Path2D[];
}
const nuevoEmpedrado = (): Empedrado => ({
  sombra: new Path2D(),
  tonos: PIEDRAS.map(() => new Path2D()),
});
function piedra(
  e: Empedrado,
  x: number,
  y: number,
  w: number,
  h: number,
  giro: number,
  n: number,
): void {
  const cos = Math.cos(giro),
    sin = Math.sin(giro),
    a = w / 2,
    b = h / 2,
    r = 5;
  const losa = (p: Path2D, baja: number): void => {
    const en = (u: number, v: number): Punto => [x + u * cos - v * sin, y + u * sin + v * cos];
    p.moveTo(...en(r - a, baja - b));
    p.lineTo(...en(a - r, baja - b));
    p.quadraticCurveTo(...en(a, baja - b), ...en(a, baja - b + r));
    p.lineTo(...en(a, baja + b - r));
    p.quadraticCurveTo(...en(a, baja + b), ...en(a - r, baja + b));
    p.lineTo(...en(r - a, baja + b));
    p.quadraticCurveTo(...en(-a, baja + b), ...en(-a, baja + b - r));
    p.lineTo(...en(-a, baja - b + r));
    p.quadraticCurveTo(...en(-a, baja - b), ...en(r - a, baja - b));
  };
  losa(e.sombra, 3.4);
  losa(e.tonos[Math.floor(hash(n, 3, 60) * 4)], 0);
}
function empedrar(ctx: Lienzo, todas: readonly Empedrado[]): void {
  ctx.fillStyle = '#bd9c6a';
  for (const { sombra } of todas) ctx.fill(sombra);
  PIEDRAS.forEach((color, k) => {
    ctx.fillStyle = color;
    for (const { tonos } of todas) ctx.fill(tonos[k]);
  });
}
/** A piece of a path, with the box where it is seen from the ground. */
interface Tramo {
  readonly caja: Caja;
  readonly linea: Path2D;
  readonly piedras: Empedrado;
}
/** How many rows of stones a piece has. */
const FILAS = 10,
  ENTRE_FILAS = 16.5;
/** A path never changes, it is another one: its hundreds of stones are laid only once. */
const rutas = new WeakMap<Camino, readonly Tramo[]>();
function rutaDe(c: Camino): readonly Tramo[] {
  const ya = rutas.get(c);
  if (ya) return ya;
  const { puntos } = c,
    suya = Math.round(puntos[0][0] * 7 + puntos[0][1]),
    filas = recorrer(puntos, ENTRE_FILAS),
    tramos: Tramo[] = [];
  let k = 0,
    // How far along the path its next point is.
    van = 0;
  for (let f = 0; f === 0 || f < filas.length; f += FILAS) {
    const linea = new Path2D(),
      piedras = nuevoEmpedrado(),
      suyos: Linea = [puntos[k]],
      hasta = f + FILAS < filas.length ? (f + FILAS) * ENTRE_FILAS : Infinity;
    // Each piece begins where the one before ends.
    while (k + 1 < puntos.length && van < hasta) {
      const a = puntos[k],
        b = puntos[++k];
      van += Math.hypot(b[0] - a[0], b[1] - a[1]);
      suyos.push(b);
    }
    suyos.forEach(([x, y], n) => (n ? linea.lineTo(x, y) : linea.moveTo(x, y)));
    if (suyos.length === 1) linea.lineTo(suyos[0][0] + 0.1, suyos[0][1]);
    filas.slice(f, f + FILAS).forEach((q, n) => empedrarFila(piedras, q, f + n, suya));
    const { x0, y0, x1, y1 } = cajaDe([
      ...suyos,
      ...filas.slice(f, f + FILAS).map((q): Punto => [q.x, q.y]),
    ]);
    tramos.push({
      caja: conMargen({ x0, y0: y0 * K, x1, y1: y1 * K }, 32),
      linea,
      piedras,
    });
  }
  rutas.set(c, tramos);
  return tramos;
}
/** Two stones, and then three. */
function empedrarFila(piedras: Empedrado, q: Paso, k: number, suya: number): void {
  const giro = Math.atan2(q.dy, q.dx),
    par = k % 2;
  for (const o of par ? [-15, 0.5, 15] : [-9, 8]) {
    const n = k * 7 + o + suya,
      corre = (hash(n, 1, 61) - 0.5) * 4;
    piedra(
      piedras,
      q.x - q.dy * o + q.dx * corre,
      q.y + q.dx * o + q.dy * corre,
      11.5 + hash(n, 2, 61) * 3,
      (par ? 12 : 14) + hash(n, 4, 61) * 2,
      giro + (hash(n, 5, 61) - 0.5) * 0.3,
      n,
    );
  }
}
/** Everything of a path is painted on the ground, that is, flattened. */
function pintarCaminos(
  ctx: Lienzo,
  caminos: readonly Camino[],
  todas: readonly Plaza[],
  seVe: SeVe,
): void {
  ctx.save();
  ctx.scale(1, K);
  ctx.lineCap = ctx.lineJoin = 'round';
  const suyas = caminos.map((c) => rutaDe(c).filter(({ caja }) => seVe(caja))),
    plazas = todas.filter((p) => seVe(cajaDePlaza(p, 0)));
  const redondel = ({ x, y, r }: Plaza, radio: number): void => {
    ctx.beginPath();
    ctx.arc(x, y, r + radio, 0, TAU);
  };
  for (const [ancho, color, dy] of [
    [53, HIERBA.mata, 0],
    [49, '#b08d60', 3],
    [46, '#dcc08a', 0],
  ] as const) {
    ctx.save();
    ctx.translate(0, dy);
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = ancho;
    for (const { linea } of suyas.flat()) ctx.stroke(linea);
    for (const p of plazas) {
      redondel(p, (ancho - 40) / 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const tramos of suyas)
    empedrar(
      ctx,
      tramos.map(({ piedras }) => piedras),
    );
  for (const p of plazas) {
    const { x, y, r } = p,
      piedras = nuevoEmpedrado();
    // The stones of the paths end where the square begins.
    redondel(p, 4);
    ctx.fillStyle = '#dcc08a';
    ctx.fill();
    for (let a = 14, f = 0; a < r - 4; a += 17, f++) {
      const cuantas = Math.max(5, Math.round((a * TAU) / 23));
      for (let k = 0; k < cuantas; k++) {
        const g = ((k + (f % 2) / 2) / cuantas) * TAU,
          n = f * 97 + k + Math.round(x);
        piedra(
          piedras,
          x + Math.cos(g) * a,
          y + Math.sin(g) * a,
          13,
          (a * TAU) / cuantas - 4,
          g,
          n,
        );
      }
    }
    empedrar(ctx, [piedras]);
    ctx.strokeStyle = '#c99a6a';
    ctx.lineWidth = 7;
    redondel(p, 1);
    ctx.stroke();
    ctx.translate(0, -2);
    ctx.strokeStyle = '#f7e6c2';
    ctx.lineWidth = 3;
    redondel(p, 1);
    ctx.stroke();
    ctx.translate(0, 2);
  }
  ctx.restore();
}

function pintarAgua(
  ctx: Lienzo,
  todas: readonly Linea[],
  todasLasHondas: readonly Linea[],
  seVe: SeVe,
): void {
  const cerca = (l: Linea): boolean => seVe(conMargen(cajaDe(l), 24)),
    lineas = todas.map((l) => pantalla(l)).filter(cerca),
    hondas = todasLasHondas.map((l) => pantalla(l)).filter(cerca);
  if (!lineas.length) return;
  const agua = new Path2D();
  for (const l of lineas) curva(l, agua);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = HIERBA.mata;
  ctx.lineWidth = 25;
  ctx.stroke(agua);
  ctx.strokeStyle = AGUA.orilla;
  ctx.lineWidth = 21;
  ctx.stroke(agua);
  ctx.strokeStyle = '#d8bf88';
  ctx.lineWidth = 9;
  ctx.stroke(agua);
  // The bank at the back is seen, because the water is a little lower than the ground.
  ctx.fillStyle = AGUA.barro;
  ctx.fill(agua, 'evenodd');
  ctx.clip(agua, 'evenodd');
  ctx.translate(0, 8);
  ctx.fillStyle = AGUA.base;
  ctx.fill(agua, 'evenodd');
  const hondo = new Path2D();
  for (const l of hondas) curva(l, hondo);
  ctx.fillStyle = AGUA.honda;
  ctx.fill(hondo, 'evenodd');
  ctx.strokeStyle = AGUA.clara;
  ctx.lineWidth = 9;
  ctx.stroke(agua);
  ctx.strokeStyle = AGUA.espuma;
  ctx.lineWidth = 3.4;
  ctx.stroke(agua);
  ctx.restore();
}

const FLORES = ['#ffffff', '#ffd25e', '#ff9cc4', '#c9a8f2', '#ff8f7a'];
/** What the meadow has where nobody built. It is flat on the picture of the island: nothing of it moves. */
function pintarSilvestre(
  ctx: Lienzo,
  cosas: readonly Silvestre[],
  sombra: string,
  seVe: SeVe,
): void {
  for (const cosa of cosas) {
    if (!seVe(cajaDeSilvestre(cosa))) continue;
    const { x, y, z, tipo, s } = cosa;
    const sy = y * K - z;
    if (tipo === 'mata') {
      for (let k = 0; k < 6; k++) {
        const px = x + (hash(s, k, 70) - 0.5) * 24,
          py = sy + (hash(s, k, 71) - 0.5) * 9,
          h = 8 + hash(s, k, 72) * 9;
        ctx.fillStyle = [HIERBA.mata, HIERBA.labio, HIERBA.sol, HIERBA.honda][
          Math.floor(hash(s, k, 73) * 4)
        ];
        ctx.beginPath();
        for (const d of [-1, 0, 1]) {
          ctx.moveTo(px + d * 2 - 1.6, py);
          ctx.quadraticCurveTo(
            px + d * 2,
            py - h * 0.6,
            px + d * (3 + h * 0.3),
            py - h * (d ? 0.8 : 1.1),
          );
          ctx.quadraticCurveTo(px + d * 3 + 1, py - h * 0.4, px + d * 2 + 1.6, py);
        }
        ctx.fill();
      }
    } else if (tipo === 'flores') {
      const color = FLORES[Math.floor(ruido(x / 260, y / 260, 74) * 4.99)];
      for (let k = 0; k < 7; k++) {
        const px = x + (hash(s, k, 75) - 0.5) * 34,
          py = sy + (hash(s, k, 76) - 0.5) * 15,
          r = 2.1 + hash(s, k, 77) * 1.2;
        ctx.strokeStyle = HIERBA.mata;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py + 6);
        ctx.lineTo(px, py);
        ctx.stroke();
        for (let a = 0; a < 4; a++)
          bola(
            ctx,
            px + Math.cos(a * 1.57 + 0.6) * r,
            py + Math.sin(a * 1.57 + 0.6) * r * 0.8,
            r * 0.9,
            color,
          );
        bola(ctx, px, py, r * 0.75, color === '#ffd25e' ? '#e98a3a' : '#ffc23d');
      }
    } else if (tipo === 'piedra') {
      for (let k = 0; k < 2; k++) {
        const w = (k ? 7 : 11) + hash(s, k, 78) * 5,
          px = x + k * 15,
          py = sy + k * 4;
        ctx.fillStyle = sombra;
        ctx.beginPath();
        ctx.ellipse(px + 5, py + 1, w * 1.15, w * 0.45, 0, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(px - w, py + 2);
        ctx.lineTo(px - w * 0.7, py - w * 0.7);
        ctx.lineTo(px + w * 0.1, py - w);
        ctx.lineTo(px + w * 0.8, py - w * 0.5);
        ctx.lineTo(px + w, py + 2);
        ctx.closePath();
        figura(ctx, ROCA[2], 2.6);
        ctx.fillStyle = ROCA[0];
        ctx.beginPath();
        ctx.moveTo(px - w * 0.6, py - w * 0.6);
        ctx.lineTo(px + w * 0.1, py - w * 0.9);
        ctx.lineTo(px + w * 0.2, py - w * 0.3);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      for (const [dx, h, r] of [
        [-5, 9, 6],
        [5, 6, 4.5],
      ]) {
        ctx.fillStyle = '#f7ead2';
        ctx.strokeStyle = TINTA;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x + dx - 2, sy - h, 4, h, 2);
        ctx.stroke();
        ctx.fill();
        ctx.fillStyle = '#e2674a';
        ctx.beginPath();
        ctx.moveTo(x + dx - r, sy - h);
        ctx.quadraticCurveTo(x + dx, sy - h - r * 2.1, x + dx + r, sy - h);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        bola(ctx, x + dx - 1, sy - h - r * 0.5, 1.2, '#fff3dd');
      }
    }
  }
}

function pintarSombras(ctx: Lienzo, todas: readonly Sombra[], z: number, seVe: SeVe): void {
  const sombras = todas.filter((s) => seVe(cajaDeSombra(s, z)));
  ctx.fillStyle = SOMBRA;
  // One shape for all: where two shadows meet it does not get darker.
  const p = new Path2D();
  for (const { x, y, rx = 0, ry = 0, poli } of sombras) {
    if (poli) {
      poli.forEach(([a, b], k) =>
        k ? p.lineTo(x + a, y * K - z + b) : p.moveTo(x + a, y * K - z + b),
      );
      p.closePath();
    } else {
      p.moveTo(x + rx * 1.35, y * K - z + ry * 0.35);
      p.ellipse(x + rx * 0.35, y * K - z + ry * 0.35, rx, ry, 0.12, 0, TAU);
    }
  }
  ctx.fill(p, 'nonzero');
}

function pintarEscalera(ctx: Lienzo, { x, y, dx, dy, w }: Escalera): void {
  const n = 6,
    largo = LARGO,
    h = ALTO / n,
    cx = (-dy * w) / 2,
    cy = (dx * w) / 2,
    orden = [...Array(n).keys()];
  if (dy < 0) orden.reverse();
  for (const k of orden) {
    const z = ALTO - (k + 0.6) * h,
      a = (k / n) * largo - 8,
      b = ((k + 1) / n) * largo - 8 + 1;
    const q = [
      [x + dx * a + cx, y + dy * a + cy],
      [x + dx * b + cx, y + dy * b + cy],
      [x + dx * b - cx, y + dy * b - cy],
      [x + dx * a - cx, y + dy * a - cy],
    ].map(([u, v]) => [u, v * K]);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = TINTA;
    const caras = q.map((u, i) => {
      const v = q[(i + 1) % 4],
        f = new Path2D();
      f.moveTo(u[0], u[1] - z);
      f.lineTo(v[0], v[1] - z);
      f.lineTo(v[0], v[1]);
      f.lineTo(u[0], u[1]);
      f.closePath();
      return f;
    });
    const techo = new Path2D();
    q.forEach(([u, v], i) => (i ? techo.lineTo(u, v - z) : techo.moveTo(u, v - z)));
    techo.closePath();
    for (const f of [...caras, techo]) ctx.stroke(f);
    ctx.fillStyle = '#c79d6c';
    for (const f of caras) ctx.fill(f);
    ctx.fillStyle = k % 2 ? '#f6e5bf' : '#fdf1d4';
    ctx.fill(techo);
  }
}

/** What is under water, path and plants of one level, in the order it is seen. */
function pintarNivel(
  ctx: Lienzo,
  capa: Nivel,
  recorte: Path2D | null,
  z: number,
  seVe: SeVe,
): void {
  const enSuNivel: SeVe = (c) => seVe({ ...c, y0: c.y0 - z, y1: c.y1 - z });
  ctx.save();
  if (recorte) ctx.clip(recorte, 'evenodd');
  ctx.translate(0, -z);
  pintarAgua(ctx, capa.agua, capa.honda, enSuNivel);
  pintarCaminos(ctx, capa.caminos, capa.plazas, enSuNivel);
  ctx.restore();
}

/** Whether a box is all of it on the grass, far from any edge. */
export function enElPasto({ puntos, hoyos }: Isla, { x0, y0, x1, y1 }: Caja): boolean {
  const m = 44,
    x = (x0 + x1) / 2,
    y = (y0 + y1) / 2 / K;
  return (
    dentro(puntos, x, y) &&
    !hoyos.some((h) => dentro(h, x, y)) &&
    [puntos, ...hoyos].every((l) =>
      l.every(([a, b]) => a < x0 - m || a > x1 + m || b * K < y0 - m || b * K > y1 + m),
    )
  );
}

/**
 * Who lays the shadows later asks for them in no color. With `zona`, only what is seen in that box is painted, and
 * the canvas has to be cut by it: what is there is the same as in the whole picture.
 */
export function pintarIsla(
  ctx: Lienzo,
  isla: Isla,
  capa: Capa,
  semilla: number,
  sombra = SOMBRA,
  zona: Caja | null = null,
): void {
  const seVe: SeVe = zona ? (c) => seTocan(c, zona) : todo,
    pasto = hierbaDe(ctx),
    linea = pantalla(isla.puntos),
    soloPasto = !!zona && enElPasto(isla, zona),
    arriba = soloPasto ? null : conHoyos(isla.puntos, isla.hoyos);
  // What is left out of a patch cannot leave its lines to what comes after.
  ctx.lineCap = ctx.lineJoin = 'round';
  if (arriba) pintarOrilla(ctx, isla, linea, semilla, seVe);
  ctx.fillStyle = pasto;
  if (arriba) {
    ctx.fill(arriba, 'evenodd');
    // The edge catches the light at the back and on the left, and loses it on the other side.
    ctx.save();
    ctx.clip(arriba, 'evenodd');
    ctx.strokeStyle = 'rgba(214, 240, 178, 0.75)';
    ctx.lineWidth = 15;
    ctx.translate(2, 3);
    ctx.stroke(arriba);
    ctx.restore();
  } else if (zona) ctx.fillRect(zona.x0, zona.y0, zona.x1 - zona.x0, zona.y1 - zona.y0);
  pintarNivel(ctx, capa.bajo, arriba, 0, seVe);
  ctx.save();
  if (arriba) ctx.clip(arriba, 'evenodd');
  pintarSombras(ctx, capa.bajo.sombras, 0, seVe);
  ctx.fillStyle = sombra;
  ctx.translate(20, 12);
  for (const { puntos, hoyos } of isla.lomas)
    if (seVe(conMargen(cajaDe(pantalla(puntos)), 20))) ctx.fill(conHoyos(puntos, hoyos), 'evenodd');
  ctx.restore();
  pintarSilvestre(ctx, capa.bajo.silvestre, sombra, seVe);
  for (const h of isla.hoyos) flecos(ctx, pantalla(h).reverse(), semilla + 5, 0.7, null, seVe);
  pintarLomas(ctx, isla.lomas, capa.alto, semilla, seVe);
  for (const [e, ventanas] of capa.escaleras)
    if (seVe(cajaDeEscalera(e))) por(ctx, ventanas, () => pintarEscalera(ctx, e));
  pintarSilvestre(ctx, capa.alto.silvestre, sombra, seVe);
  if (arriba) flecos(ctx, linea, semilla, 1, false, seVe);
}
/** The wall of a terrace. */
const MURO: Omit<Roca, 'semilla'> = {
  fondo: ALTO,
  centro: [0, 0],
  anillos: [
    [0, 0],
    [0.55, 0],
    [1, 0],
  ],
  tinta: 5,
  claro: 0.45,
  recto: true,
};
/**
 * All of them have the same height, so a wall is never seen over a top. First go the walls, from the back to the front:
 * the one of a pit is behind what stands in it, and behind the wall of the terrace. The tops cover what is left over.
 */
function pintarLomas(
  ctx: Lienzo,
  todas: readonly Loma[],
  capa: Nivel,
  semilla: number,
  seVe: SeVe,
): void {
  const lomas = todas.flatMap(({ puntos, hoyos }, k) => {
    const bordes = [puntos, ...hoyos].map((l) => pantalla(l, ALTO)),
      { x0, y0, x1, y1 } = conMargen(cajaDe(bordes[0]), 30);
    if (!seVe({ x0, y0, x1, y1: y1 + ALTO })) return [];
    return [{ bordes, techo: conHoyos(puntos, hoyos, ALTO), sem: semilla + 7 + k }];
  });
  pintarCaras(
    ctx,
    lomas.flatMap(({ bordes, sem }) =>
      bordes.flatMap((l) => carasDe(l, { ...MURO, semilla: sem }, seVe)),
    ),
    MURO.tinta,
  );
  for (const { bordes, techo, sem } of lomas) {
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 5;
    ctx.stroke(techo);
    for (const l of bordes) {
      borde(ctx, l, { tierra: 13, labio: 10 }, seVe);
      flecos(ctx, l, sem, 0.9, true, seVe);
    }
  }
  for (const { bordes, techo, sem } of lomas) {
    ctx.fillStyle = hierbaDe(ctx);
    ctx.fill(techo, 'evenodd');
    ctx.save();
    ctx.clip(techo, 'evenodd');
    ctx.fillStyle = 'rgba(226, 246, 184, 0.28)';
    ctx.fill(techo, 'evenodd');
    ctx.strokeStyle = 'rgba(224, 246, 186, 0.8)';
    ctx.lineWidth = 13;
    ctx.stroke(techo);
    // All of it in the same clip: to cut by this shape again takes as long as what is painted in it.
    pintarNivel(ctx, capa, null, ALTO, seVe);
    pintarSombras(ctx, capa.sombras, ALTO, seVe);
    ctx.restore();
    for (const l of bordes) flecos(ctx, l, sem, 0.8, false, seVe);
  }
}
/** Everything that is under the grass, and around it: the rock, what hangs from it, and the holes. */
function pintarOrilla(
  ctx: Lienzo,
  { centro: [cx, cy], fondo, hoyos }: Isla,
  linea: Linea,
  semilla: number,
  seVe: SeVe,
): void {
  const anillos: Anillo[] = [
    [0, 0],
    [0.15, 0.004, 0],
    [0.38, 0.05, 0.03],
    [0.62, 0.17, 0.08],
    [0.83, 0.36, 0.17],
    [1, 0.6, 0.3],
  ];
  roca(ctx, linea, { fondo, centro: [cx, cy * K - 14], semilla, anillos }, seVe);
  enredaderas(ctx, linea, semilla, fondo, seVe);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 6;
  ctx.stroke(curva(linea));
  borde(ctx, linea, {}, seVe);
  if (hoyos.length) {
    ctx.save();
    const h = new Path2D();
    for (const l of hoyos) curva(pantalla(l), h);
    ctx.clip(h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillRect(-4000, -4000, 8000, 8000);
    ctx.globalCompositeOperation = 'source-over';
    for (const l of hoyos) {
      const p = pantalla(l);
      roca(
        ctx,
        p,
        {
          fondo: fondo * 0.7,
          centro: p.reduce<Punto>(
            (a, q): Punto => [a[0] + q[0] / p.length, a[1] + q[1] / p.length],
            [0, 0],
          ),
          semilla,
          anillos: [
            [0, 0],
            [0.5, 0],
            [1, 0],
          ],
        },
        seVe,
      );
      borde(ctx, p, { tierra: 14 }, seVe);
    }
    ctx.restore();
  }
  flecos(ctx, linea, semilla, 1.15, true, seVe);
}
