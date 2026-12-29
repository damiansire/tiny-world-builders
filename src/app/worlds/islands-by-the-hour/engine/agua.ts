/* The water of an island: it has the color of the sky, small waves, and what is behind it upside down. */
import { TAU } from '../../../drawings/pincel';
import { poner } from '../../floating-islands/engine/estampas';
import { seTocan } from '../../floating-islands/engine/parche';
import { curva, pantalla } from '../../floating-islands/engine/pintar';
import type { Hoja, Pintada } from '../../floating-islands/engine/pintura';
import { ALTO, K, enCampo, hash } from '../../floating-islands/engine/suelo';
import type { Caja, Campo, Isla, Lienzo, Linea } from '../../floating-islands/engine/tipos';
import { BLANCO, css, mezclar } from './color';
import type { Faro } from './faros';
import type { Mundo } from './mundo';
import type { Reflejada, Siluetas } from './isla';
import { dentroDe, modo, nuevoLienzo, type Corte, type Talleres } from './talleres';

interface Ola {
  readonly x: number;
  readonly y: number;
  readonly l: number;
  readonly v: number;
}
/** The place of an island where its water is seen: from `x`, `y` of the world, with `e` pixels for each unit. */
interface Mascara {
  readonly de: Hoja;
  readonly agua: readonly Linea[];
  readonly c: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
  readonly e: number;
}
/** The ones of an island, by level. */
export type Aguas = Map<number, Mascara>;
/** The water is seen a little lower than its shore: there is a bank between them. */
const BAJA = 8;
/** A river that grows does not need another canvas in each step: its box goes from one of these to another. */
const DE_A = 160;
/** Pixels for each unit of the world, at most: water is soft, and in a big island each one more is a lot of memory. */
const NITIDA = 1.4;

const iguales = (a: readonly Linea[], b: readonly Linea[]): boolean =>
  a.length === b.length &&
  a.every(
    (l, k) =>
      l === b[k] ||
      (l.length === b[k].length && l.every(([x, y], n) => x === b[k][n][0] && y === b[k][n][1])),
  );
export function deAgua(lineas: readonly Linea[], z: number): Path2D {
  const p = new Path2D();
  for (const l of lineas) curva(pantalla(l, z), p);
  return p;
}

export function crearAgua(mundo: Mundo, talleres: Talleres) {
  const olas = new WeakMap<
    Isla,
    { readonly de: Campo; readonly por: Map<number, readonly Ola[]> }
  >();

  /** Where there may be water in a level of the island. */
  function cajaDe({ isla, capa }: Pintada, z: number) {
    const agua = (z ? capa.alto : capa.bajo).agua.flat(),
      suelos = z ? isla.lomas : [isla];
    if (!agua.length || !suelos.length) return null;
    const alto = (l: readonly number[]) => Math.max(...l),
      bajo = (l: readonly number[]) => Math.min(...l),
      xs = agua.map((p) => p[0]),
      ys = agua.map((p) => p[1]);
    const menos = (v: number) => Math.floor(v / DE_A) * DE_A,
      mas = (v: number) => Math.ceil(v / DE_A) * DE_A,
      x = Math.max(menos(bajo(xs)), bajo(suelos.map((s) => s.caja.x0))),
      y = Math.max(menos(bajo(ys)), bajo(suelos.map((s) => s.caja.y0))) * K - z,
      w = Math.min(mas(alto(xs)), alto(suelos.map((s) => s.caja.x1))) - x,
      h = Math.min(mas(alto(ys)), alto(suelos.map((s) => s.caja.y1))) * K - z + BAJA - y;
    return w > 0 && h > 0 ? { x, y, w, h } : null;
  }
  /** Where the water is seen. To cut by its curves takes long, and they only change when somebody builds. */
  function dondeSeVe(
    p: Pintada,
    a: Hoja,
    formas: Siluetas,
    z: number,
    aguas: Aguas,
    zona: Caja | null,
  ) {
    const ya = aguas.get(z),
      { agua } = z ? p.capa.alto : p.capa.bajo;
    if (ya?.de === a) return ya;
    if (ya && zona && iguales(ya.agua, agua)) {
      const m = { ...ya, de: a };
      aguas.set(z, m);
      return m;
    }
    const caja = cajaDe(p, z);
    if (!caja) {
      aguas.delete(z);
      return null;
    }
    const forma = deAgua(agua, z),
      e = Math.min(NITIDA, a.cw / a.w),
      // With its pixels over the ones of the island.
      x = a.x + Math.floor((caja.x - a.x) * e) / e,
      y = a.y + Math.floor((caja.y - a.y) * e) / e,
      cw = Math.ceil(caja.w * e) + 1,
      ch = Math.ceil(caja.h * e) + 1,
      c = ya?.c.width === cw && ya.c.height === ch ? ya.c : nuevoLienzo(cw, ch),
      g = c.getContext('2d')!;
    // In the same place as before, only what changed is cut again.
    const enSuSitio = zona && ya?.c === c && ya.x === x && ya.y === y && ya.e === e;
    dentroDe(g, enSuSitio ? enPixeles(zona, x, y, e) : null, () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      modo(g, 'source-over');
      g.clearRect(0, 0, cw, ch);
      g.setTransform(e, 0, 0, e, -x * e, -y * e);
      g.fill(forma, 'evenodd');
      modo(g, 'destination-in');
      g.translate(0, BAJA);
      g.fill(forma, 'evenodd');
      g.translate(0, -BAJA);
      if (z) {
        const techos = new Path2D();
        for (const { techo } of formas.lomas) techos.addPath(techo);
        g.fill(techos);
      } else {
        g.fill(formas.suelo, 'evenodd');
        // The river goes on under the terrace, but the terrace is in front of it.
        modo(g, 'destination-out');
        for (const { pared } of formas.lomas) for (const q of pared) g.fill(q);
      }
    });
    const m = { de: a, agua, c, x, y, e };
    aguas.set(z, m);
    return m;
  }

  function olasDe(isla: Isla, z: number): readonly Ola[] {
    const { agua } = mundo.reflejo();
    let suyas = olas.get(isla);
    if (suyas?.de !== agua) olas.set(isla, (suyas = { de: agua, por: new Map() }));
    const ya = suyas.por.get(z);
    if (ya) return ya;
    const r: Ola[] = [],
      { x0, y0, x1, y1 } = isla.caja;
    for (let y = y0; y < y1; y += 17)
      for (let x = x0; x < x1; x += 30) {
        const px = x + hash(x, y, 440) * 26,
          py = y + hash(x, y, 441) * 12;
        if (enCampo(agua, px, py) > 9)
          r.push({
            x: px,
            y: py * K - z,
            l: 4 + 9 * hash(x, y, 442),
            v: hash(x, y, 443),
          });
      }
    suyas.por.set(z, r);
    return r;
  }

  const seTiende = (f: Faro): boolean => enCampo(mundo.reflejo().agua, f.x, f.y + 70) > -30;
  /** Over the picture of the island, that already has the light of now. `c` is in units of the world. */
  function reflejar(
    c: Lienzo,
    p: Pintada,
    a: Hoja,
    formas: Siluetas,
    cosas: readonly Reflejada[],
    faros: readonly Faro[],
    aguas: Aguas,
    zona: Caja | null,
  ): void {
    const l = mundo.luz(),
      { color } = mundo.reflejo(),
      [ax, ay] = mundo.foco(),
      noche = mundo.oscuro();
    for (const z of [0, ALTO]) {
      const donde = dondeSeVe(p, a, formas, z, aguas, zona);
      if (!donde) continue;
      const { c: mascara, x, y, e } = donde,
        { width: cw, height: ch } = mascara,
        corte = zona ? enPixeles(zona, x, y, e, 2) : { x: 0, y: 0, w: cw, h: ch };
      if (corte.x > cw || corte.y > ch || corte.x + corte.w < 0 || corte.y + corte.h < 0) continue;
      const q = talleres.de('sombras', cw, ch);
      dentroDe(q, corte, () => {
        q.setTransform(e, 0, 0, e, -x * e, (BAJA - y) * e);
        const cielo = q.createRadialGradient(ax, ay, 60, ax, ay, 1100);
        cielo.addColorStop(0, css(mezclar(color, BLANCO, 0.35), Math.min(1, l.aguaA * 1.5)));
        cielo.addColorStop(0.45, css(color, l.aguaA));
        cielo.addColorStop(1, css(color, l.aguaA * 0.5));
        q.fillStyle = cielo;
        q.fillRect(x, y - BAJA, cw / e, ch / e);
        ondular(q, olasDe(p.isla, z), zona);
        q.globalAlpha = 0.42;
        for (const o of cosas) {
          if (o.z !== z || (zona && !seTocan(zona, reflejoDe(o)))) continue;
          const s = o.estampa();
          q.save();
          q.transform(1, 0, 0, -0.62, o.x, o.y * K - z + 2);
          poner(q, s);
          q.restore();
        }
        if (noche > 0.05) for (const f of faros) if (f.z === z && seTiende(f)) columna(q, f, noche);
        q.setTransform(1, 0, 0, 1, 0, 0);
        modo(q, 'destination-in');
        q.drawImage(mascara, 0, 0);
      });
      modo(c, 'source-over');
      c.drawImage(q.canvas, 0, 0, cw, ch, x, y, cw / e, ch / e);
    }
  }

  /** Small waves lying down, each one with a piece of the sky: more of them on the way to the light. */
  function ondular(q: Lienzo, suyas: readonly Ola[], zona: Caja | null): void {
    const l = mundo.luz(),
      [ax] = mundo.foco();
    q.strokeStyle = css(mezclar(l.halo, l.sol, 0.45));
    q.lineCap = 'round';
    for (const o of suyas) {
      if (zona && !seTocan(zona, { x0: o.x - 16, y0: o.y, x1: o.x + 16, y1: o.y + BAJA + 6 }))
        continue;
      const cerca = 1 - Math.min(0.88, Math.abs(o.x - ax) / 620);
      if (o.v > cerca * 0.85) continue;
      q.globalAlpha = Math.min(1, l.aguaA * 1.5) * (0.35 + 0.65 * cerca);
      q.lineWidth = 1.6 + o.v * 2;
      q.beginPath();
      q.moveTo(o.x - o.l, o.y);
      q.quadraticCurveTo(o.x, o.y + 1.6, o.x + o.l, o.y);
      q.stroke();
    }
  }
  return { reflejar, seTiende };
}
/** Where the picture of something is seen in the water, upside down. */
export function reflejoDe({ x, y, z, silueta: s }: Reflejada): Caja {
  const pie = y * K - z + 2 + BAJA;
  return { x0: x + s.x, y0: pie - 0.62 * (s.y + s.h), x1: x + s.x + s.w, y1: pie - 0.62 * s.y };
}
/** Where a lamp leaves its long light on the water. */
export const columnaDe = ({ x, sy }: Faro): Caja => ({
  x0: x - 8,
  y0: sy,
  x1: x + 8,
  y1: sy + 100,
});
/** A box of the world in the pixels of a canvas that begins at `x`, `y` and has `e` of them for each unit. */
export function enPixeles(
  { x0, y0, x1, y1 }: Caja,
  x: number,
  y: number,
  e: number,
  margen = 0,
): Corte {
  const px = Math.floor((x0 - x) * e) - margen,
    py = Math.floor((y0 - y) * e) - margen;
  return {
    x: px,
    y: py,
    w: Math.ceil((x1 - x) * e) + margen - px,
    h: Math.ceil((y1 - y) * e) + margen - py,
  };
}
/** A lamp over the water is a long light on it. */
function columna(q: Lienzo, { x, sy }: Faro, noche: number): void {
  const v = q.createLinearGradient(0, sy, 0, sy + 90);
  v.addColorStop(0, 'rgba(255, 206, 110, .9)');
  v.addColorStop(1, 'rgba(255, 206, 110, 0)');
  q.globalAlpha = 0.55 * noche;
  q.fillStyle = v;
  q.beginPath();
  q.ellipse(x, sy + 44, 7, 46, 0, 0, TAU);
  q.fill();
}
