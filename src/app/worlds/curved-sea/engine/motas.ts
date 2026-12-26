/* Dust, drops and leaves that fly, and rings that open on the water: they live a moment. */
import { TAU, bola, salePasado } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { MAR } from './colores';
import type { V3 } from './esfera';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

interface Mota {
  readonly p: V3;
  readonly h: number;
  readonly x: number;
  readonly vx: number;
  readonly vy: number;
  readonly r: number;
  readonly color: string;
  readonly dura: number;
  readonly cae: number;
  readonly t: number;
}
/** A ring: how wide it is born, how much it grows and for how long. */
export interface Anillo {
  readonly p: V3;
  readonly r: number;
  readonly crece: number;
  readonly dura: number;
  readonly fuerte?: boolean;
  /** Seconds until it is born. */
  readonly dentroDe?: number;
}
const TOPE = 260;
const al = () => Math.random() - 0.5;
export type Motas = ReturnType<typeof crearMotas>;

export function crearMotas(
  { P, ver, achate, deEsteLado }: Camara,
  tiempos: Tiempos,
  quieto: () => boolean,
) {
  let motas: Mota[] = [],
    anillos: (Anillo & { readonly t: number })[] = [];
  function volar(p: V3, h: number, q: Omit<Mota, 'p' | 'h' | 't'>): void {
    if (motas.length < TOPE && !quieto()) motas.push({ p, h, ...q, t: tiempos.ahora() });
  }
  return {
    hay: (): boolean => motas.length > 0,
    volar,
    polvo(p: V3, h: number, cuantas = 9, ancho = 60): void {
      for (let k = 0; k < cuantas; k++)
        volar(p, h, {
          x: al() * ancho,
          vx: al() * 90,
          vy: 25 + Math.random() * 40,
          r: 5 + Math.random() * 6,
          color: k % 2 ? '#f6e6c8' : '#e2cba6',
          dura: 0.55 + Math.random() * 0.3,
          cae: 60,
        });
    },
    gotas(p: V3, cuantas = 8, h = 6, ancho = 60): void {
      for (let k = 0; k < cuantas; k++)
        volar(p, h, {
          x: al() * ancho,
          vx: al() * 130,
          vy: 70 + Math.random() * 130,
          r: 2 + Math.random() * 3.4,
          color: k % 3 ? '#d8f5ee' : MAR.espuma,
          dura: 0.9,
          cae: 380,
        });
    },
    hojas(p: V3, h: number, cuantas = 6): void {
      for (let k = 0; k < cuantas; k++)
        volar(p, h + 18, {
          x: al() * 26,
          vx: al() * 110,
          vy: 60 + Math.random() * 70,
          r: 3 + Math.random() * 2,
          color: ['#79c096', '#4f9f78', '#ffc4d6'][k % 3],
          dura: 0.8,
          cae: 220,
        });
    },
    anillo(a: Anillo): void {
      if (!quieto()) anillos.push({ ...a, t: tiempos.ahora() + (a.dentroDe ?? 0) });
    },
    /** On the water, under everything that stands. */
    pintarAnillos(c: Lienzo): void {
      const ahora = tiempos.ahora();
      anillos = anillos.filter((o) => ahora - o.t < o.dura);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.strokeStyle = MAR.espuma;
      for (const o of anillos) {
        const e = (ahora - o.t) / o.dura;
        ver(o.p, 0);
        if (e < 0 || !deEsteLado()) continue;
        const r = Math.max(0, o.r + o.crece * salePasado(e)) * P.k;
        c.globalAlpha = (o.fuerte ? 0.85 : 0.34) * (1 - e);
        c.lineWidth = (o.fuerte ? 5 : 2) * P.k * (1 - e * 0.6);
        c.beginPath();
        c.ellipse(P.x, P.y, r, r * achate(o.p), 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    pintar(c: Lienzo): void {
      const ahora = tiempos.ahora();
      motas = motas.filter((m) => ahora - m.t < m.dura);
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (const { p, h, x, vx, vy, r, color, dura, cae, t } of motas) {
        const e = ahora - t,
          s = e / dura;
        ver(p, h);
        if (!deEsteLado()) continue;
        const y = Math.max(-h, vy * e - 0.5 * cae * e * e);
        c.globalAlpha = 1 - s * s;
        bola(c, P.x + (x + vx * e) * P.k, P.y - y * P.k, r * P.k * (1 - 0.4 * s), color);
      }
      c.globalAlpha = 1;
    },
  };
}
