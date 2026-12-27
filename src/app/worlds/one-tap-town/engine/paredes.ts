/* The walls of a house, floor by floor, with their doors, windows, beams and balconies. */
import { azar } from '../../../drawings/azar';
import type { Estilo } from '../../../drawings/casas';
import { bola } from '../../../drawings/pincel';
import { MADERA, aberturas, hueco, ladrillos, piedrasDelArco } from './aberturas';
import { huella, sobreElMuro, type Muro, type Parte } from './huella';
import { PISO, ver } from './mapa';
import type { Celda } from './tablero';
import type { Dibujo, Punto } from './tipos';
import { cara, cinta, entre, normal, prisma, sombrea, tintar, type Linea } from './trazos';

export const LUZ_DE_MADERA = '#e9c79a';
const PAREDES: Readonly<Record<Estilo, readonly [string, string, string]>> = {
  gema: ['#fff1e0', '#fde2d4', '#f6e6f1'],
  hongo: ['#f6e6c9', '#f7dcbd', '#ece4c4'],
  taller: ['#e0f2ec', '#e2edf8', '#edf2da'],
};
/** One wall of one floor. `H0` is the height of the ground under the house. */
export function pared(c: Celda, d: Dibujo, m: Muro, piso: number, H0: number): Parte {
  const h0 = H0 + piso * PISO,
    h1 = h0 + PISO,
    color = sombrea(PAREDES[d.volumen!.estilo][Math.floor(azar(c.id * 4.9) * 3)], m.nx),
    clave = c.id * 13 + piso * 7 + m.lado,
    conArco = !!d.arco && piso === 0,
    [x, y] = ver(...entre(m.a, m.b, 0.5), h0 + PISO / 2);
  /** The wall goes on in the house beside: there is no corner there. */
  const sigue = (lado: number): boolean => {
    const t = lado >= 0 ? d.tapan[lado] : null;
    return !!t && t[1] >= h1 - 4 && t[0] <= h0 + 4;
  };
  return {
    x,
    y,
    piso,
    dibujar(ctx) {
      const [A, B] = [ver(...m.a, h0 - 1), ver(...m.b, h0 - 1)],
        [C, D] = [ver(...m.b, h1), ver(...m.a, h1)];
      ctx.beginPath();
      for (const p of [A, B, C, D]) ctx.lineTo(...p);
      ctx.closePath();
      if (conArco)
        sobreElMuro(ctx, m, h0, () => {
          hueco(ctx, m, 2);
          ctx.closePath();
        });
      ctx.fillStyle = color;
      ctx.fill('evenodd');
      if (!conArco) {
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      sobreElMuro(ctx, m, h0, () => {
        ctx.fillStyle = 'rgba(110, 60, 110, 0.13)';
        ctx.fillRect(-m.ancho / 2, -PISO, m.ancho, 9);
        if (conArco) {
          piedrasDelArco(ctx, m);
          return;
        }
        ladrillos(ctx, m.ancho, clave);
        // The same walls that the rules ask for a door. The ones of an elbow are not of any side.
        if (c.deCara.includes(m.lado)) aberturas(ctx, c, d, m, piso, clave);
      });
      if (sigue(m.de)) cinta(ctx, [A, D], 1, 'rgba(43,27,51,0.28)');
      else cinta(ctx, [A, D], 2.3);
      if (!sigue(m.hasta)) cinta(ctx, [B, C], 2.3);
    },
  };
}

/** The same corners, a bit further out: two strips meet there, and the ones of the next house go on. */
function salientes(c: Celda, d: Dibujo, sale: number): readonly Punto[] {
  const pts = huella(c, d),
    n = pts.length,
    N = pts.map(({ p }, k) => normal(p, pts[(k + 1) % n].p)),
    S = pts.map(({ lado }) => (lado >= 0 && d.tapan[lado] ? 0 : sale));
  return pts.map(({ p }, k) => {
    const a = (k + n - 1) % n,
      [x1, y1] = N[a],
      [x2, y2] = N[k],
      det = x1 * y2 - y1 * x2;
    if (Math.abs(det) < 0.25) {
      const s = Math.max(S[a], S[k]);
      return [p[0] + x2 * s, p[1] + y2 * s];
    }
    return [p[0] + (S[a] * y2 - S[k] * y1) / det, p[1] + (S[k] * x1 - S[a] * x2) / det];
  });
}
interface Franja {
  readonly h0: number;
  readonly h1: number;
  readonly color: string;
  readonly piso: number;
  readonly sale: number;
}
/** A strip along the walls: the foot of the house, or the beam between two floors. */
export function franja(
  c: Celda,
  d: Dibujo,
  todos: readonly Muro[],
  { h0, h1, color, piso, sale }: Franja,
): Parte | null {
  const vistos = todos.filter((m) => !m.junto);
  if (!vistos.length) return null;
  const [x, y] = ver(c.x, c.y, h0),
    esq = salientes(c, d, sale),
    izq = (m: Muro, h: number) => ver(...esq[(m.i + 1) % esq.length], h),
    der = (m: Muro, h: number) => ver(...esq[m.i], h);
  const sigue = (lado: number): boolean => {
    const t = lado >= 0 ? d.tapan[lado] : null;
    return !!t && t[1] > h1 && t[0] <= h0 + 4;
  };
  return {
    x,
    y,
    piso,
    dibujar(ctx) {
      const lineas: Linea[] = [];
      for (const m of vistos) {
        const a = sigue(m.de),
          b = sigue(m.hasta);
        for (const h of [h0, h1]) lineas.push([izq(m, h), der(m, h), a || b]);
        if (!a) lineas.push([izq(m, h0), izq(m, h1)]);
        if (!b) lineas.push([der(m, h0), der(m, h1)]);
      }
      tintar(ctx, lineas, 3.8);
      for (const m of vistos) {
        cara(ctx, [izq(m, h0), der(m, h0), der(m, h1), izq(m, h1)], sombrea(color, m.nx));
        cinta(ctx, [izq(m, h1), der(m, h1)], 1.4, 'rgba(255,255,255,0.45)');
      }
    },
  };
}

export function balcon(m: Muro, H0: number): Parte {
  const h = H0 + PISO,
    [nx, ny] = normal(m.b, m.a),
    fuera = 15;
  /** At `t` of the wall, `e` away from it. */
  const en = (t: number, e: number): Punto => {
    const [x, y] = entre(m.a, m.b, t);
    return [x + nx * e, y + ny * e];
  };
  const [x, y] = ver(...entre(m.a, m.b, 0.5), h),
    palo = (p: Punto) => [ver(...p, h), ver(...p, h + 13)];
  return {
    x,
    y,
    piso: 1,
    dibujar(ctx) {
      const piso = [en(0.08, 0), en(0.92, 0), en(0.92, fuera), en(0.08, fuera)],
        palos = Array.from({ length: 7 }, (_, k) => en(0.1 + (0.8 * k) / 6, fuera - 1)),
        baranda = [en(0.1, 2), palos[0], palos[6], en(0.9, 2)].map((p) => ver(...p, h + 14));
      prisma(ctx, piso, [h - 5, h], ['#d9a878', MADERA], 1.8);
      for (const p of [...palos, en(0.1, 6), en(0.9, 6)]) cinta(ctx, palo(p), 2.6);
      for (const p of palos) cinta(ctx, palo(p), 1, LUZ_DE_MADERA);
      cinta(ctx, baranda, 5);
      cinta(ctx, baranda, 2.4, LUZ_DE_MADERA);
      // What hangs from it.
      for (let k = 0; k < 4; k++) {
        const [px, py] = ver(...en(0.18 + k * 0.215, fuera), h + 5);
        bola(ctx, px, py, 5.2, '#3f8a68');
        bola(ctx, px + 2, py + 5, 3.8, '#57a87c');
        bola(ctx, px - 1.5, py - 2, 2.4, k % 2 ? '#ff8fbc' : '#ffd27a');
        bola(ctx, px + 3, py + 2, 2, '#fff1dc');
      }
    },
  };
}
