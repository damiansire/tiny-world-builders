/* The floors: tiles, stones or boards. */
import { azar } from '../../../../drawings/azar';
import { D, mitadDe } from '../casa';
import { PAREDES } from '../colores';
import type { Pincel } from '../proyeccion';
import type { Casa } from '../tipos';

export function pintarSuelo(v: Pincel, casa: Casa): void {
  const m = mitadDe(casa);
  v.acostada(0, -m, m, 0, D, PAREDES[casa.estilo].junta, 0);
  if (casa.estilo === 'taller') baldosas(v, casa);
  else if (casa.estilo === 'hongo' && v.p === 0) piedras(v, casa);
  else tablas(v, casa);
}
function baldosas(v: Pincel, casa: Casa): void {
  const m = mitadDe(casa),
    c = PAREDES[casa.estilo],
    n = Math.round((2 * m) / 34),
    w = (2 * m) / n;
  for (let k = 0; k < n; k++)
    for (let f = 0; f < 5; f++) {
      const x = -m + k * w,
        z = f * 26;
      v.acostada(
        0,
        x + 0.6,
        x + w - 0.6,
        z + 0.8,
        z + 25.4,
        c.suelo[((k + f) % 2) + (azar(k * 3 + f * 7) > 0.7 ? 2 : 0)],
        0,
      );
    }
}
function piedras(v: Pincel, casa: Casa): void {
  const m = mitadDe(casa),
    c = PAREDES[casa.estilo];
  for (let f = 0; f < 5; f++)
    for (let x = -m, k = 0; x < m; k++) {
      const w = 30 + azar(f * 9 + k * 4.3) * 26,
        b = Math.min(m, x + w),
        z = f * 26;
      if (b - x > 4) {
        v.cara(
          [
            [x + 1.6, 0, z + 4],
            [x + 5, 0, z + 1.6],
            [b - 5, 0, z + 1.6],
            [b - 1.6, 0, z + 4],
            [b - 1.6, 0, z + 22],
            [b - 5, 0, z + 24.6],
            [x + 5, 0, z + 24.6],
            [x + 1.6, 0, z + 22],
          ],
          c.suelo[Math.floor(azar(f * 5 + k * 2.1) * 4)],
          0,
        );
        v.raya([x + 7, 0, z + 23], [b - 8, 0, z + 23], 'rgba(255,250,225,.4)', 1);
      }
      x = b;
    }
}
const ARRIBA_DEL_HONGO = ['#b98a62', '#ad7d57', '#c4976e', '#a5754f'];
function tablas(v: Pincel, casa: Casa): void {
  const m = mitadDe(casa),
    tonos = casa.estilo === 'hongo' ? ARRIBA_DEL_HONGO : PAREDES[casa.estilo].suelo,
    n = Math.round((2 * m) / 21),
    w = (2 * m) / n;
  for (let k = 0; k < n; k++) {
    const x = -m + k * w,
      corte = 24 + azar(k * 7.7 + v.p) * 84;
    for (const [a, b, s] of [
      [0, corte, 0],
      [corte + 1, D, 1],
    ]) {
      v.acostada(
        0,
        x + 0.6,
        x + w - 0.6,
        a,
        b,
        tonos[Math.floor(azar(k * 3.1 + s * 5 + v.p * 11) * 4)],
        0,
      );
      v.raya([x + 3, 0, a + 3], [x + 3, 0, b - 3], 'rgba(255,232,190,.16)', 1.4);
    }
    if (azar(k * 2.9) > 0.6)
      v.raya(
        [x + w * 0.6, 0, corte * 0.3],
        [x + w * 0.55, 0, corte * 0.75],
        'rgba(80,35,40,.25)',
        1.1,
      );
  }
}
