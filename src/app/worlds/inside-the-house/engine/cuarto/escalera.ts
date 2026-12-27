/* What goes from one floor to the next one: the stairs, and the pipe of a stove. */
import { D, ESCALERA, H, cielorraso } from '../casa';
import { PAREDES } from '../colores';
import type { Pincel } from '../proyeccion';
import type { Casa, Escalera, Estilo, Tubo } from '../tipos';
import { elipse, linea, pintar, rect, varilla } from '../trazos';

const { fondo, pasos, largo } = ESCALERA,
  z0 = D - fondo,
  /** How wide a step is. */
  w = largo / pasos;
const HACIA_ABAJO = ['#d9a069', '#b98052', '#946043', '#6d4438', '#523244'];
/** The left side of a step: the first one is the lowest. */
const escalon = (e: Escalera, k: number): number =>
  e.sube > 0 ? e.x0 + k * w : e.x1 - (k + 1) * w;

/** From above: the hole, its first steps, and the rail so nobody falls. */
export function pintarHueco(v: Pincel, e: Escalera, estilo: Estilo): void {
  const c = PAREDES[estilo],
    donde = (k: number) => escalon(e, k);
  v.acostada(0, e.x0, e.x1, z0, D - 1, '#3a2338', 2.2);
  HACIA_ABAJO.forEach((color, n) => {
    const x = donde(pasos - 1 - n);
    v.acostada(-4 * n, x + 1, x + w, z0 + 3, D - 3, color, 1.3);
  });
  const a = e.sube > 0 ? e.x0 : e.x0 + 26,
    b = e.sube > 0 ? e.x1 - 26 : e.x1;
  for (let q = a + 4; q < b; q += 15)
    v.caja(q - 1.6, q + 1.6, 0, 32, z0 - 3, z0, [c.maderaClara, c.maderaClara, c.madera], 1.3);
  v.caja(a - 2, b + 2, 32, 37, z0 - 5, z0 + 1, [c.maderaClara, '#dba877', c.madera], 1.8);
  for (const q of [a, b]) {
    v.caja(q - 3.4, q + 3.4, 0, 41, z0 - 6, z0 + 2, [c.madera, '#dba877', c.madera], 1.8);
    v.plano(q, 0, z0 - 5, (k) => elipse(k, 0, -44, 4, 4, '#f2c27a', 1.6));
  }
}
export function pintarEscalera(v: Pincel, e: Escalera, estilo: Estilo): void {
  const c = PAREDES[estilo],
    donde = (k: number) => escalon(e, k);
  const orden = Array.from({ length: pasos }, (_, k) => k).sort(
    (a, b) => Math.abs(donde(b) + w / 2) - Math.abs(donde(a) + w / 2),
  );
  for (const k of orden)
    v.caja(
      donde(k),
      donde(k) + w,
      0,
      (k + 1) * (H / pasos),
      z0,
      D,
      [c.maderaClara, '#e3b07c', c.madera],
      1.5,
    );
  v.plano(0, 0, z0 - 0.4, (q) => {
    const X = (u: number): number => (e.sube > 0 ? e.x0 + u : e.x1 - u),
      alto = H / pasos;
    // One board for the whole side, and a small cupboard under it.
    q.beginPath();
    q.moveTo(X(0), 0);
    for (let k = 0; k < pasos; k++) {
      q.lineTo(X(k * w), -(k + 1) * alto);
      q.lineTo(X((k + 1) * w), -(k + 1) * alto);
    }
    q.lineTo(X(largo), 0);
    q.closePath();
    pintar(q, c.madera, 2);
    q.save();
    q.clip();
    for (let k = 1; k < 9; k++)
      linea(q, 'rgba(40,15,40,.22)', 1.4, [X(k * 17), 0], [X(k * 17), -150]);
    q.restore();
    for (let k = 0; k < pasos; k++)
      rect(
        q,
        Math.min(X(k * w - 2), X((k + 1) * w)),
        -(k + 1) * alto - 1.5,
        w + 2,
        4,
        1,
        '#e3b07c',
        1.3,
      );
    const a = Math.min(X(84), X(126));
    rect(q, a, -70, 42, 68, [18, 18, 2, 2], c.maderaClara, 2);
    rect(q, a + 5, -63, 32, 57, [13, 13, 1, 1], c.madera, 1.4);
    elipse(q, a + (e.sube > 0 ? 9 : 33), -33, 2.2, 2.2, '#ffe08a', 1.2);
    // The handrail.
    for (let k = 0; k < pasos; k++) {
      const x = X((k + 0.5) * w),
        y = -(k + 1) * alto;
      varilla(q, '#dba877', 1.7, 3.8, [x, y], [x, y - 30]);
    }
    varilla(q, '#c98d5f', 4.2, 7.5, [X(2), -alto - 26], [X(largo), -H - 32]);
    rect(q, X(2) - 4, -48, 8, 48, 2, c.maderaClara, 1.9);
    elipse(q, X(2), -52, 5, 5, '#f2c27a', 1.7);
  });
}
export function pintarTubo(v: Pincel, t: Tubo, casa: Casa): void {
  const alto = t.piso < casa.pisos - 1 ? H : cielorraso(casa, t.piso, t.x);
  v.plano(t.x, 0, t.z, (c) => {
    rect(c, -7, -alto - 60, 14, alto + 60 - t.desde, 0, '#6b5a78', 2.2);
    c.fillStyle = '#8f7d9c';
    c.fillRect(-5.5, -alto - 60, 3.6, alto + 60 - t.desde);
    for (let y = t.desde + 22; y < alto; y += 44) rect(c, -9, -y - 3, 18, 6, 2, '#5a4a63', 1.7);
    if (!t.desde) rect(c, -12, -6, 24, 7, 2, '#d98c52', 1.9);
  });
}
