/* What gives light when it gets dark: where it is, what it leaves on the ground and how it is seen in the air. */
import { computed } from '@angular/core';
import type { crearCosas } from '../../floating-islands/engine/cosas';
import { K } from '../../floating-islands/engine/suelo';
import { numeros, type Color } from './color';
import type { Mundo } from './mundo';

export interface Faro {
  /** Its island, and at which level of it. */
  readonly i: number;
  readonly z: number;
  /** The middle of its pool of light: on the ground, and where that is seen. */
  readonly x: number;
  readonly y: number;
  readonly sy: number;
  /** How far its light gets on the ground, how strong it is and its color. */
  readonly r: number;
  readonly a: number;
  readonly color: Color;
  /** The lamp: how high it is, how big its halo is, its color and how strong. */
  readonly alto: number;
  readonly halo: number;
  readonly tono: string;
  readonly suave: number;
  /** So that not all of them flicker at once. */
  readonly fase: number;
}
type Lampara = Partial<Omit<Faro, 'i' | 'x' | 'z' | 'sy' | 'fase'>> & {
  readonly baja: number;
  readonly r: number;
  readonly alto: number;
  readonly halo: number;
};

const CALIDA: Color = [255, 196, 110];
const DE_OBRA: Readonly<Record<string, Lampara | undefined>> = {
  farol: { baja: 4, r: 112, alto: 76, halo: 62 },
  fuente: { baja: 10, r: 150, alto: 14, halo: 0, a: 0.85 },
  mercado: { baja: 44, r: 170, alto: 96, halo: 150, tono: '#ffb65a', a: 0.75, suave: 0.6 },
  tesoreria: { baja: 48, r: 130, alto: 110, halo: 120, tono: '#ffbf5c', a: 0.4, suave: 0.45 },
  baliza: {
    baja: 20,
    r: 150,
    alto: 210,
    halo: 170,
    tono: '#ff6a52',
    color: [255, 120, 90],
    a: 0.55,
  },
};

export function crearFaros(mundo: Mundo, cosas: ReturnType<typeof crearCosas>) {
  return computed((): readonly (readonly Faro[])[] => {
    const prendidas = new Set(mundo.encendidas().map((c) => c.c));
    return cosas().map((suyas, i) =>
      suyas.flatMap((o): Faro[] => {
        let l: Lampara | undefined;
        if (o.tipo === 'obra') l = DE_OBRA[o.id];
        else if (o.tipo === 'fuente') l = DE_OBRA['fuente'];
        else if (o.tipo === 'casa' && prendidas.has(o.casa.c))
          // The light comes out of its windows, to the ground that is in front of them.
          l = {
            baja: 40,
            r: o.casa.ancho * 0.92,
            alto: 66 + (o.casa.pisos - 1) * 26,
            halo: 78 + o.casa.pisos * 22,
            tono: '#ffb65a',
            a: 0.8,
            suave: 0.62,
          };
        if (!l) return [];
        const { baja, ...suya } = l,
          sy = o.y * K - o.z + baja;
        return [
          {
            i,
            x: o.x,
            y: o.tipo === 'casa' ? o.y + 40 : (sy + o.z) / K,
            z: o.z,
            sy,
            a: 1,
            color: CALIDA,
            tono: '#ffca6e',
            suave: 0.85,
            fase: o.x + o.y,
            ...suya,
          },
        ];
      }),
    );
  });
}

/** Halos are always the same few pictures, bigger or smaller. */
export function crearHalos() {
  const hechos = new Map<string, HTMLCanvasElement>();
  return (color: string): HTMLCanvasElement => {
    let c = hechos.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!,
      n = numeros(color).join(),
      d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, `rgba(${n},.95)`);
    d.addColorStop(0.16, `rgba(${n},.5)`);
    d.addColorStop(0.45, `rgba(${n},.16)`);
    d.addColorStop(1, `rgba(${n},0)`);
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
    hechos.set(color, c);
    return c;
  };
}
