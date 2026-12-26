/* The other half of the planet: rock in facets, that hangs in the sky with some gems. */
import { azar, limitar } from '../../../drawings/azar';
import { TINTA } from '../../../drawings/pincel';
import type { Lazo } from './contorno';
import { altura, ver } from './mapa';
import type { Lienzo, Punto } from './tipos';
import { cara, mezcla } from './trazos';

/** Facets from side to side, and from top to bottom. */
const N = 34,
  F = 7;
/** From the ground down. */
const TONOS = ['#b98a68', '#a97c66', '#99706f', '#87657c', '#735884', '#5f4b80', '#4d3f74'];
const GEMAS = [[11, 3, 1.1], [14, 4, 1.5], [22, 3, 1.1], [18, 5, 1.2], [20, 5, 0.8]] as const; // prettier-ignore

/** The part of the outline that looks at us, from the right end to the left one. */
function frente(orilla: Lazo): Punto[] {
  const n = orilla.length,
    xs = orilla.map((p) => p.x),
    derecha = xs.indexOf(Math.max(...xs)),
    izquierda = xs.indexOf(Math.min(...xs)),
    cuantos = (izquierda - derecha + n) % n;
  return Array.from({ length: cuantos + 1 }, (_, k) => {
    const p = orilla[(derecha + k) % n];
    return ver(p.x, p.y, altura(0));
  });
}
/** How far down it hangs: a long point below the town and two short ones beside it. `u` goes from -1 to 1. */
function cuelga(u: number): number {
  const punta = (donde: number, ancho: number) => Math.exp(-(((u - donde) / ancho) ** 2));
  return (
    (1 - Math.abs(u) ** 2.4) *
    (190 + 270 * punta(-0.12, 0.3) + 90 * punta(0.52, 0.13) + 70 * punta(-0.62, 0.12))
  );
}
/** The corners of the facets, layer by layer. */
function crearCapas(arriba: readonly Punto[]): Punto[][] {
  const x0 = arriba[0][0],
    x1 = arriba.at(-1)![0],
    R = (x0 - x1) / 2;
  const bordeEn = (x: number): number => {
    const k = Math.max(
        1,
        arriba.findIndex((p, i) => i > 0 && p[0] <= x),
      ),
      [ax, ay] = arriba[k - 1],
      [bx, by] = arriba[k];
    return ay + (by - ay) * limitar((ax - x) / (ax - bx || 1), 0, 1);
  };
  return Array.from({ length: F + 1 }, (_, j) =>
    Array.from({ length: N + 1 }, (_, i): Punto => {
      const a = (i / N) * Math.PI,
        u = Math.cos(a),
        x = (x0 + x1) / 2 + R * u,
        t = (j / F) ** 1.15,
        fijo = j === 0 || i === 0 || i === N,
        suelto = (k: number) => (fijo ? 0 : azar(i * 3.7 + j * 17.3 + k) - 0.5);
      return [
        x - R * u * 0.16 * t + suelto(1) * 40 * Math.sin(a),
        bordeEn(x) + cuelga(u) * (t + suelto(2) * (j === F ? 0.16 : 0.1)),
      ];
    }),
  );
}

export function pintarRoca(ctx: Lienzo, orilla: Lazo): void {
  const capas = crearCapas(frente(orilla)),
    faceta = (j: number, i: number) =>
      [capas[j][i], capas[j][i + 1], capas[j + 1][i + 1], capas[j + 1][i]] as const;
  ctx.beginPath();
  for (let j = 0; j < F; j++)
    for (let i = 0; i < N; i++) {
      faceta(j, i).forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.closePath();
    }
  ctx.lineWidth = 7;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke();
  for (let j = F - 1; j >= 0; j--)
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = faceta(j, i),
        haciaLaLuz = -Math.cos(((i + 0.5) / N) * Math.PI) * 0.42;
      const tono = (k: number): string => {
        const l = haciaLaLuz + (azar(i * 7 + j * 13 + k) - 0.5) * 0.6;
        return l > 0
          ? mezcla(TONOS[j], '#ffe2b8', Math.min(0.34, l * 0.46))
          : mezcla(TONOS[j], '#2a2154', Math.min(0.5, -l * 0.62));
      };
      const rasga = azar(i * 5 + j) < 0.5;
      cara(ctx, rasga ? [a, b, c] : [a, b, d], tono(1));
      cara(ctx, rasga ? [a, c, d] : [b, c, d], tono(2));
    }
  for (const [i, j, e] of GEMAS) racimo(ctx, capas[j][i], e);
}
/** Three gems that grow down from the same place. */
function racimo(ctx: Lienzo, [x, y]: Punto, e: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e, e);
  for (const [dx, gira, z] of [
    [-13, 0.5, 26],
    [12, -0.45, 24],
    [0, 0, 36],
  ]) {
    ctx.save();
    ctx.translate(dx, 0);
    ctx.rotate(Math.PI + gira);
    cara(ctx, [[-7, 0], [-9, -z * 0.6], [0, -z], [9, -z * 0.6], [7, 0]], '#e90464', TINTA, 4.4); // prettier-ignore
    cara(ctx, [[-7, 0], [-9, -z * 0.6], [0, -z], [-1, 0]], '#ff6dbd'); // prettier-ignore
    cara(ctx, [[2, 0], [0, -z], [9, -z * 0.6], [7, 0]], '#b8015f'); // prettier-ignore
    ctx.restore();
  }
  ctx.restore();
}
