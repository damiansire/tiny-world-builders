/* Everything that shines on its own, over the air: the lamps, the water, the dust and what flies at night. */
import { computed } from '@angular/core';
import { TAU } from '../../../drawings/pincel';
import { nivelEn, tapado } from '../../floating-islands/engine/derivar';
import type { SeVe } from '../../floating-islands/engine/luz';
import { K, enCampo, hash, islaEn } from '../../floating-islands/engine/suelo';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import type { Faro } from './faros';
import type { Mundo } from './mundo';
import { modo } from './talleres';

interface Destello {
  readonly x: number;
  readonly sy: number;
  readonly i: number;
  readonly fase: number;
  readonly ritmo: number;
}
const MOTAS = 34,
  DESTELLOS = 90;

export function crearBrillos(
  ctx: Lienzo,
  mundo: Mundo,
  faros: () => readonly (readonly Faro[])[],
  halo: (color: string) => HTMLCanvasElement,
  flota: (i: number) => number,
) {
  /** The places of the water that sparkle. */
  const destellos = computed(() => {
    const { suelo, mojado } = mundo.entorno(),
      islas = mundo.islas(),
      r: Destello[] = [];
    for (let y = -640; y < 700; y += 34)
      for (let x = -1400; x < 1500; x += 46) {
        const px = x + (hash(x, y, 420) - 0.5) * 40,
          py = y + (hash(x, y, 421) - 0.5) * 26;
        if (enCampo(mojado, px, py) < 14 || enCampo(suelo.tierra, px, py) < 6) continue;
        // As low as the water, and not over the grass of the edge that is before it.
        if (tapado(suelo, px, py, 8 + 16)) continue;
        const i = islaEn(islas, px, py);
        if (i >= 0)
          r.push({
            x: px,
            sy: py * K - nivelEn(suelo, px, py) + 8,
            i,
            fase: hash(x, y, 422) * TAU,
            ritmo: 0.8 + hash(x, y, 423),
          });
      }
    // They come from the back to the front: when there are too many, some of each river stay.
    const n = Math.min(DESTELLOS, r.length);
    return Array.from({ length: n }, (_, k) => r[Math.floor((k * r.length) / n)]);
  });

  return function brillar(t: number, seVe: SeVe): void {
    const l = mundo.luz(),
      noche = mundo.oscuro(),
      asoma = mundo.asoma(),
      [ax, ay] = mundo.foco();
    const pon = (color: string, x: number, y: number, r: number, a: number, ry = r): void => {
      if (!seVe(x - r, y - ry, x + r, y + ry)) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(halo(color), x - r, y - ry, 2 * r, 2 * ry);
    };
    modo(ctx, 'lighter');
    if (l.aguaA > 0.02)
      for (const d of destellos()) {
        const s = Math.sin(t * d.ritmo * 1.5 + d.fase),
          cerca = 1 - Math.min(0.75, Math.abs(d.x - ax) / 900);
        if (s > 0.25)
          pon(
            '#fff3d8',
            d.x,
            d.sy + flota(d.i),
            11,
            (s - 0.25) * 1.5 * cerca * (0.35 + l.aguaA),
            3.2,
          );
      }
    if (noche > 0.04)
      for (const suyos of faros())
        for (const f of suyos)
          if (f.halo) {
            const tiembla =
              0.025 * Math.sin(t * 2.1 + f.fase) + 0.015 * Math.sin(t * 5.3 + f.fase * 2);
            pon(f.tono, f.x, f.sy - f.alto + flota(f.i), f.halo * (1 + tiembla), noche * f.suave);
          }
    if (mundo.esDeNoche())
      for (const p of mundo.luciernagas())
        for (let q = 0; q < 2; q++) {
          const f = p.k * 1.7 + q * 2.6,
            a = Math.sin(t * 1.1 + f * 5);
          if (a > 0.05)
            pon(
              '#d8ff8a',
              p.x + Math.sin(t * 0.31 + f) * 46 + Math.sin(t * 0.83 + f * 2) * 14,
              p.y * K - p.z - 34 - q * 22 + Math.sin(t * 0.47 + f * 3) * 20,
              10,
              a * asoma,
            );
        }
    else if (l.rayoA > 0.2)
      for (let k = 0; k < MOTAS; k++) {
        const cae = hash(k, 2, 430) * 620 + t * (5 + 6 * hash(k, 3, 430));
        pon(
          '#ffe7b0',
          ax + (hash(k, 1, 430) - 0.5) * 1500 + Math.sin(t * 0.13 + k) * 50,
          ay + 60 + (cae % 620),
          3.4 + 4 * hash(k, 4, 430),
          (0.5 + 0.5 * Math.sin(t * 0.7 + k * 2)) * l.rayoA,
        );
      }
    modo(ctx, 'source-over');
  };
}
