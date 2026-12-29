/* Pictures with the light of an hour: a few layers over their own colors. */
import type { Estampa } from '../../floating-islands/engine/estampas';
import type { Punto } from '../../floating-islands/engine/tipos';
import { BLANCO, css, mezclar } from './color';
import type { Mundo } from './mundo';
import { dentroDe, filos, modo, type Talleres } from './talleres';

export interface SinLuz extends Estampa {
  readonly fino: number;
  /** How much of its own color it keeps. */
  readonly claro: number;
}
/** One of the pictures that are lit together. */
export interface Puesta {
  readonly s: SinLuz;
  /** At which side of the light it is, from -1 to 1. */
  readonly zona: number;
  /** The part of it that gives light. */
  readonly brilla: HTMLCanvasElement | null;
  /** Its corner in the sheet, in whole pixels. */
  readonly x: number;
  readonly y: number;
}

/** Towards the light, from the middle of something. */
export function haciaLaLuz([ax, ay]: readonly [number, number], x: number, sy: number): Punto {
  const dx = ax - x,
    dy = Math.min(ay, sy - 90) - sy,
    d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

/**
 * Puts on the corner of `en`, `W` by `H`, all the pictures with the light of now. They go through each canvas
 * together: to go to another one and come back costs as much as many drawings, and each layer needs it.
 */
export function alumbrar(
  mundo: Mundo,
  talleres: Talleres,
  puestas: readonly Puesta[],
  en: HTMLCanvasElement,
  W: number,
  H: number,
): void {
  const l = mundo.luz(),
    astro = mundo.astro(),
    todo = { x: 0, y: 0, w: W, h: H },
    hacia = (zona: number) => haciaLaLuz([0, astro[1]], zona * 620, -40),
    g = en.getContext('2d')!;
  // One alone, in a canvas of its size, is its own sheet.
  let colores = puestas[0].s.c;
  if (puestas.length > 1 || colores.width !== W || colores.height !== H) {
    const c = talleres.de('colores', W, H);
    for (const { s, x, y } of puestas) c.drawImage(s.c, x, y);
    colores = c.canvas;
  }
  const colorDelFilo = css(l.borde),
    /** As thick as so many units of the world. */
    borde = (cual: 'ancho' | 'fino', suyas: readonly Puesta[], mide: number): HTMLCanvasElement =>
      filos(
        talleres.de(cual, W, H),
        colores,
        suyas.map(({ s, zona, x, y }) => {
          const [hx, hy] = hacia(zona),
            { width: w, height: h } = s.c,
            grueso = mide * (w / s.w) * s.fino;
          return { x, y, w, h, dx: -hx * grueso, dy: -hy * grueso };
        }),
        W,
        H,
        colorDelFilo,
      ),
    gruesas = puestas.filter(({ s }) => s.fino === 1),
    conFilo = l.bordeA > 0.02,
    bordeAncho = conFilo && gruesas.length ? borde('ancho', gruesas, 11) : null,
    bordeFino = conFilo ? borde('fino', puestas, 3) : null;

  dentroDe(g, todo, () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    modo(g, 'copy');
    g.drawImage(colores, 0, 0, W, H, 0, 0, W, H);
    modo(g, 'multiply');
    for (const { s, zona, x, y } of puestas) {
      const { width: w, height: h } = s.c,
        [hx, hy] = hacia(zona),
        largo = (Math.abs(hx) * w + Math.abs(hy) * h) / 2,
        cx = x + w / 2,
        cy = y + h / 2,
        d = g.createLinearGradient(
          cx + hx * largo,
          cy + hy * largo,
          cx - hx * largo,
          cy - hy * largo,
        );
      d.addColorStop(0.12, css(mezclar(l.cosa[0], BLANCO, s.claro)));
      d.addColorStop(0.62, css(mezclar(l.cosa[1], BLANCO, s.claro)));
      g.fillStyle = d;
      g.fillRect(x, y, w, h);
    }
    if (bordeAncho) {
      modo(g, 'screen', l.bordeA * 0.3);
      g.drawImage(bordeAncho, 0, 0, W, H, 0, 0, W, H);
    }
    if (bordeFino)
      for (const { s, x, y } of puestas) {
        const { width: w, height: h } = s.c;
        modo(g, 'lighter', l.bordeA * 0.9 * s.fino);
        g.drawImage(bordeFino, x, y, w, h, x, y, w, h);
      }
    modo(g, 'lighter', Math.min(1, l.ventanas * 1.15));
    for (const { brilla, x, y } of puestas) if (brilla) g.drawImage(brilla, x, y);
    // Multiplying and adding paint what is empty too.
    modo(g, 'destination-in');
    g.drawImage(colores, 0, 0, W, H, 0, 0, W, H);
    modo(g, 'source-over');
  });
}
