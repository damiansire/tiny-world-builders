/* The whole planet, small, in a corner: where the islands are, the village, and which way the ship goes. */
import { TAU, TINTA, poligono } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { ARENA } from './colores';
import { lugarDe } from './contornos';
import { aLaIzquierda, cruz, llevar, punto } from './esfera';
import { ALDEA } from './inicio';
import type { Mirada } from './mirada';
import type { Mundo } from './mundo';
import type { Barco } from './nave';
import type { Lienzo } from './tipos';

type Pixel = readonly [x: number, y: number];
const CASITA: readonly Pixel[] = [
    [-5, 1],
    [0, -5.4],
    [5, 1],
    [3.6, 1],
    [3.6, 6],
    [-3.6, 6],
    [-3.6, 1],
  ],
  FLECHA: readonly Pixel[] = [
    [7, 0],
    [-5, 4.6],
    [-2.6, 0],
    [-5, -4.6],
  ];
/** Next to it, on a wide screen, the page has the arrows. */
const LUGAR_DE_LA_FLECHA = 62;

export function crearGlobito({ cam }: Camara, mundo: Mundo, mirada: Mirada, barco: Barco) {
  return (c: Lienzo): void => {
    const { W, dpr } = cam,
      angosta = W / dpr <= 640,
      r = (angosta ? 27 : 38) * dpr,
      x = W - r - (angosta ? 14 : 14 + LUGAR_DE_LA_FLECHA) * dpr,
      y = r + 14 * dpr,
      { foco: u, f } = mirada,
      d = cruz(f, u);
    const disco = (q: number, color: string, corre = 0): void => {
      c.beginPath();
      c.arc(x - corre, y - corre, q, 0, TAU);
      c.fillStyle = color;
      c.fill();
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    disco(r + 4 * dpr, 'rgba(27, 23, 18, 0.72)');
    disco(r, '#2d6b90');
    c.save();
    c.clip();
    disco(r * 0.86, '#3f8dab', r * 0.25);
    c.fillStyle = '#c4dbaa';
    c.strokeStyle = ARENA.piso;
    c.lineWidth = 1.4 * dpr;
    for (const i of mundo.islas()) {
      if (punto(i.c, u) < -0.1) continue;
      c.beginPath();
      for (const l of i.arena) {
        let sigue = false;
        for (let k = 0; k < l.n; k += 3) {
          const p = lugarDe(l, k);
          if (punto(p, u) < 0) continue;
          const [a, b] = [x + punto(p, d) * r, y - punto(p, f) * r];
          if (sigue) c.lineTo(a, b);
          else c.moveTo(a, b);
          sigue = true;
        }
      }
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
    const marca = (q: readonly Pixel[], ancho: number, color: string): void => {
      poligono(c, q);
      c.lineWidth = ancho * dpr;
      c.strokeStyle = TINTA;
      c.stroke();
      c.fillStyle = color;
      c.fill();
    };
    // When the village is on the other side, it is at the edge that is nearest to it.
    let [a, b] = [punto(ALDEA.c, d), punto(ALDEA.c, f)];
    if (punto(ALDEA.c, u) < 0) {
      const n = Math.hypot(a, b) || 1;
      a /= n;
      b /= n;
    }
    marca(
      CASITA.map(([p, q]) => [x + a * r + p * dpr, y - b * r + q * dpr]),
      2,
      '#f637a8',
    );
    const g = -aLaIzquierda(u, f, llevar(barco.d, barco.p, u)),
      nx = x + punto(barco.p, d) * r,
      ny = y - punto(barco.p, f) * r;
    if (punto(barco.p, u) < 0) return;
    marca(
      FLECHA.map(([p, q]) => [
        nx + (Math.sin(g) * p + Math.cos(g) * q) * dpr,
        ny + (Math.sin(g) * q - Math.cos(g) * p) * dpr,
      ]),
      2.4,
      '#ffcf5a',
    );
  };
}
