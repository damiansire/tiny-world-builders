/* The little flags between two houses. All of them are only a few shapes: one of ink and one for each color. */
import { TINTA } from '../../../../drawings/pincel';
import { claveDeCasa, type Cosa } from '../cosas';
import { mez } from '../numeros';
import { PISO } from '../porte';
import { CZ } from '../suelo';
import type { Caja, Casa, Guirnalda, Lienzo, Punto } from '../tipos';

const COLORES = ['#ff6f5e', '#ffd46a', '#6fbfb0', '#f637a8', '#c9b6ff'],
  /** Between one flag and the next, and how much the string falls. */
  CADA = 21,
  CAE = 34;

export function pintarGuirnaldas(
  ctx: Lienzo,
  guirnaldas: readonly Guirnalda[],
  cosas: ReadonlyMap<string, Cosa>,
  estaEntera: (clave: string) => boolean,
  [x0, y0, x1, y1]: Caja,
  t: number,
): void {
  /** Under the roof of a house, when it is already there. */
  const gancho = (c: Casa): Punto | null => {
    const o = cosas.get(claveDeCasa(c.id));
    return o && estaEntera(o.clave) ? [o.x, o.sy - (c.pisos * PISO + 12) * CZ] : null;
  };
  const hilos = new Path2D(),
    banderas = COLORES.map(() => new Path2D());
  let hay = false;
  for (const { a, b } of guirnaldas) {
    const p = gancho(a),
      q = gancho(b);
    if (!p || !q) continue;
    if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1) continue;
    if (Math.max(p[1], q[1]) + CAE < y0 || Math.min(p[1], q[1]) > y1) continue;
    hay = true;
    const n = Math.max(6, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / CADA));
    const en = (u: number): Punto => [
      mez(p[0], q[0], u) + Math.sin(t * 1.6 + u * 7) * 2,
      mez(p[1], q[1], u) + Math.sin(u * Math.PI) * CAE + Math.sin(t * 2.1 + u * 9) * 1.4,
    ];
    hilos.moveTo(...en(0));
    for (let k = 1; k <= n * 2; k++) hilos.lineTo(...en(k / n / 2));
    for (let k = 1; k < n; k++) {
      const [x, y] = en(k / n),
        bandera = banderas[k % COLORES.length];
      bandera.moveTo(x - 6.5, y);
      bandera.lineTo(x + 6.5, y + 0.6);
      bandera.lineTo(x + Math.sin(t * 3 + k) * 2.4, y + 14);
      bandera.closePath();
    }
  }
  if (!hay) return;
  ctx.lineWidth = 2;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke(hilos);
  banderas.forEach((bandera, k) => {
    ctx.stroke(bandera);
    ctx.fillStyle = COLORES[k];
    ctx.fill(bandera);
  });
}
