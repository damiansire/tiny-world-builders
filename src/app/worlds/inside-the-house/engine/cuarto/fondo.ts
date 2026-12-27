/* The back wall, from the front: its paper, its lower part and its timber. */
import { azar } from '../../../../drawings/azar';
import { H, MOD, mitadDe } from '../casa';
import { PAREDES } from '../colores';
import type { Casa, Estilo, Lienzo } from '../tipos';
import { elipse, forma, linea, pintar, rect } from '../trazos';

export function pintarFondo(q: Lienzo, casa: Casa, p: number): void {
  const c = PAREDES[casa.estilo],
    m = mitadDe(casa),
    z = casa.estilo === 'taller' ? 34 : 40,
    techo = p === casa.pisos - 1 ? 420 : H;
  q.fillStyle = c.pared;
  q.fillRect(-m - 4, -techo, 2 * m + 8, techo + 4);
  PAPEL[casa.estilo](q, m, techo, p);
  if (casa.estilo === 'taller') ladrillos(q, m, z);
  else tableros(q, casa, z);
  rect(q, -m - 4, -z - 5, 2 * m + 8, 7, 1, c.maderaClara, 1.9);
  rect(q, -m - 4, -5, 2 * m + 8, 7, 0, c.madera, 1.6);
  maderas(q, casa, p, techo);
}
type Papel = (q: Lienzo, m: number, techo: number, p: number) => void;
const PAPEL: Readonly<Record<Estilo, Papel>> = {
  gema(q, m, techo) {
    const c = PAREDES.gema;
    for (let f = 0; f < techo / 17; f++)
      for (let k = 0; k * 26 < 2 * m + 26; k++) {
        const x = -m + k * 26 + (f % 2) * 13,
          y = -50 - f * 17;
        forma(q, c.papel, 0, [x, y - 5], [x + 3.6, y], [x, y + 5], [x - 3.6, y]);
      }
  },
  hongo(q, m, techo, p) {
    const c = PAREDES.hongo;
    for (let k = 0; k < 60; k++)
      elipse(
        q,
        azar(k * 3.3 + p) * 2 * m - m,
        -40 - azar(k * 7.1) * (techo - 40),
        8 + azar(k) * 22,
        3 + azar(k * 2) * 5,
        'rgba(255,248,224,.4)',
      );
    for (let k = 0; k < 26; k++) {
      const x = azar(k * 4.7 + p * 3) * 2 * m - m,
        y = -46 - azar(k * 9.2) * (techo - 60);
      linea(q, c.papel, 1.8, [x, y], [x + 9, y + 1.5]);
      linea(q, c.papel, 1.8, [x + 4, y + 5], [x + 12, y + 6]);
    }
  },
  taller(q, m, techo) {
    const c = PAREDES.taller;
    for (let x = -m; x < m; x += 17) {
      q.fillStyle = azar(x * 0.37) > 0.55 ? c.papel : 'rgba(255,255,255,.14)';
      q.fillRect(x, -techo, 16, techo);
      linea(q, 'rgba(50,90,90,.3)', 1.2, [x, -techo], [x, 0]);
    }
  },
};
function ladrillos(q: Lienzo, m: number, z: number): void {
  const c = PAREDES.taller;
  q.fillStyle = '#8f5540';
  q.fillRect(-m, -z, 2 * m, z);
  for (let f = 0; f < 3; f++)
    for (let x = -m - (f % 2) * 14, k = 0; x < m; x += 28, k++)
      rect(
        q,
        x + 0.8,
        -z + 0.8 + f * 11.3,
        26.4,
        9.8,
        2,
        c.zocalo[Math.floor(azar(k * 3 + f * 8) * 3)],
        0,
      );
}
function tableros(q: Lienzo, casa: Casa, z: number): void {
  const c = PAREDES[casa.estilo],
    m = mitadDe(casa);
  const redondo = casa.estilo === 'hongo';
  q.fillStyle = c.zocalo[0];
  q.fillRect(-m, -z, 2 * m, z);
  for (let x = -m, k = 0; x < m; x += MOD / 4, k++) {
    rect(q, x + 4, -z + 7, MOD / 4 - 8, z - 13, redondo ? 9 : 3, c.zocalo[2], 0);
    rect(q, x + 5.5, -z + 9, MOD / 4 - 11, z - 16, redondo ? 8 : 2, c.zocalo[1], 0);
  }
}
function maderas(q: Lienzo, casa: Casa, p: number, techo: number): void {
  const c = PAREDES[casa.estilo],
    m = mitadDe(casa),
    ultimo = p === casa.pisos - 1;
  // The ends are cut straight: they go into the next timber.
  const palo = (x0: number, y0: number, x1: number, y1: number, w: number): void => {
    const largo = Math.hypot(x1 - x0, y1 - y0);
    q.save();
    q.translate(x0, y0);
    q.rotate(Math.atan2(y1 - y0, x1 - x0));
    q.beginPath();
    q.rect(0, -w / 2, largo, w);
    pintar(q, null, 3.6);
    pintar(q, c.madera);
    q.fillStyle = c.maderaClara;
    q.fillRect(0, -w * 0.36, largo, w * 0.26);
    q.restore();
  };
  if (casa.estilo === 'gema') {
    const y = -H - 14;
    if (ultimo)
      for (const l of [-1, 1]) {
        palo(l * (m - 26), y, l * (m - 26 - 100), y - 100, 8);
        palo(l * MOD * 0.9, y, l * 8, y - 128, 8);
      }
    for (let k = 1; k < casa.cols; k++)
      palo(-m + k * MOD, -40, -m + k * MOD, ultimo ? y : -techo, 9);
    if (ultimo) {
      for (let k = 2; k < casa.cols - 1; k++) palo(-m + k * MOD, y, -m + k * MOD, -techo, 7);
      palo(-m, y - 92, m, y - 92, 8);
      palo(-m, y, m, y, 11);
    }
  } else if (casa.estilo === 'hongo') {
    for (const x of [-m + 6, m - 6]) palo(x, -40, x, -techo, 10);
    if (ultimo) palo(-m, -H + 4, m, -H + 4, 9);
  } else {
    for (let k = 0; k <= casa.cols; k += 1) palo(-m + k * MOD, -40, -m + k * MOD, -techo, 7);
    palo(-m, -128, m, -128, 6);
  }
}
