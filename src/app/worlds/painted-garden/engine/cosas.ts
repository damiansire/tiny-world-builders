/* Everything that stands on the ground, from the farthest to the closest. */
import { computed, type Signal } from '@angular/core';
import { azar } from './numeros';
import type { Mundo } from './mundo';
import { OBRAS } from './planeta';
import { CZ, NIVEL, en } from './suelo';
import type { Casa, Especie, Puente } from './tipos';

interface Puesta {
  readonly clave: string;
  readonly x: number;
  readonly y: number;
  /** How far up the screen its feet are seen. */
  readonly sy: number;
  /** What has more goes in front. */
  readonly orden: number;
  /** How big it is. */
  readonly e: number;
}
export type Cosa = Puesta &
  (
    | { readonly tipo: 'obra'; readonly obra: (typeof OBRAS)[number] }
    | {
        readonly tipo: 'casa';
        readonly casa: Casa;
        /** It is on the water, over a wooden floor. */
        readonly flota: boolean;
      }
    | { readonly tipo: 'planta'; readonly id: number; readonly que: Especie }
    | {
        readonly tipo: 'puente';
        readonly puente: Puente;
        /** Whoever crosses goes between the two. */
        readonly parte: 'detras' | 'delante';
      }
    | { readonly tipo: 'farol' | 'fuente' }
  );
export type CosaCasa = Extract<Cosa, { tipo: 'casa' }>;
export type CosaPlanta = Extract<Cosa, { tipo: 'planta' }>;

/** How high the floor of a house on the water is. */
export const TARIMA = NIVEL + 12;
export const claveDeCasa = (id: number): string => `c${id}`;

const PAREJAS: ReadonlySet<Especie> = new Set<Especie>(['cantero', 'junco', 'nenufar']);
/** Most of them are small and a few are big, as in a real wood. */
export const tallaDe = (id: number, que: Especie): number =>
  PAREJAS.has(que) ? 0.9 + azar(id, 61) * 0.25 : 0.74 + azar(id, 61) ** 1.6 * 0.66;

export function crearCosas(mundo: Mundo): Signal<readonly Cosa[]> {
  return computed(() => {
    const z = mundo.terreno(),
      sobreAgua = new Set(mundo.pilotes()),
      cosas: Cosa[] = [];
    const pie = (x: number, y: number, alto = en(z, x, y)) => ({
      x,
      y,
      sy: y - alto * CZ,
      orden: y,
      e: 1,
    });
    for (const obra of OBRAS)
      cosas.push({ ...pie(obra.x, obra.y), clave: obra.id, tipo: 'obra', obra });
    for (const casa of mundo.casas()) {
      const flota = sobreAgua.has(casa),
        donde = pie(casa.x, casa.y, flota ? TARIMA : undefined);
      cosas.push({ ...donde, clave: claveDeCasa(casa.id), tipo: 'casa', casa, flota });
    }
    for (const { clave, id, x, y, que } of mundo.plantas()) {
      const donde = pie(x, y, que === 'nenufar' ? NIVEL : undefined);
      cosas.push({ ...donde, clave, tipo: 'planta', id, que, e: tallaDe(id, que) });
    }
    for (const { clave, x, y } of mundo.faroles())
      cosas.push({ ...pie(x, y), clave, tipo: 'farol' });
    // Only a square of four paths or more has a fountain.
    for (const { clave, x, y, brazos } of mundo.plazas())
      if (brazos > 3) cosas.push({ ...pie(x, y), clave: `fuente${clave}`, tipo: 'fuente' });
    for (const puente of mundo.puentes()) {
      const { clave, ax, ay, bx, by } = puente,
        donde = pie((ax + bx) / 2, (ay + by) / 2, 0);
      cosas.push(
        { ...donde, clave, tipo: 'puente', puente, parte: 'detras', orden: Math.min(ay, by) - 14 },
        {
          ...donde,
          clave: `${clave}b`,
          tipo: 'puente',
          puente,
          parte: 'delante',
          orden: Math.max(ay, by) + 12,
        },
      );
    }
    return cosas.sort((a, b) => a.orden - b.orden);
  });
}
