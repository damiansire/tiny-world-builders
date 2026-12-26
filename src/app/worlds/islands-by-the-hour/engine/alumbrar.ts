/* A picture with the light of an hour: a few layers over its own colors. */
import type { Estampa } from '../../floating-islands/engine/estampas';
import type { Punto } from '../../floating-islands/engine/tipos';
import { BLANCO, css, mezclar } from './color';
import type { Mundo } from './mundo';
import { filo, modo, type Talleres } from './talleres';

export interface SinLuz extends Estampa {
  readonly fino: number;
  /** How much of its own color it keeps. */
  readonly claro: number;
}

/** Towards the light, from the middle of something. */
export function haciaLaLuz([ax, ay]: readonly [number, number], x: number, sy: number): Punto {
  const dx = ax - x,
    dy = Math.min(ay, sy - 90) - sy,
    d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

/**
 * Puts on `en` the picture with the light of now. `zona` is at which side of the light it is, from -1 to 1, and
 * `brilla`, the part of it that gives light.
 */
export function alumbrar(
  mundo: Mundo,
  talleres: Talleres,
  s: SinLuz,
  zona: number,
  en: HTMLCanvasElement,
  brilla: HTMLCanvasElement | null,
): void {
  const l = mundo.luz(),
    { width: w, height: h } = s.c,
    g = en.getContext('2d')!,
    res = w / s.w,
    [hx, hy] = haciaLaLuz([0, mundo.astro()[1]], zona * 620, -40),
    cuadro = { c: s.c, cw: w, ch: h };
  modo(g, 'copy');
  g.drawImage(s.c, 0, 0);
  const largo = (Math.abs(hx) * w + Math.abs(hy) * h) / 2,
    d = g.createLinearGradient(
      w / 2 + hx * largo,
      h / 2 + hy * largo,
      w / 2 - hx * largo,
      h / 2 - hy * largo,
    );
  d.addColorStop(0.12, css(mezclar(l.cosa[0], BLANCO, s.claro)));
  d.addColorStop(0.62, css(mezclar(l.cosa[1], BLANCO, s.claro)));
  modo(g, 'multiply');
  g.fillStyle = d;
  g.fillRect(0, 0, w, h);
  if (l.bordeA > 0.02) {
    const color = css(l.borde);
    if (s.fino === 1) {
      const ancho = filo(talleres, 'filo', cuadro, w, h, [hx, hy], 11 * res, color);
      modo(g, 'screen', l.bordeA * 0.3);
      g.drawImage(ancho, 0, 0);
    }
    const fino = filo(talleres, 'filo', cuadro, w, h, [hx, hy], 3 * res * s.fino, color);
    modo(g, 'lighter', l.bordeA * 0.9 * s.fino);
    g.drawImage(fino, 0, 0);
  }
  if (brilla) {
    modo(g, 'lighter', Math.min(1, l.ventanas * 1.15));
    g.drawImage(brilla, 0, 0);
  }
  // Multiplying and adding paint what is empty too.
  modo(g, 'destination-in');
  g.drawImage(s.c, 0, 0);
}
