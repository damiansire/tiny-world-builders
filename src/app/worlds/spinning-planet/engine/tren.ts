/* The little train: it only runs when the path goes all the way round the planet. */
import { TAU, type Lienzo } from '../../../drawings/pincel';
import type { Andar } from './andar';
import { SUR } from './cosas';
import type { Mundo } from './mundo';
import { esfera } from './redondo';
import { largo, resta, tangente, type V3 } from './vector';
import { partes } from './piezas';
import type { Volumen } from './volumen';

export interface Vagon {
  readonly n: V3;
  readonly h: number;
  readonly f: V3;
  /** 0 is the engine. */
  readonly i: number;
}
const VAGONES = 5,
  /** In cells: each second, and from one wagon to the next. */
  VELOCIDAD = 1.75,
  SEPARA = 0.92;
const COLORES = ['#e84a5f', '#f2ab41', '#4fb39c', '#b9a4e8', '#f08fb4'],
  CABEZAS = ['#ffe39a', '#a9c4f0', '#f2a58e', '#8fd0c0'];

export type Tren = ReturnType<typeof crearTren>;
export function crearTren(mundo: Mundo, andar: Andar, quieto: () => boolean) {
  let vagones: readonly Vagon[] = [],
    recorrido = 0,
    t = 0;
  return {
    vagones: () => vagones,
    mover(dt: number): void {
      const v = mundo.vuelta();
      if (!v) {
        vagones = [];
        recorrido = 0;
        return;
      }
      if (!quieto()) {
        t += dt;
        recorrido = (recorrido + dt * VELOCIDAD) % v.length;
      }
      const en = (g: number) => {
        const q = (g + v.length) % v.length,
          k = Math.floor(q);
        return andar(v[k], v[(k + 1) % v.length], q - k);
      };
      vagones = Array.from({ length: VAGONES }, (_, i) => {
        const g = recorrido - i * SEPARA,
          { n, h } = en(g),
          d = resta(en(g + 0.4).n, n);
        return { n, h, i, f: largo(d) > 1e-6 ? tangente(n, d) : SUR(n) };
      });
    },
    pintar(ctx: Lienzo, v: Volumen, { n, h, f, i }: Vagon): void {
      const salta = quieto() ? 0 : Math.abs(Math.sin(t * 9 + i)) * 1.2;
      v.pararse(ctx, n, f, h + salta);
      const bola = (x: number, y: number, z: number, r: number, color: string): void => {
        ctx.beginPath();
        ctx.arc(v.X(x, y, z), v.Y(x, y, z), r * v.f.s, 0, TAU);
        v.tinta();
        v.rellenar(v.deNoche(color));
      };
      for (const z of [-13, 13]) for (const x of [-13, 13]) bola(x, 5, z, 5.4, '#4a3a5e');
      if (i) {
        v.caja([0, 6, 0], [30, 18, 40], COLORES[i]);
        bola(0, 30, 0, 11, CABEZAS[i % 4]);
        return;
      }
      partes(v, [
        [0, 18, 10, () => v.caja([0, 6, 9], [24, 22, 30], COLORES[0])],
        [
          0,
          24,
          -14,
          () => {
            v.caja([0, 6, -14], [32, 36, 18], '#fdf3e2');
            v.caja([0, 42, -14], [38, 5, 24], COLORES[0]);
          },
        ],
        [0, 38, 16, () => v.caja([0, 28, 16], [9, 17, 9], '#4a3a5e', 14, 14)],
        [0, 14, 26, () => esfera(v, [0, 16, 25], 5, '#ffe08a', '#fffbe8')],
      ]);
    },
  };
}
