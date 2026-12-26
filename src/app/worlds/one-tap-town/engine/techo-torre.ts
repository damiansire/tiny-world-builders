/* A tower ends in a point, with a little ball on top. The mushroom ones only get a taller hat. */
import { limitar } from '../../../drawings/azar';
import { TINTA, bola } from '../../../drawings/pincel';
import { centro, type Parte } from './huella';
import { LADOS, ver } from './mapa';
import type { Celda } from './tablero';
import { alero } from './techo';
import { ROSAS } from './techo-gema';
import type { Dibujo } from './tipos';
import { cara, cinta, entre, giro, mezcla, normal, sombrea } from './trazos';

export const ALTO_DE_LA_PUNTA = { gema: 88, hongo: 74, taller: 74 } as const;

export function techoTorre(c: Celda, d: Dibujo, h0: number): Parte[] {
  const taller = d.volumen!.estilo === 'taller',
    alto = ALTO_DE_LA_PUNTA[d.volumen!.estilo],
    punta = ver(c.x, c.y, h0 + alto),
    caras = LADOS.map((k) => ({ p: c.q[k], q: c.q[(k + 1) % 4] }))
      .filter(({ p, q }) => giro(ver(...p, h0), ver(...q, h0), punta) > 0.4)
      .sort((a, z) => a.p[1] + a.q[1] - z.p[1] - z.q[1]);
  const partes: Parte[] = [
    {
      ...centro(c, h0),
      quieta: true,
      dibujar(ctx) {
        for (const { p, q } of caras)
          cara(ctx, [ver(...p, h0), ver(...q, h0), punta], '#b8015f', TINTA, 5);
        alero(ctx, c, d, h0, taller ? '#3a8f7c' : '#8f0a52');
      },
    },
  ];
  for (const { p, q } of caras) {
    const [nx] = normal(p, q),
      [P0, Q0] = [ver(...p, h0), ver(...q, h0)],
      gajos = taller ? 5 : 2;
    for (let r = 0; r < gajos; r++) {
      const a = entre(P0, Q0, r / gajos),
        z = entre(P0, Q0, (r + 1) / gajos),
        rosa = limitar(Math.round(5.2 - (nx + 0.3) * 3 + (r ? -0.7 : 0.7)), 0, 6),
        color = taller ? sombrea(r % 2 ? '#fdf6ea' : '#55bda5', nx, 0.45) : ROSAS[rosa][1];
      partes.push({
        x: (a[0] + z[0] + punta[0]) / 3,
        y: (a[1] + z[1] + punta[1]) / 3,
        dibujar(ctx) {
          cara(ctx, [a, z, punta], color);
          if (taller) return;
          const claro = mezcla(color, r ? '#b8015f' : '#ff9ad4', 0.28);
          cara(ctx, [entre(a, punta, 0.42), entre(z, punta, 0.42), punta], claro);
        },
      });
    }
  }
  const [x, y] = punta;
  partes.push({
    ...centro(c, h0 + alto),
    dibujar(ctx) {
      cinta(ctx, [[x, y + 2], [x, y - 22]], 4.4); // prettier-ignore
      cinta(ctx, [[x, y], [x, y - 21]], 1.7, '#e9c79a'); // prettier-ignore
      bola(ctx, x, y - 23, 3.6, TINTA);
      bola(ctx, x, y - 23, 2.1, '#ffcf5a');
    },
  });
  return partes;
}
