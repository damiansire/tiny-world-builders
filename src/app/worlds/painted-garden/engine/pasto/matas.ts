/*
 * The tufts of grass and the brush. Each tuft is a list of blades: the atlas has them painted, and the wind
 * draws the same list bent. That is why a blade that moves begins and ends exactly on a painted one.
 */
import { limitar } from '../../../../drawings/azar';
import { TAU, mezclarColor } from '../../../../drawings/pincel';
import { crearHoja, soltarHoja } from '../lienzo';
import { azar } from '../numeros';
import type { Lienzo } from '../tipos';
import { CORTO, LARGO, PETALOS, PINCELES, TONOS } from './tintas';

/** How many different tufts there are of each kind, and to how many sides each one can lean. */
export const VARIOS = 6,
  FLUJOS = 5;
/** How much a blade goes to its side for each step that its tuft leans. */
const INCLINA = 0.24;
export const inclinacion = (flujo: number): number => (flujo - (FLUJOS - 1) / 2) * INCLINA;

/** Where it is born, where its point is from there, its width and how much lighter it is than its tuft. */
export type Brizna = readonly [
  x: number,
  y: number,
  dx: number,
  dy: number,
  ancho: number,
  tono: number,
];
export type Mata = readonly Brizna[];

function crearMata(corta: boolean, v: number): Mata {
  const n = corta ? 9 : 8;
  return Array.from({ length: n }, (_, k): Brizna => {
    const a = azar(k, v, corta ? 12 : 11),
      alto = corta ? 6 + azar(k, v, 12) * 6 : 15 + azar(k, v, 12) * 13,
      x = (k / (n - 1) - 0.5) * (corta ? 24 : 21) + (a - 0.5) * 4,
      y = (azar(k, v, 13) - 0.5) * 7;
    return [
      x,
      y,
      x * 0.22 + (azar(k, v, 14) - 0.5) * 8,
      -alto,
      corta ? 2.7 : 3.5 + azar(k, v, 15),
      Math.round((y / 7 + azar(k, v, 16) * 1.3 - 0.5) * 1.6),
    ];
  }).sort((p, q) => p[1] - q[1]);
}
const todas = (cambiar: (m: Mata) => Mata): readonly (readonly Mata[])[] =>
  [false, true].map((corta) =>
    Array.from({ length: VARIOS }, (_, v) => cambiar(crearMata(corta, v))),
  );
/** By kind, long and short, and then by shape. */
export const MATAS = todas((m) => m),
  /** The wind only moves some blades of each tuft: the painted ones stay under them. */
  CON_BRISA = todas((m) => m.filter((_, k) => k % 2 === 0)),
  /** From far, fewer and wider. */
  DE_LEJOS = todas((m) =>
    m
      .filter((_, k) => k % 3 === 1)
      .map(([x, y, dx, dy, ancho, tono]): Brizna => [x, y, dx, dy, ancho * 1.7, tono]),
  );

/** One blade in the shape that is open: thick below, a point above, curved to where it leans. */
export function trazarBrizna(
  p: Path2D | Lienzo,
  x: number,
  y: number,
  dx: number,
  dy: number,
  w: number,
): void {
  p.moveTo(x - w / 2, y);
  p.quadraticCurveTo(x - w * 0.42 + dx * 0.24, y + dy * 0.62, x + dx, y + dy);
  p.quadraticCurveTo(x + w * 0.5 + dx * 0.36, y + dy * 0.52, x + w / 2, y);
}
/** The same blade when it moves: nothing covers its foot any more, so it ends in a point there too. */
export function trazarViva(
  p: Path2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  w: number,
): void {
  p.moveTo(x, y);
  p.quadraticCurveTo(x - w * 0.62 + dx * 0.24, y + dy * 0.6, x + dx, y + dy);
  p.quadraticCurveTo(x + w * 0.7 + dx * 0.36, y + dy * 0.5, x, y);
}

/** The box of a tuft in the atlas and where its foot is, the one of a stroke, and the one of a flower. */
const ANCHO = 56,
  ALTO = 46,
  PIE_X = 28,
  PIE_Y = 37,
  BROCHA_W = 46,
  BROCHA_H = 34,
  FLOR = 24;

export type Pinceles = ReturnType<typeof crearPinceles>;
/** Everything that is stamped on the ground. `S` is how many pixels each unit has. */
export function crearPinceles(S: number) {
  const aw = Math.ceil(ANCHO * S),
    ah = Math.ceil(ALTO * S),
    atlas = crearHoja(VARIOS * FLUJOS * aw, 2 * TONOS * ah);
  MATAS.forEach((formas, corta) => {
    const verdes = corta ? CORTO : LARGO;
    for (let t = 0; t < TONOS; t++)
      formas.forEach((mata, v) => {
        for (let f = 0; f < FLUJOS; f++) {
          const { ctx } = atlas,
            columna = v * FLUJOS + f,
            fila = corta * TONOS + t;
          ctx.setTransform(S, 0, 0, S, columna * aw + PIE_X * S, fila * ah + PIE_Y * S);
          for (const [x, y, dx, dy, w, tono] of mata) {
            ctx.fillStyle = verdes[limitar(t + tono, 0, TONOS - 1)];
            ctx.beginPath();
            trazarBrizna(ctx, x, y, dx - inclinacion(f) * dy, dy, w);
            ctx.fill();
          }
        }
      });
  });
  const bw = Math.ceil(BROCHA_W * S),
    bh = Math.ceil(BROCHA_H * S),
    brochas = crearHoja(3 * bw, PINCELES.length * bh);
  PINCELES.forEach((color, k) => {
    for (let v = 0; v < 3; v++) {
      const x = v * bw + (BROCHA_W / 2) * S,
        y = k * bh + (BROCHA_H / 2) * S;
      brochas.ctx.setTransform(S, 0, 0, S, x, y);
      pintarBrocha(brochas.ctx, color, v);
    }
  });
  const flores = crearHoja(PETALOS.length * FLOR * S, 2 * FLOR * S);
  PETALOS.forEach((color, k) => {
    for (let v = 0; v < 2; v++) {
      flores.ctx.setTransform(S, 0, 0, S, (k + 0.5) * FLOR * S, (v + 0.5) * FLOR * S);
      pintarFlores(flores.ctx, color, v);
    }
  });

  return {
    /** A tuft with its foot at (x, y). */
    mata(
      ctx: Lienzo,
      x: number,
      y: number,
      corta: boolean,
      tono: number,
      variante: number,
      flujo: number,
      e: number,
    ): void {
      ctx.drawImage(
        atlas.tela,
        (variante * FLUJOS + flujo) * aw,
        ((corta ? TONOS : 0) + tono) * ah,
        aw,
        ah,
        x - PIE_X * e,
        y - PIE_Y * e,
        ANCHO * e,
        ALTO * e,
      );
    },
    /** A stroke of that color of `PINCELES`, in one of three shapes. */
    brocha(ctx: Lienzo, color: number, x: number, y: number, e: number, forma: number): void {
      const w = BROCHA_W * e,
        h = BROCHA_H * e;
      ctx.drawImage(brochas.tela, forma * bw, color * bh, bw, bh, x - w / 2, y - h / 2, w, h);
    },
    /** One big flower, or three small ones. */
    flor(ctx: Lienzo, x: number, y: number, color: number, sola: boolean, e: number): void {
      const l = FLOR * S,
        w = FLOR * e;
      ctx.drawImage(flores.tela, color * l, sola ? l : 0, l, l, x - w / 2, y - w / 2, w, w);
    },
    destruir(): void {
      [atlas, brochas, flores].forEach(soltarHoja);
    },
  };
}

/** An uneven patch, with the hairs of the brush in it. */
function pintarBrocha(ctx: Lienzo, color: string, forma: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TAU,
      r = 0.8 + azar(i % 14, forma, 21) * 0.2;
    ctx.lineTo(Math.cos(a) * 22 * r, Math.sin(a) * 16 * r);
  }
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = (azar(i, forma, 24) - 0.5) * 16,
      y = (azar(i, forma, 23) - 0.5) * 20;
    ctx.strokeStyle = mezclarColor(color, i % 2 ? '#fff6cf' : '#2c4a5a', 0.1);
    ctx.lineWidth = 1.6 + azar(i, forma, 22) * 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2);
    ctx.quadraticCurveTo(x, y - 2, x + 10, y);
    ctx.stroke();
  }
}
function pintarFlores(ctx: Lienzo, color: string, forma: number): void {
  const redondo = (x: number, y: number, r: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  const flor = (x: number, y: number, r: number): void => {
    redondo(x + 1, y + 1.6, r * 1.5, 'rgba(30,70,70,.4)');
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU + forma;
      redondo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85, r * 0.82, color);
    }
    redondo(x, y, r * 0.6, color === PETALOS[1] ? '#e07a2f' : '#ffb52e');
  };
  if (forma) flor(0, 0, 2.7);
  else {
    flor(-4.5, 1.5, 2);
    flor(3.5, -3, 2.3);
    flor(4.5, 4.5, 1.7);
  }
}
