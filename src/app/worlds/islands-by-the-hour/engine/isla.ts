/*
 * An island with the light of an hour. Its picture is not painted again: the light that falls on it is painted
 * apart, at half its size because light has no detail, and the picture is multiplied by it.
 */
import { seTocan } from '../../floating-islands/engine/parche';
import { conHoyos, conMargen, enElPasto } from '../../floating-islands/engine/pintar';
import type { Estampa } from '../../floating-islands/engine/estampas';
import type { Hoja, Pintada } from '../../floating-islands/engine/pintura';
import { ALTO, K } from '../../floating-islands/engine/suelo';
import type { Caja, Isla, Lienzo } from '../../floating-islands/engine/tipos';
import { crearAgua, deAgua, enPixeles, type Aguas } from './agua';
import { haciaLaLuz } from './alumbrar';
import { BLANCO, css, mezclar } from './color';
import type { Faro } from './faros';
import type { Mundo } from './mundo';
import { dentroDe, deUnColor, filo, modo, type Corte, type Talleres } from './talleres';

/** Something that stands on the island. Its shadow is its own picture, lying on the ground. */
export interface ConSombra {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly silueta: Estampa;
}
/** Something that is beside the water. */
export interface Reflejada extends ConSombra {
  estampa(): Estampa;
}
/** The shapes of an island, that the light is cut by. */
export interface Siluetas {
  // With their holes, that turn the other way: filled as always, what is in them stays empty.
  readonly suelo: Path2D;
  readonly lomas: readonly { readonly techo: Path2D; readonly pared: readonly Path2D[] }[];
}
const PARED = 6;
function siluetasDe({ puntos, hoyos, lomas }: Isla): Siluetas {
  return {
    suelo: conHoyos(puntos, hoyos),
    lomas: lomas.map((m) => ({
      techo: conHoyos(m.puntos, m.hoyos, ALTO),
      pared: Array.from({ length: PARED + 1 }, (_, k) =>
        conHoyos(m.puntos, m.hoyos, (ALTO * k) / PARED),
      ),
    })),
  };
}

export function crearLuzDeIsla(mundo: Mundo, talleres: Talleres) {
  const siluetas = new WeakMap<Isla, Siluetas>(),
    { reflejar, seTiende } = crearAgua(mundo, talleres);

  /** Where the shadow of something is seen with the light of now. */
  function sombraDe({ x, y, z, silueta: s }: ConSombra): Caja {
    const [sx, sy] = mundo.sombra()(x),
      xs = [s.x, s.x + s.w].flatMap((u) => [s.y, s.y + s.h].map((v) => x + u - sx * v)),
      ys = [s.y, s.y + s.h].map((v) => y * K - z - sy * v);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }

  function formasDe(isla: Isla): Siluetas {
    let s = siluetas.get(isla);
    if (!s) siluetas.set(isla, (s = siluetasDe(isla)));
    return s;
  }
  /** Each shadow lies on the ground from the foot of its thing, as long and as leaned as the hour says. */
  function tender(
    g: Lienzo,
    isla: Isla,
    cosas: readonly ConSombra[],
    z: number,
    zona: Caja | null,
  ): void {
    const cae = mundo.sombra(),
      formas = formasDe(isla);
    if (!z)
      isla.lomas.forEach(({ caja }, n) => {
        const [sx, sy] = cae((caja.x0 + caja.x1) / 2),
          pie = formas.lomas[n].pared[0],
          { x0, y0, x1, y1 } = caja,
          largo = [Math.abs(sx) * ALTO, Math.abs(sy) * ALTO];
        if (
          zona &&
          !seTocan(zona, {
            x0: x0 - largo[0],
            y0: y0 * K - largo[1],
            x1: x1 + largo[0],
            y1: y1 * K + largo[1],
          })
        )
          return;
        for (let k = 1; k <= 8; k++) {
          g.save();
          g.translate((sx * ALTO * k) / 8, (sy * ALTO * k) / 8);
          g.fill(pie);
          g.restore();
        }
      });
    for (const cosa of cosas) {
      if (cosa.z !== z || (zona && !seTocan(zona, sombraDe(cosa)))) continue;
      const { x, y, silueta: s } = cosa,
        [sx, sy] = cae(x);
      g.save();
      g.transform(1, 0, -sx, -sy, x, y * K - z);
      g.drawImage(s.c, s.x, s.y, s.w, s.h);
      g.restore();
    }
  }

  /** The shadows on the ground of one level. All in one color: two that cross are not darker than one. */
  function sombrasDe(
    p: Pintada,
    a: Hoja,
    vista: (g: Lienzo) => void,
    z: number,
    cosas: readonly ConSombra[],
    zona: Caja | null,
    corte: Corte,
  ): HTMLCanvasElement {
    const W = Math.ceil(a.cw / 2),
      H = Math.ceil(a.ch / 2),
      q = talleres.de('sombras', W, H);
    dentroDe(q, corte, () => {
      vista(q);
      tender(q, p.isla, cosas, z, zona);
      deUnColor(q, css(mundo.luz().sombra), W, H);
    });
    return q.canvas;
  }
  /** The light on the ground of one level, with its shadows and its pools of light. */
  function echar(
    g: Lienzo,
    p: Pintada,
    a: Hoja,
    vista: (g: Lienzo) => void,
    recorte: Path2D,
    z: number,
    sombras: HTMLCanvasElement,
    faros: readonly Faro[],
    zona: Caja | null,
  ): void {
    const l = mundo.luz(),
      [ax, ay] = mundo.foco(),
      noche = mundo.oscuro(),
      W = Math.ceil(a.cw / 2),
      H = Math.ceil(a.ch / 2);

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
    g.drawImage(sombras, 0, 0, W, H, 0, 0, W, H);
    vista(g);
    g.globalAlpha = 1;
    if (noche > 0.05)
      for (const f of faros)
        if (f.z === z && (!zona || seTocan(zona, charcoDe(f)))) charco(g, f, noche);
    g.restore();
  }

  /**
   * Puts on `c` the picture of the island with the light of now. With `zona`, only in that box: the rest of `c` has
   * that light already.
   */
  function alumbrarIsla(
    c: Lienzo,
    p: Pintada,
    a: Hoja,
    cosas: readonly ConSombra[],
    reflejadas: readonly Reflejada[],
    faros: readonly Faro[],
    aguas: Aguas,
    zona: Caja | null = null,
  ): void {
    const l = mundo.luz(),
      { isla } = p,
      formas = formasDe(isla),
      noche = mundo.oscuro(),
      e = a.cw / a.w,
      r = e / 2,
      W = Math.ceil(a.cw / 2),
      H = Math.ceil(a.ch / 2),
      // Some layers take all of the canvas, and it can be the one of a bigger island.
      entera = { x: 0, y: 0, w: W, h: H },
      corte = zona ? enPixeles(zona, a.x, a.y, r) : entera,
      // The light is stretched to twice its size: at the edge, each pixel looks at the ones beside.
      deLuz = zona ? enPixeles(zona, a.x, a.y, r, 2) : entera,
      // All of that is painted again, and it is a bit more than the box: what only touches that bit is painted too.
      mira = zona && conMargen(zona, 8 / e),
      // In the middle of the grass there is no edge to shine.
      conFilo = l.bordeA > 0.02 && !(zona && enElPasto(isla, zona));
    const g = talleres.de('luz', W, H),
      vista = (q: Lienzo) => q.setTransform(r, 0, 0, r, -a.x * r, -a.y * r);
    dentroDe(g, deLuz, () => {
      vista(g);
      const roca = g.createLinearGradient(0, isla.caja.y0 * K, 0, a.y + a.h);
      roca.addColorStop(0, css(l.roca[0]));
      roca.addColorStop(0.55, css(mezclar(l.roca[0], l.roca[1], 0.7)));
      roca.addColorStop(1, css(l.roca[1]));
      g.fillStyle = roca;
      g.fillRect(a.x, a.y, a.w, a.h);
      const en = (z: number) => sombrasDe(p, a, vista, z, cosas, mira, deLuz);
      echar(g, p, a, vista, formas.suelo, 0, en(0), faros, mira);
      let arriba: HTMLCanvasElement | null = null;
      const lomas = formas.lomas.filter((_, n) => {
        const { x0, y0, x1, y1 } = isla.lomas[n].caja;
        return !mira || seTocan(mira, { x0, y0: y0 * K - ALTO, x1, y1: y1 * K });
      });
      // A wall is never over a top, also when one of them stands in the pit of another.
      g.fillStyle = css(mezclar(l.roca[0], l.roca[1], 0.62));
      for (const { pared } of lomas) for (const q of pared) g.fill(q);
      for (const { techo } of lomas) {
        // The same ones for all the terraces.
        arriba ??= en(ALTO);
        echar(g, p, a, vista, techo, ALTO, arriba, faros, mira);
      }
    });

    const aLoGrande = (q: HTMLCanvasElement) => c.drawImage(q, 0, 0, W, H, 0, 0, W * 2, H * 2);
    // The canvas can be the one that it had when it was bigger. The pixels beside its edge are looked at when it is
    // stamped, so nothing of before can be left there.
    const aire = zona ? 0 : 2,
      { x, y, w, h } = corte;
    dentroDe(c, { x: x * 2, y: y * 2, w: w * 2 + aire, h: h * 2 + aire }, () => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      modo(c, 'copy');
      c.drawImage(a.c, 0, 0);
      modo(c, 'multiply');
      aLoGrande(g.canvas);
      modo(c, 'destination-in');
      c.drawImage(a.c, 0, 0);
      if (conFilo) {
        const hacia = haciaLaLuz(mundo.astro(), isla.centro[0], isla.centro[1] * K + 60);
        for (const [grueso, como, fuerza] of [
          [3.4, 'lighter', 0.8],
          [20, 'screen', 0.3],
        ] as const) {
          const borde = filo(talleres, a, W, H, hacia, grueso * r, css(l.borde), deLuz);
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
        for (const f of faros) if (!mira || seTocan(mira, charcoDe(f))) charco(c, f, noche * 0.3);
        c.restore();
      }
      reflejar(c, p, a, formas, reflejadas, faros, aguas, mira);
      modo(c, 'source-over');
    });
  }
  return { alumbrarIsla, sombraDe, seTiende };
}
export const charcoDe = ({ x, sy, r }: Faro): Caja => ({
  x0: x - r,
  y0: sy - r / 2,
  x1: x + r,
  y1: sy + r / 2,
});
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
