/* What a house with four corners is made of: its stone, its walls and its chimney. */
import { azar } from '../../../../drawings/azar';
import { poligono } from '../../../../drawings/pincel';
import type { Punto } from '../iso';
import {
  PIEDRA,
  cara,
  linea,
  luz,
  mezcla,
  pintar,
  placa,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { caja, cilindro, dosParedes, type Pared } from './volumen';

/** A foot of stones under a building that goes `a` to each side. */
export function pieDePiedra(c: Lienzo, a: number, alto: number, color = PIEDRA): void {
  caja(c, [-a, -a, a, a, 0, alto], color, { tinta: 2 });
  for (const f of dosParedes(a, 0))
    f.en(c, () => {
      const fin = a * 2;
      for (let u = 1.4, k = 0; u < fin - 4; k++) {
        const w = Math.min(8 + 8 * azar(k * 3.1 + (f.lado === 'i' ? 1 : 9) + a), fin - 1.4 - u),
          tono = mezcla(color, k % 3 ? '#efe2c4' : '#b9a68c', 0.5 * azar(k * 7 + a));
        placa(c, [u, -alto + 1.6, w - 1.4, alto - 2.4], 2.4, f.tono(tono));
        u += w;
        linea(
          c,
          [
            [u - 0.6, -alto + 1],
            [u - 0.6, 0],
          ],
          1,
          sombra(f.tono(color), 0.42),
        );
      }
    });
}

/** One wall of one floor. The one under the roof is in its shade. */
export function muro(
  c: Lienzo,
  f: Pared,
  alto: number,
  taller: boolean,
  s: number,
  bajoElTecho: boolean,
): void {
  const L = f.largo,
    color = f.tono(taller ? '#d3ece3' : '#fdeed8', 0.27),
    borde = [f.p(0, 0), f.p(L, 0), f.p(L, alto), f.p(0, alto)];
  cara(c, borde, color, 2);
  recortar(
    c,
    () => poligono(c, borde),
    () =>
      f.en(c, () => {
        if (taller) tablas(c, L, alto, color, s);
        else revoque(c, L, alto, color, f.tono('#e2a987'), s);
        c.fillStyle = 'rgba(92,48,110,.20)';
        c.fillRect(0, -alto, L, bajoElTecho ? 13 : 6);
        c.fillStyle = 'rgba(92,48,110,.12)';
        if (bajoElTecho) c.fillRect(0, -alto, L, 19);
        c.fillStyle = 'rgba(92,48,110,.10)';
        c.fillRect(0, -7, L, 7);
      }),
  );
  f.en(c, () => {
    const color = f.tono(taller ? '#c4895a' : '#eec9a4');
    for (const alFinal of [false, true])
      if (taller) poste(c, alFinal ? L - 6 : 0, alto, color);
      else esquinero(c, alFinal ? L : null, alto, color);
  });
}
function tablas(c: Lienzo, L: number, alto: number, color: string, s: number): void {
  const raya = (de: Punto, a: Punto, ancho: number, tono: string): void =>
    linea(c, [de, a], ancho, tono);
  for (let z = 7; z < alto; z += 7) {
    raya([0, -z], [L, -z], 1.1, sombra(color, 0.2));
    raya([0, -z + 1.2], [L, -z + 1.2], 0.9, luz(color, 0.55));
  }
  for (let k = 0; k < 9; k++) {
    const x = azar(s + k) * L,
      z = Math.floor((azar(s + k * 5) * alto) / 7) * 7;
    raya([x, -z], [x, -z - 7], 1.1, sombra(color, 0.25));
  }
}
/** Plaster that fell here and there, with its bricks. */
function revoque(
  c: Lienzo,
  L: number,
  alto: number,
  color: string,
  ladrillo: string,
  s: number,
): void {
  for (let k = 0; k < 4; k++) {
    const x = 6 + azar(s + k * 3) * (L - 20),
      z = 4 + azar(s + k * 11) * (alto - 14);
    for (const [j, dx] of [0, 5, -3].entries())
      placa(c, [x + dx, -z - j * 4.4, 8, 3.4], 1.2, mezcla(color, ladrillo, 0.5));
  }
  c.beginPath();
  c.ellipse(L * 0.2, -alto * 0.6, L * 0.2, alto * 0.24, 0.3, 0, Math.PI * 2);
  pintar(c, luz(color, 0.4));
}
function poste(c: Lienzo, x: number, alto: number, color: string): void {
  placa(c, [x, -alto, 6, alto], 0, color, { tinta: 0.9 });
  linea(
    c,
    [
      [x + 1.6, -alto + 2],
      [x + 1.6, -2],
    ],
    1,
    luz(color, 0.4),
  );
}
/** Stones, one long and one short, that hold a corner. */
function esquinero(c: Lienzo, final: number | null, alto: number, color: string): void {
  for (let z = 0, k = 0; z < alto - 2; z += 9, k++) {
    const w = k % 2 ? 7 : 11;
    placa(
      c,
      [final === null ? 0 : final - w, -Math.min(alto, z + 8.4), w, Math.min(8.4, alto - z)],
      1.4,
      color,
      { tinta: 0.6, de: sombra(color, 0.5) },
    );
  }
}

export function chimenea(c: Lienzo, x: number, y: number, z0: number, taller: boolean): void {
  const z1 = z0 + 54,
    ladrillo = '#cf9878';
  if (taller) {
    cilindro(c, [x, y], [5, 5], [z0, z1], '#8d93ab', { tinta: 1.6 });
    cilindro(c, [x, y], [7.6, 7.6], [z1, z1 + 4], '#6f7591', { tinta: 1.6, tapa: '#4a3f58' });
    return;
  }
  const bloque = (a: number, de: number, a2: number, color: string, tinta: number): void =>
    caja(c, [x - a, y - a, x + a, y + a, de, a2], color, { tinta });
  bloque(8, z0, z1, ladrillo, 2);
  for (const f of dosParedes(8, z0, x, y))
    f.en(c, () => {
      for (let z = 4, k = 0; z < 54; z += 5, k++) {
        const u = k % 2 ? 5 : 10;
        c.beginPath();
        c.moveTo(0, -z);
        c.lineTo(16, -z);
        c.moveTo(u, -z);
        c.lineTo(u, -z + 5);
        trazo(c, 1, sombra(f.tono(ladrillo), 0.3));
      }
    });
  bloque(10.5, z1, z1 + 5, '#e4b592', 1.8);
  bloque(5, z1 + 5, z1 + 6, '#5b4152', 0);
}
