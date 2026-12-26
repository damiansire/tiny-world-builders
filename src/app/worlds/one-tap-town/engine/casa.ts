/* A house, from the ground up: the legs, the walls, the roof and what grows on it. And how it is put together. */
import { azar, limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola, salePasado } from '../../../drawings/pincel';
import { centro, muros, sobreElMuro, type Muro, type Parte } from './huella';
import { PISO, altura, tope, ver } from './mapa';
import { MADERA } from './aberturas';
import { balcon, franja, pared } from './paredes';
import type { Celda } from './tablero';
import { techoGema } from './techo-gema';
import { techoHongo } from './techo-hongo';
import { techoTaller } from './techo-taller';
import { techoTorre } from './techo-torre';
import type { Dibujo, Lienzo, Punto, Volumen } from './tipos';
import { cinta, cuadrado, entre, prisma } from './trazos';

/** Where the smoke comes out. */
export function boca(c: Celda, v: Volumen): { x: number; y: number; h0: number; h1: number } {
  const h = tope(v);
  return { x: c.x + 20, y: c.y - 16, h0: h - 4, h1: h + (v.estilo === 'taller' ? 46 : 62) };
}
function chimenea(c: Celda, v: Volumen): Parte {
  const b = boca(c, v),
    [x, y] = ver(b.x, b.y, b.h1 - 10);
  return {
    x,
    y,
    dibujar(ctx) {
      const { h0, h1 } = b;
      prisma(ctx, cuadrado(b.x, b.y, 7.5, 6.5), [h0, h1 - 6], ['#8a5f4c', '#c08f6d'], 1.9);
      prisma(ctx, cuadrado(b.x, b.y, 10, 9), [h1 - 7, h1], ['#5d3d3a', '#dcb08c'], 1.9);
    },
  };
}

/** Ivy: what a seed does on a house. It goes up by one side of the front wall, and along the top. */
function hiedra(c: Celda, d: Dibujo, todos: readonly Muro[], H0: number): Parte | null {
  const m = todos.filter((o) => !o.junto && o.ancho > 24).at(-1),
    { pisos, base } = d.volumen!,
    alto = Math.min(pisos - base, 3) * PISO;
  if (!m) return null;
  const s = d.puerta === m.lado && azar(c.id * 1.7) < 0.5 ? 1 : -1,
    hojas: (readonly [x: number, y: number, r: number])[] = [];
  for (let k = 0; k < 46; k++) {
    const f = k / 46,
      x = m.ancho / 2 - 5 - azar(k * 3 + c.id) * (16 - 9 * f);
    hojas.push([s * x, -f * (alto - 6) - 2, 3.2 + azar(k * 7 + c.id) * 2.6 * (1.2 - f * 0.5)]);
  }
  for (let k = 0; k < 20; k++) {
    const x = m.ancho / 2 - 8 - (k / 20) * m.ancho * 0.62,
      y = -alto + 7 + Math.sin(k * 1.3) * 4 + azar(k + c.id) * 5;
    hojas.push([s * x, y, 3.4 + azar(k * 5) * 2]);
  }
  const dibujar = (ctx: Lienzo): void => {
    for (const [x, y, r] of hojas) bola(ctx, x, y, r + 1.6, TINTA);
    for (const [x, y, r] of hojas) bola(ctx, x, y, r, '#3f8a68');
    hojas.forEach(([x, y, r], k) => {
      if (k % 2) bola(ctx, x - r * 0.25, y - r * 0.3, r * 0.6, k % 4 === 1 ? '#83c796' : '#57a87c');
    });
    hojas.forEach(([x, y], k) => {
      if (k % 9 !== 4) return;
      bola(ctx, x, y, 2.7, '#ff8fbc');
      bola(ctx, x, y, 1.1, '#fff1c9');
    });
  };
  return {
    ...centro(c, H0 + alto / 2),
    dibujar: (ctx) => sobreElMuro(ctx, m, H0 + base * PISO, () => dibujar(ctx)),
  };
}

/** On the water a house stands on legs. */
function patas(c: Celda): Parte {
  const pts = c.q.map((p) => entre([c.x, c.y], p, 0.93)),
    medios = pts.map((p, k) => entre(p, pts[(k + 1) % 4], 0.5));
  return {
    ...centro(c, 0),
    dibujar(ctx) {
      for (const p of [...pts, ...medios].sort((a, b) => a[1] - b[1])) pata(ctx, p, -3, -20, 8);
      prisma(ctx, pts, [-5, 1], ['#d9a878', MADERA]);
      ctx.beginPath();
      for (let k = 1; k < 8; k++) {
        ctx.moveTo(...ver(...entre(pts[0], pts[1], k / 8), 1));
        ctx.lineTo(...ver(...entre(pts[3], pts[2], k / 8), 1));
      }
      ctx.strokeStyle = 'rgba(110,63,34,0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    },
  };
}
/** A post in the water, with its foam. */
export function pata(ctx: Lienzo, p: Punto, h1: number, h0: number, espuma: number): void {
  const a = ver(...p, h1),
    b = ver(...p, h0);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.beginPath();
  ctx.ellipse(b[0], b[1] + 1, espuma, espuma * 0.4, 0, 0, TAU);
  ctx.fill();
  cinta(ctx, [a, b], 8.6);
  cinta(ctx, [a, b], 4.6, '#8a5a3c');
}

export interface Casa {
  readonly partes: readonly Parte[];
  /** From this part on it is the roof: it comes again each time that the house grows. */
  readonly techoDesde: number;
}
/** Everything that a piece with a house is made of. With only the room over a path, the same but its foot. */
export function partesDeCasa(c: Celda, d: Dibujo): Casa {
  const v = d.volumen!,
    H0 = altura(v.nivel),
    todos = muros(c, d),
    partes: Parte[] = [],
    pon = (p: Parte | null) => p && partes.push(p);
  /** The house beside covers all of that floor. */
  const tapado = (m: Muro, piso: number): boolean => {
    if (!m.junto) return false;
    const [desde, hasta] = d.tapan[m.lado]!,
      h0 = H0 + piso * PISO;
    return piso < v.base || (hasta >= h0 + PISO - 4 && desde <= h0 + 4);
  };

  if (d.palafito) pon(patas(c));
  if (!v.base)
    pon(franja(c, d, todos, { h0: H0 - 2, h1: H0 + 6, color: '#cbb795', piso: 0, sale: 4 }));
  for (let piso = 0; piso < v.pisos; piso++) {
    const h = H0 + piso * PISO;
    for (const m of todos) if (!tapado(m, piso)) pon(pared(c, d, m, piso, H0));
    if (piso) pon(franja(c, d, todos, { h0: h - 3, h1: h + 3, color: MADERA, piso, sale: 2 }));
    if (piso === 1) for (const m of todos) if (d.balcones.includes(m.lado)) pon(balcon(m, H0));
  }
  if (d.brota === 'enredadera') pon(hiedra(c, d, todos, H0));

  const techoDesde = partes.length;
  if (d.chimenea) pon(chimenea(c, v));
  partes.push(...techoDe(d)(c, d, tope(v) - 3));
  return { partes, techoDesde };
}
function techoDe(d: Dibujo): (c: Celda, d: Dibujo, h0: number) => Parte[] {
  const { estilo } = d.volumen!;
  if (estilo === 'hongo') return techoHongo;
  if (d.torre) return techoTorre;
  return estilo === 'gema' ? techoGema : techoTaller;
}

// --- How it is put together -------------------------------------------------------------------------
/** Seconds between a part and the next one, and what each one takes to arrive. */
const ENTRE = 0.045,
  TARDA = 0.46;
/** `desde`: the floors that were already there do not come again. */
const estaba = ({ techoDesde }: Casa, p: Parte, k: number, desde: number): boolean =>
  k < techoDesde && p.piso !== undefined && p.piso < desde;

export const loQueTardaEnArmarse = (casa: Casa, desde = 0): number =>
  casa.partes.filter((p, k) => !p.quieta && !estaba(casa, p, k, desde)).length * ENTRE + TARDA;

/** The parts of a house, `edad` seconds after the first one began to arrive. */
export function armar(ctx: Lienzo, casa: Casa, edad = Infinity, desde = 0, semilla = 0): void {
  let turno = 0;
  casa.partes.forEach((p, k) => {
    const ya = estaba(casa, p, k, desde),
      t = ya ? 1 : limitar((edad - turno * ENTRE) / TARDA, 0, 1);
    if (!ya && !p.quieta) turno++;
    if (t <= 0) return;
    if (t >= 1) {
      p.dibujar(ctx);
      return;
    }
    ctx.save();
    if (p.quieta) ctx.globalAlpha *= t;
    else {
      const falta = 1 - salePasado(t),
        suya = azar(k * 9.1 + semilla) - 0.5;
      ctx.globalAlpha *= Math.min(1, t * 3);
      ctx.translate(p.x + suya * 170 * falta, p.y - 160 * falta);
      ctx.rotate(suya * 2.2 * falta);
      ctx.translate(-p.x, -p.y);
    }
    p.dibujar(ctx);
    ctx.restore();
  });
}
