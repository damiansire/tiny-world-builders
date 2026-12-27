/* The hills of the page that stands: three cards with a pale edge and little trees, the farthest first. */
import { azar } from '../../../drawings/azar';
import { TAU, mezclarColor, poligono } from '../../../drawings/pincel';
import type { Lienzo } from './tipos';

/** One card of that page. */
export interface Dibujo {
  readonly corre: number;
  /** How far it goes out of the page to each side. */
  readonly sale: number;
  readonly pinta: (g: Lienzo) => void;
}
/** What a card leaves on the one behind it. */
export const OSCURO = 'rgba(14, 10, 44, .22)';

interface Loma {
  readonly corre: number;
  readonly alto: number;
  readonly amplitud: number;
  readonly frecuencia: number;
  readonly fase: number;
  readonly color: string;
  readonly filo: string;
}
const FORMAS: readonly Loma[] = [
  {
    corre: 0.035,
    alto: 128,
    amplitud: 46,
    frecuencia: 0.0031,
    fase: 0.4,
    color: '#6a62b0',
    filo: '#a9a2dc',
  },
  {
    corre: 0.02,
    alto: 78,
    amplitud: 40,
    frecuencia: 0.0042,
    fase: 2.1,
    color: '#4d86a8',
    filo: '#c4dcea',
  },
  {
    corre: 0.008,
    alto: 26,
    amplitud: 32,
    frecuencia: 0.0051,
    fase: 4.4,
    color: '#58a592',
    filo: '#f2f6dc',
  },
];
function loma(l: Loma, n: number): Dibujo {
  const claro = mezclarColor(l.color, '#ffffff', 0.12),
    oscuro = mezclarColor(l.color, '#22153f', 0.16);
  const alto = (x: number): number =>
    l.alto +
    l.amplitud * Math.sin(x * l.frecuencia + l.fase) +
    l.amplitud * 0.45 * Math.sin(x * l.frecuencia * 2.3 + l.fase * 3);
  function perfil(g: Lienzo, dx: number, dy: number): void {
    g.beginPath();
    g.moveTo(-1700, 90);
    for (let x = -1700; x <= 1700; x += 24) g.lineTo(x + dx, dy - alto(x));
    g.lineTo(1700, 90);
    g.closePath();
  }
  function arbolitos(g: Lienzo, m: number, color: (k: number) => string): void {
    for (let k = 0; k < 46; k++) {
      if (azar(k * 3 + n) < 0.45) continue;
      const x = -1500 + k * 66 + azar(k + n * 7) * 40,
        t = (26 + azar(k * 2 + n) * 24) * (0.8 + n * 0.16),
        y = 5 - alto(x);
      poligono(g, [
        [x - t * 0.36 - m, y],
        [x, y - t - m * 2],
        [x + t * 0.36 + m, y],
      ]);
      g.fillStyle = color(k);
      g.fill();
    }
  }
  return {
    corre: l.corre,
    sale: 60,
    pinta(g) {
      perfil(g, 7, -8);
      g.fillStyle = OSCURO;
      g.fill();
      g.save();
      g.translate(7, -4);
      arbolitos(g, 1, () => OSCURO);
      g.restore();
      arbolitos(g, 1 + n * 0.9, () => l.filo);
      arbolitos(g, 0, (k) => (k % 2 ? claro : oscuro));
      perfil(g, 0, 0);
      g.strokeStyle = l.filo;
      g.lineWidth = 3.4 + n * 1.2;
      g.stroke();
      g.fillStyle = l.color;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = claro;
      g.globalAlpha = 0.5;
      for (let k = 0; k < 9; k++) {
        g.beginPath();
        g.ellipse(-1500 + k * 370 + n * 90, -l.alto * 0.2, 150, l.alto * 0.42 + 16, 0, 0, TAU);
        g.fill();
      }
      g.restore();
    },
  };
}
export const LOMAS = FORMAS.map(loma);
