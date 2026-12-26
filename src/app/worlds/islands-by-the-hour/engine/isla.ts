/*
 * An island with the light of an hour. Its picture is not painted again: the light that falls on it is painted
 * apart, at half its size because light has no detail, and the picture is multiplied by it.
 */
import { curva, pantalla } from '../../floating-islands/engine/pintar';
import type { Estampa } from '../../floating-islands/engine/estampas';
import type { Hoja, Pintada } from '../../floating-islands/engine/pintura';
import { ALTO, K } from '../../floating-islands/engine/suelo';
import type { Isla, Lienzo } from '../../floating-islands/engine/tipos';
import { crearAgua, deAgua, type Aguas } from './agua';
import { haciaLaLuz } from './alumbrar';
import { BLANCO, css, mezclar } from './color';
import type { Faro } from './faros';
import type { Mundo } from './mundo';
import { filo, modo, type Talleres } from './talleres';

/** Something that stands on the island. Its shadow is its own picture, lying on the ground. */
export interface ConSombra {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly silueta: Estampa;
}
/** Something that is beside the water. */
export interface Reflejada {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  estampa(): Estampa;
}
/** The shapes of an island, that the light is cut by. */
export interface Siluetas {
  /** With its holes. */
  readonly suelo: Path2D;
  readonly lomas: readonly { readonly techo: Path2D; readonly pared: readonly Path2D[] }[];
}
const PARED = 6;
function siluetasDe({ puntos, hoyos, lomas }: Isla): Siluetas {
  const suelo = curva(pantalla(puntos));
  for (const h of hoyos) curva(pantalla(h), suelo);
  return {
    suelo,
    lomas: lomas.map((m) => ({
      techo: curva(pantalla(m.puntos, ALTO)),
      pared: Array.from({ length: PARED + 1 }, (_, k) =>
        curva(pantalla(m.puntos, (ALTO * k) / PARED)),
      ),
    })),
  };
}

export function crearLuzDeIsla(mundo: Mundo, talleres: Talleres) {
  const siluetas = new WeakMap<Isla, Siluetas>(),
    reflejar = crearAgua(mundo, talleres);

  function formasDe(isla: Isla): Siluetas {
    let s = siluetas.get(isla);
    if (!s) siluetas.set(isla, (s = siluetasDe(isla)));
    return s;
  }
  /** Each shadow lies on the ground from the foot of its thing, as long and as leaned as the hour says. */
  function tender(g: Lienzo, isla: Isla, cosas: readonly ConSombra[], z: number): void {
    const cae = mundo.sombra(),
      formas = formasDe(isla);
    if (!z)
      isla.lomas.forEach(({ caja }, n) => {
        const [sx, sy] = cae((caja.x0 + caja.x1) / 2),
          pie = formas.lomas[n].pared[0];
        for (let k = 1; k <= 8; k++) {
          g.save();
          g.translate((sx * ALTO * k) / 8, (sy * ALTO * k) / 8);
          g.fill(pie);
          g.restore();
        }
      });
    for (const { x, y, z: suya, silueta: s } of cosas) {
      if (suya !== z) continue;
      const [sx, sy] = cae(x);
      g.save();
      g.transform(1, 0, -sx, -sy, x, y * K - z);
      g.drawImage(s.c, s.x, s.y, s.w, s.h);
      g.restore();
    }
  }

  /** The light on the ground of one level, with its shadows and its pools of light. */
  function echar(
    g: Lienzo,
    p: Pintada,
    a: Hoja,
    vista: (g: Lienzo) => void,
    recorte: Path2D,
    z: number,
    cosas: readonly ConSombra[],
    faros: readonly Faro[],
  ): void {
    const l = mundo.luz(),
      [ax, ay] = mundo.foco(),
      noche = mundo.oscuro(),
      W = Math.ceil(a.cw / 2),
      H = Math.ceil(a.ch / 2),
      q = talleres.de('sombras', W, H);
    vista(q);
    tender(q, p.isla, cosas, z);
    // All of them at once in one color: two shadows that cross are not darker than one.
    modo(q, 'source-in');
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.fillStyle = css(l.sombra);
    q.fillRect(0, 0, W, H);

    g.save();
    g.clip(recorte, 'evenodd');
    // The nearer to the light, the more of it.
    const luz = g.createRadialGradient(ax, ay, 90, ax, ay, 1500);
    luz.addColorStop(0, css(l.junto));
    luz.addColorStop(0.35, css(l.suelo));
    luz.addColorStop(1, css(mezclar(l.suelo, l.sombra, 0.12 + l.cercaA * 0.6)));
    g.fillStyle = luz;
    g.fillRect(a.x, a.y, a.w, a.h);
    const { agua } = z ? p.capa.alto : p.capa.bajo;
    if (agua.length) {
      // Water does not take the color of the light as the grass does: it would look like sand.
      g.fillStyle = css(mezclar(l.suelo, mezclar(l.cosa[0], BLANCO, 0.6), 0.8));
      g.fill(deAgua(agua, z), 'evenodd');
    }
    g.globalAlpha = l.sombraA;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(q.canvas, 0, 0, W, H, 0, 0, W, H);
    vista(g);
    g.globalAlpha = 1;
    if (noche > 0.05) for (const f of faros) if (f.z === z) charco(g, f, noche);
    g.restore();
  }

  /** Puts on `c` the picture of the island with the light of now. */
  return function alumbrarIsla(
    c: Lienzo,
    p: Pintada,
    a: Hoja,
    cosas: readonly ConSombra[],
    reflejadas: readonly Reflejada[],
    faros: readonly Faro[],
    aguas: Aguas,
  ): void {
    const l = mundo.luz(),
      { isla } = p,
      formas = formasDe(isla),
      noche = mundo.oscuro(),
      e = a.cw / a.w,
      r = e / 2,
      W = Math.ceil(a.cw / 2),
      H = Math.ceil(a.ch / 2);
    const g = talleres.de('luz', W, H),
      vista = (q: Lienzo) => q.setTransform(r, 0, 0, r, -a.x * r, -a.y * r);
    vista(g);
    const roca = g.createLinearGradient(0, isla.caja.y0 * K, 0, a.y + a.h);
    roca.addColorStop(0, css(l.roca[0]));
    roca.addColorStop(0.55, css(mezclar(l.roca[0], l.roca[1], 0.7)));
    roca.addColorStop(1, css(l.roca[1]));
    g.fillStyle = roca;
    g.fillRect(a.x, a.y, a.w, a.h);
    echar(g, p, a, vista, formas.suelo, 0, cosas, faros);
    for (const { techo, pared } of formas.lomas) {
      g.fillStyle = css(mezclar(l.roca[0], l.roca[1], 0.62));
      for (const q of pared) g.fill(q);
      echar(g, p, a, vista, techo, ALTO, cosas, faros);
    }

    const aLoGrande = (q: HTMLCanvasElement) => c.drawImage(q, 0, 0, W, H, 0, 0, W * 2, H * 2);
    c.setTransform(1, 0, 0, 1, 0, 0);
    modo(c, 'copy');
    c.drawImage(a.c, 0, 0);
    modo(c, 'multiply');
    aLoGrande(g.canvas);
    modo(c, 'destination-in');
    c.drawImage(a.c, 0, 0);
    if (l.bordeA > 0.02) {
      const hacia = haciaLaLuz(mundo.astro(), isla.centro[0], isla.centro[1] * K + 60);
      for (const [grueso, como, fuerza] of [
        [3.4, 'lighter', 0.8],
        [20, 'screen', 0.3],
      ] as const) {
        const borde = filo(talleres, 'luz', a, W, H, hacia, grueso * r, css(l.borde));
        modo(c, como, l.bordeA * fuerza);
        aLoGrande(borde);
      }
    }
    c.setTransform(e, 0, 0, e, -a.x * e, -a.y * e);
    if (noche > 0.05 && faros.length) {
      // Under a lamp the ground has more light than its own color can give back.
      const tierra = new Path2D(formas.suelo);
      for (const { techo } of formas.lomas) tierra.addPath(techo);
      c.save();
      c.clip(tierra);
      modo(c, 'lighter');
      for (const f of faros) charco(c, f, noche * 0.3);
      c.restore();
    }
    reflejar(c, p, a, formas, reflejadas, faros, aguas);
    modo(c, 'source-over');
  };
}

/** The pool of light of a lamp, lying on the ground. */
function charco(g: Lienzo, { x, sy, r, color, a }: Faro, noche: number): void {
  g.save();
  g.translate(x, sy);
  g.scale(1, 0.5);
  const c = g.createRadialGradient(0, 0, 0, 0, 0, r);
  c.addColorStop(0, css(color, 0.95 * a * noche));
  c.addColorStop(0.4, css(color, 0.5 * a * noche));
  c.addColorStop(1, css(color, 0));
  g.fillStyle = c;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
}
