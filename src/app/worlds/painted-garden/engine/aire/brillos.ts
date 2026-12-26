/* The short lines of light that come and go on the water. */
import { computed } from '@angular/core';
import type { Mundo } from '../mundo';
import { azar } from '../numeros';
import { CZ, G, N, NIVEL, O } from '../suelo';
import type { Caja, Lienzo } from '../tipos';

export function crearBrillos(mundo: Mundo) {
  /** Where they can be: away from the bank that is closer to us, that would cover them. */
  const lugares = computed(() => {
    const z = mundo.terreno(),
      hay: { readonly x: number; readonly y: number; readonly suyo: number }[] = [];
    for (let k = 0; k < z.length - 3 * N; k++) {
      const hondo = z[k] < NIVEL - 5 && z[k + 2 * N] < NIVEL - 3 && z[k + 3 * N] < NIVEL;
      if (!hondo || azar(k, 41) <= 0.45) continue;
      hay.push({
        x: O + (k % N) * G + azar(k, 42) * 10,
        y: O + Math.floor(k / N) * G - NIVEL * CZ + azar(k, 43) * 10,
        suyo: azar(k, 44),
      });
    }
    return hay;
  });
  return {
    pintar(ctx: Lienzo, [x0, y0, x1, y1]: Caja, t: number): void {
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(240,252,240,.85)';
      ctx.beginPath();
      for (const { x, y, suyo } of lugares()) {
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        const brilla = Math.sin(t * (0.9 + suyo * 0.7) + suyo * 40) - 0.55;
        if (brilla < 0) continue;
        const largo = brilla * (13 + suyo * 16),
          medio = x + ((t * 7 + suyo * 60) % 14) - 7;
        ctx.moveTo(medio - largo, y);
        ctx.quadraticCurveTo(medio, y - 1.6, medio + largo, y);
      }
      ctx.stroke();
    },
  };
}
