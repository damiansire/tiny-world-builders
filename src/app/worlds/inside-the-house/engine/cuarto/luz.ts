/*
 * The light of a house. It is painted on its own, small and out of focus: how much of each color reaches each
 * place. The rooms, that are painted as at noon, are multiplied by it.
 */
import { limitar } from '../../../../drawings/azar';
import { D, mitadDe, perfil } from '../casa';
import { esLuz, esVentana } from '../catalogo';
import { PAREDES } from '../colores';
import { charcosDeLuz, dondeCae } from '../derivar';
import { type Pincel, enPiso } from '../proyeccion';
import type { Casa, Charco, Cosa, Lienzo, Luz, Punto, Sombra, Ventana } from '../tipos';
import { cara, envolvente, mancha, traza } from '../trazos';
import { vidriosDe } from './ventana';

/** The color of each light, how strong it is and how far it goes. */
const LUZ: Readonly<Record<Charco['clase'], readonly [string, number, number]>> = {
  colgante: ['255,196,116', 0.95, 214],
  pie: ['255,196,116', 0.92, 188],
  farol: ['255,186,104', 0.76, 142],
  guirnalda: ['255,200,126', 0.5, 92],
  fuego: ['255,128,54', 0.9, 124],
  ventana: ['255,210,176', 0.56, 116],
};
/** Far enough to cover any room. */
const TODO = [-2000, -2000, 4000, 4000] as const;

/** What lights a house, without the piece that is in the hand. */
export interface Luminaria {
  readonly casa: Casa;
  /** How many things are on in each floor. */
  readonly encendidos: readonly number[];
  readonly charcos: readonly Charco[];
  readonly sombras: readonly Sombra[];
}

/** `sombras` is for the room itself: the furniture has another map without them, or it would be in its own shade. */
export function pintarLuz(ctx: Lienzo, luz: Luminaria, { sombras }: { sombras: boolean }): void {
  const { casa, encendidos } = luz;
  for (let p = 0; p < casa.pisos; p++) {
    const v = enPiso(ctx, p),
      cuantas = encendidos[p],
      k = (cuantas ? 1 : 0.78) + 0.12 * Math.min(3, cuantas) + (sombras ? 0 : 0.18);
    ctx.save();
    v.recortar(casa);
    ctx.fillStyle = `rgb(${PAREDES[casa.estilo].ambiente.map((n) => Math.round(n * k)).join()})`;
    ctx.fillRect(...TODO);
    // Screen and not lighter: two lamps together do not burn the wall, nor leave the edge of their circles on it.
    ctx.globalCompositeOperation = 'screen';
    for (const c of luz.charcos) if (c.piso === p) alumbrar(ctx, v, c);
    ctx.globalCompositeOperation = 'multiply';
    rincones(ctx, v, casa, sombras);
    if (sombras) for (const s of luz.sombras) if (s.piso === p) oscurecer(ctx, v, s);
    ctx.restore();
  }
}
/** What a light gives: a circle on the wall, and another one on the floor. */
function alumbrar(ctx: Lienzo, v: Pincel, c: Charco): void {
  const [color, fuerza, r] = LUZ[c.clase],
    esFuego = c.clase === 'fuego',
    alto = c.clase === 'farol' || c.clase === 'guirnalda';
  for (const x of c.clase === 'guirnalda' ? [-92, -46, 0, 46, 92].map((d) => c.x + d) : [c.x]) {
    const pared = v.P(x, c.y - (c.clase === 'colgante' ? 14 : 0), D),
      [a, b] = c.clase === 'ventana' ? dondeCae(x, c.y) : [x, c.z],
      piso = v.P(a, 0, b);
    mancha(ctx, ...pared, r, r * 0.94, color, fuerza * (esFuego ? 0.4 : 0.9));
    mancha(ctx, ...piso, r * 1.1, r * 0.44, color, fuerza * (alto ? 0.5 : 0.85));
    if (esFuego) mancha(ctx, ...v.P(x, c.y, c.z), 74, 60, color, 0.6);
  }
}
/** The corners are darker, and so is what is right under the ceiling. */
function rincones(ctx: Lienzo, v: Pincel, casa: Casa, sombras: boolean): void {
  const m = mitadDe(casa);
  for (const l of [-1, 1]) {
    ctx.fillStyle = degradado(ctx, [l * m, 0], [l * (m - 96), 0], [150, 120, 170]);
    ctx.fillRect(l > 0 ? m - 96 : -m, TODO[1], 96, TODO[3]);
  }
  if (v.p < casa.pisos - 1) {
    const [, techo] = v.P(0, perfil(casa, v.p)[1][1], 0);
    ctx.fillStyle = degradado(ctx, [0, techo], [0, techo + 60], [165, 135, 180]);
    ctx.fillRect(-m, techo, 2 * m, 60);
  }
  if (!sombras) return;
  const [, alFondo] = v.P(0, 0, D),
    g = ctx.createLinearGradient(0, alFondo - 12, 0, alFondo + 9);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.55, 'rgb(170,140,175)');
  g.addColorStop(1, '#fff');
  ctx.fillStyle = g;
  ctx.fillRect(-m, alFondo - 12, 2 * m, 21);
}
type Color = readonly [number, number, number];
/** From a color to white, that multiplied changes nothing. */
function degradado(ctx: Lienzo, a: Punto, b: Punto, color: Color): CanvasGradient {
  const g = ctx.createLinearGradient(...a, ...b);
  g.addColorStop(0, `rgb(${color.join()})`);
  g.addColorStop(1, '#fff');
  return g;
}

/** What a piece covers of the floor, and that same shape moved away: its shadow is all between the two. */
function sombraEnElPiso(v: Pincel, { pies }: Sombra, dx: number, dz: number): readonly Punto[] {
  const { x0, x1, z0, z1 } = pies,
    esquinas: readonly Punto[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
  return envolvente([...esquinas, ...esquinas.map(([x, z]): Punto => [x + dx, z + dz])]).map(
    ([x, z]) => v.P(x, 0, limitar(z, 0, D)),
  );
}
function oscurecer(ctx: Lienzo, v: Pincel, s: Sombra): void {
  const { x0, x1, z0, z1 } = s.pies;
  traza(ctx, sombraEnElPiso(v, s, s.dx, s.dz));
  ctx.fillStyle = 'rgba(96,62,112,.62)';
  ctx.fill();
  v.acostada(0, x0 - 5, x1 + 5, z0 - 6, z1, 'rgba(70,40,90,.6)', 0);
  if (z1 <= D - 24) return;
  // It is against the wall: the shadow climbs it.
  const dx = limitar(s.dx * 0.5, -16, 16);
  v.deFrente(D, x0 + dx - 4, x1 + dx + 4, 0, s.alto + 3, 'rgba(96,62,112,.5)', 0);
}

// --- The light of the star -------------------------------------------------------------------------
/** Each pane of a window: its shape on the wall, and the one that it draws on the floor. */
const caen = (v: Pincel, c: Charco) =>
  vidriosDe((c.de as Cosa<Ventana>).tipo).map((vidrio) => ({
    pared: vidrio.map(([x, y]) => v.P(c.x + x, c.y + y, D)),
    suelo: vidrio.map(([x, y]) => {
      const [X, Z] = dondeCae(c.x + x, c.y + y);
      return v.P(X, 0, Z);
    }),
  }));
const enCadaPiso = (
  ctx: Lienzo,
  { casa, charcos }: Luminaria,
  pintar: (v: Pincel, ventanas: readonly Charco[]) => void,
): void => {
  for (let p = 0; p < casa.pisos; p++) {
    const suyas = charcos.filter((c) => c.piso === p && c.clase === 'ventana');
    if (!suyas.length) continue;
    ctx.save();
    const v = enPiso(ctx, p);
    v.recortar(casa);
    pintar(v, suyas);
    ctx.restore();
  }
};

/** The light of each window on the floor, with the shadows that the furniture makes in it. */
export function pintarParches(ctx: Lienzo, luz: Luminaria): void {
  const m = mitadDe(luz.casa);
  enCadaPiso(ctx, luz, (v, ventanas) => {
    v.acostada(0, -m, m, 0, D, null, 0);
    ctx.clip();
    const parches = new Path2D();
    for (const { suelo } of ventanas.flatMap((c) => caen(v, c))) {
      suelo.forEach(([x, y], k) => (k ? parches.lineTo(x, y) : parches.moveTo(x, y)));
      parches.closePath();
    }
    for (const [modo, color] of [
      ['soft-light', 'rgba(255,236,190,.95)'],
      ['screen', 'rgba(224,146,74,.6)'],
    ] as const) {
      ctx.globalCompositeOperation = modo;
      ctx.fillStyle = color;
      ctx.fill(parches);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.clip(parches);
    ctx.fillStyle = 'rgba(74,38,72,.5)';
    for (const s of luz.sombras.filter((q) => q.piso === v.p)) {
      const [dx, haciaElFrente] = dondeCae(0, s.alto * 0.8);
      traza(ctx, sombraEnElPiso(v, s, dx, haciaElFrente - D));
      ctx.fill();
    }
  });
}
/** The light in the air, between each window and what it draws on the floor. */
export function pintarRayos(ctx: Lienzo, luz: Luminaria): void {
  enCadaPiso(ctx, luz, (v, ventanas) => {
    for (const { pared, suelo } of ventanas.flatMap((c) => caen(v, c))) {
      const g = ctx.createLinearGradient(...medio(pared), ...medio(suelo));
      g.addColorStop(0, 'rgba(255,226,176,.3)');
      g.addColorStop(0.6, 'rgba(255,216,160,.15)');
      g.addColorStop(1, 'rgba(255,206,150,.03)');
      traza(ctx, envolvente([...pared, ...suelo]));
      ctx.fillStyle = g;
      ctx.fill();
    }
  });
}
const medio = (l: readonly Punto[]): Punto => [
  l.reduce((n, [x]) => n + x, 0) / l.length,
  l.reduce((n, [, y]) => n + y, 0) / l.length,
];

/** The light that a window or a lamp would give, before letting go of it. */
export function pintarAnticipo(ctx: Lienzo, casa: Casa, m: Cosa): void {
  const v = enPiso(ctx, m.piso);
  ctx.save();
  v.recortar(casa);
  if (esVentana(m)) {
    const [charco] = charcosDeLuz([m], [], []);
    for (const { pared, suelo } of caen(v, charco)) {
      cara(ctx, suelo, 'rgba(255,214,140,.42)', 0);
      cara(ctx, envolvente([...pared, ...suelo]), 'rgba(255,224,170,.12)', 0);
    }
  } else if (esLuz(m)) {
    const [{ x, y, z }] = charcosDeLuz([], [m], []);
    ctx.globalCompositeOperation = 'screen';
    mancha(ctx, ...v.P(x, y - 4, z), 150, 140, '255,190,110', 0.42);
    mancha(ctx, ...v.P(x, 0, z), 150, 56, '255,190,110', 0.36);
  }
  ctx.restore();
}

/** The bulbs are brighter than what they light: where they are, and how big. */
export function pintarBombillas(ctx: Lienzo, lamparas: readonly Cosa<Luz>[]): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const l of lamparas)
    for (const [x, y, z, r] of BOMBILLAS[l.tipo](l))
      mancha(ctx, ...enPiso(ctx, l.piso).P(x, y, z), r, r, '255,214,140', 0.8);
  ctx.restore();
}
type Bombilla = readonly [x: number, y: number, z: number, r: number];
const BOMBILLAS: Readonly<Record<Luz, (l: Cosa) => readonly Bombilla[]>> = {
  colgante: (l) => [[l.x, 102, l.z + 14, 30]],
  pie: (l) => [[l.x, 88, l.z + 14, 36]],
  farol: (l) => [[l.x, l.y - 2, D - 10, 30]],
  guirnalda: (l) =>
    Array.from({ length: 15 }, (_, k): Bombilla => {
      // Five stretches of string, with three bulbs in each.
      const t = [0.2, 0.5, 0.8][k % 3];
      return [l.x - 115 + 46 * (Math.floor(k / 3) + t), l.y + 1 - 56 * t * (1 - t), D - 4, 11];
    }),
};
