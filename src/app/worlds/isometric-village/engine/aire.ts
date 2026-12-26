/* What is in the air: the clouds that go around the planet, and the smoke of the chimneys. */
import { azar } from '../../../drawings/azar';
import type { Cosa, Dibujo } from './cosa';
import { P, type Punto } from './iso';
import type { Recuadro } from './suelo';
import { bola, pintar, recortar, trazo } from './dibujo/trazos';

/** A picture in the air: where, how big and how much of it is seen. */
export interface Flota {
  readonly dibujo: Dibujo;
  readonly en: Punto;
  readonly talla: number;
  readonly alfa: number;
}

const COPOS = [
  [-46, 0, 20],
  [-20, -13, 27],
  [12, -18, 30],
  [42, -4, 23],
  [64, 4, 14],
  [-64, 5, 13],
] as const;
function dibujoDeNube(v: number): Dibujo {
  const copos = COPOS.map(([x, y, r]) => [x * (0.9 + 0.2 * azar(v + x)), y, r] as const);
  return {
    id: `nube${v}`,
    caja: [96, 60, 30],
    dibujar(c) {
      const forma = (dy: number): void => {
        c.beginPath();
        for (const [x, y, r] of copos) {
          c.moveTo(x + r, y + dy);
          c.arc(x, y + dy, r, 0, Math.PI * 2);
        }
        c.roundRect(-74, -4 + dy, 148, 22, 11);
      };
      forma(0);
      trazo(c, 4, 'rgba(43,27,51,.55)');
      pintar(c, '#b9b2e6');
      recortar(
        c,
        () => forma(0),
        () => {
          forma(-7);
          pintar(c, '#e4e0fb');
          forma(-15);
          pintar(c, '#ffffff');
        },
      );
    },
  };
}

/** Around the planet: from where to where they go before they begin again. */
const VUELTA = 3400;
const NUBES = [96, 170, 66, 236, 130, -330, 200].map((y, k) => ({
  y,
  x: (azar(k * 3.3) - 0.5) * 2600,
  va: 5 + azar(k) * 6,
  dibujo: dibujoDeNube(k % 3),
}));
/** The ones that are behind the planet, or the ones in front of it. */
export function nubes(t: number, detras: boolean, { x0, x1 }: Recuadro): readonly Flota[] {
  return NUBES.flatMap(({ x: desde, y, va, dibujo }) => {
    const x = ((desde + t * va + VUELTA / 2) % VUELTA) - VUELTA / 2;
    const [lado] = dibujo.caja;
    if (y < 0 !== detras || x < x0 - lado || x > x1 + lado) return [];
    // In front they follow the round of the planet.
    const baja = detras ? 0 : 356 * Math.sqrt(Math.max(0, 1 - (x / 1090) ** 2));
    return [
      {
        dibujo,
        en: [x, y + baja + 6 * Math.sin(t * 0.4 + desde)] as const,
        talla: 1,
        alfa: Math.min(1, (VUELTA / 2 - Math.abs(x)) / 200),
      },
    ];
  });
}

const BOCANADAS = ['#ece6ff', '#ffffff'].map((color, k): Dibujo => ({
  id: `humo${k}`,
  caja: [14, 14, 14],
  dibujar: (c) => bola(c, 0, 0, 13, color),
}));
/** Four puffs that go up from a chimney and get wider. */
export function humo({ chimenea, casa, x, y, z }: Cosa, t: number): readonly Flota[] {
  if (!chimenea || !casa) return [];
  const [sx, sy] = P(x, y, z),
    [dx, dy] = chimenea;
  return [0, 1, 2, 3].map((k) => {
    const u = (t * 0.2 + k / 4 + azar(casa.id)) % 1;
    return {
      dibujo: BOCANADAS[k % 2],
      en: [sx + dx + Math.sin(u * 5 + k) * 5 + u * 20, sy + dy - u * 56],
      talla: (4 + u * 9) / 13,
      alfa: 0.62 * Math.sin(u * Math.PI),
    };
  });
}
