/* Small things that fly for a moment: dust, leaves, drops and petals. */
import { TAU } from '../../../../drawings/pincel';
import { ovalo } from '../dibujos/solido';
import { CP } from '../suelo';
import type { Lienzo } from '../tipos';

interface Mota {
  readonly que: 'polvo' | 'hoja' | 'gota' | 'petalo';
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How much of its life is left, in seconds. */
  vida: number;
  readonly r: number;
  readonly color: string;
  giro: number;
}
/** More than these at the same time are not seen. */
const TOPE = 220;
/** How fast each kind falls, and how soon the air stops it. */
const CAE = { polvo: 0, hoja: 130, gota: 330, petalo: 0 },
  FRENA = { polvo: 4, hoja: 1.9, gota: 0, petalo: 1.9 };
const DE_AGUA = ['#e9f8ea', '#8fdcd8'],
  DE_CEREZO = ['#ffcbdb', '#f8a9c4'];

const entre = (a: number, b: number): number => a + Math.random() * (b - a);
const una = (colores: readonly string[]): string =>
  colores[Math.floor(Math.random() * colores.length)];

export type Motas = ReturnType<typeof crearMotas>;
/** All of it in the drawing, not on the ground: `sy` is where a place is seen. */
export function crearMotas(quieto: () => boolean) {
  let motas: Mota[] = [],
    /** Rings on the water. */
    aros: { readonly x: number; readonly y: number; t: number }[] = [];
  const echar = (m: Omit<Mota, 'giro'>): void => {
    if (motas.length < TOPE && !quieto()) motas.push({ ...m, giro: entre(0, 6) });
  };
  return {
    /** Whether something flies fast enough to need every frame. A petal goes with the wind, that does not. */
    hay: () => aros.length > 0 || motas.some(({ que }) => que !== 'petalo'),
    polvo(x: number, sy: number, cuantas: number, color: string): void {
      for (let k = 0; k < cuantas; k++) {
        const a = entre(0, TAU),
          v = entre(30, 90);
        echar({
          que: 'polvo',
          x: x + Math.cos(a) * 14,
          y: sy + Math.sin(a) * 10,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * CP - 14,
          vida: entre(0.5, 0.85),
          r: entre(5, 12),
          color,
        });
      }
    },
    hojas(x: number, sy: number, cuantas: number, colores: readonly string[], fuerza = 1): void {
      for (let k = 0; k < cuantas; k++) {
        const a = entre(0, TAU),
          v = entre(30, 120) * fuerza;
        echar({
          que: 'hoja',
          x: x + entre(-15, 15) * fuerza,
          y: sy + entre(-12, 12) * fuerza,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.7 - 60 * fuerza,
          vida: entre(0.8, 1.5),
          r: entre(2.6, 4.6),
          color: colores[k % colores.length],
        });
      }
    },
    gotas(x: number, sy: number, cuantas: number): void {
      for (let k = 0; k < cuantas; k++) {
        const a = entre(0, TAU),
          v = entre(20, 70);
        echar({
          que: 'gota',
          x,
          y: sy,
          vx: Math.cos(a) * v,
          vy: entre(-150, -70),
          vida: entre(0.5, 0.8),
          r: entre(1.8, 3.6),
          color: una(DE_AGUA),
        });
      }
      if (!quieto()) aros.push({ x, y: sy, t: 0 });
    },
    petalo(x: number, sy: number): void {
      echar({
        que: 'petalo',
        x: x + entre(-30, 30),
        y: sy + entre(-70, -20),
        vx: 20,
        vy: 10,
        vida: entre(4, 7),
        r: entre(2.6, 3.6),
        color: una(DE_CEREZO),
      });
    },
    avanzar(dt: number, t: number): void {
      for (const m of motas) {
        m.vida -= dt;
        m.vy += CAE[m.que] * dt;
        const f = Math.exp(-dt * FRENA[m.que]);
        m.vx *= f;
        m.vy *= f;
        if (m.que === 'petalo') {
          // It goes with the wind and swings.
          m.vx += (66 - m.vx) * dt * 0.8;
          m.vy = 17 + Math.sin(t * 2 + m.giro) * 13;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.giro += dt * 3;
      }
      motas = motas.filter((m) => m.vida > 0);
      for (const a of aros) a.t += dt;
      aros = aros.filter((a) => a.t < 1);
    },
    pintarAros(ctx: Lienzo): void {
      ctx.strokeStyle = 'rgba(240,252,240,.85)';
      ctx.lineWidth = 2.6;
      for (const { x, y, t } of aros) {
        ctx.globalAlpha = 1 - t;
        for (const e of [1, 0.55]) {
          ovalo(ctx, x, y, 7 + t * 46 * e);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },
    pintar(ctx: Lienzo): void {
      for (const { que, x, y, vida, r, color, giro } of motas) {
        ctx.globalAlpha = Math.min(1, vida * 2.4);
        ctx.fillStyle = color;
        // A leaf turns: sometimes it is seen from its edge.
        if (que === 'polvo')
          ovalo(ctx, x, y, r * (1.5 - Math.min(1, vida)), r * (1.5 - Math.min(1, vida))); // prettier-ignore
        else if (que === 'gota') ovalo(ctx, x, y, r, r);
        else ovalo(ctx, x, y, r * 1.5, r * (0.35 + 0.55 * Math.abs(Math.sin(giro * 1.3))), giro);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}
