/* The ground cut in heights: which squares are at each one, and the shapes that are painted for them. */
import { computed } from '@angular/core';
import { contorno, trazar, type Lazo } from './contorno';
import { ESCALON, TOPE } from './iso';
import { CELDAS, alto } from './mapa';
import type { Mundo } from './mundo';
import { calleDe, charcoDe, huertaDe } from './pisos';
import type { Celdas, Terreno } from './tipos';

export interface Nivel {
  readonly nivel: number;
  readonly z: number;
  /** The dry squares that are at this height, and not over it. */
  readonly celdas: Celdas;
  /** The edge of all that is this high or higher. */
  readonly lazos: readonly Lazo[];
  readonly tapa: Path2D;
  /** The whole step, seen from here: its top, its wall and what is between them. */
  readonly macizo: Path2D;
}
/** How far apart the copies that fill a step are. */
const CADA = 3;

function nivelesDe(t: Terreno): readonly Nivel[] {
  const niveles: Nivel[] = [];
  for (let nivel = 0; nivel <= TOPE; nivel++) {
    const arriba = new Set([...CELDAS].filter((c) => alto(t, c) >= nivel)),
      z = nivel * ESCALON,
      lazos = nivel ? contorno(arriba) : [],
      tapa = trazar(lazos, z),
      macizo = new Path2D(tapa);
    if (nivel && !arriba.size) break;
    for (let q = CADA; q < ESCALON; q += CADA) macizo.addPath(trazar(lazos, z - q));
    // The last one, at its foot.
    macizo.addPath(trazar(lazos, z - ESCALON));
    niveles.push({
      nivel,
      z,
      celdas: new Set([...arriba].filter((c) => alto(t, c) === nivel)),
      lazos,
      tapa,
      macizo,
    });
  }
  return niveles;
}
export type Relieve = ReturnType<typeof crearRelieve>;

/** Each shape is made again only when what it is made of changes. */
export function crearRelieve(mundo: Mundo) {
  const niveles = computed(() => nivelesDe(mundo.terreno()));
  /** The part of some squares that is at each height, with its shape. */
  const repartir = <Forma>(todas: () => Celdas, forma: (cs: Celdas, z: number) => Forma) =>
    computed(() =>
      niveles().map(({ celdas, z }) => {
        const suyas = new Set([...todas()].filter((c) => celdas.has(c)));
        return suyas.size ? { celdas: suyas, forma: forma(suyas, z) } : null;
      }),
    );
  return {
    niveles,
    charco: computed(() => (mundo.agua().size ? charcoDe(mundo.agua(), mundo.cascadas()) : null)),
    calles: repartir(mundo.calles, calleDe),
    huertas: repartir(mundo.huertos, huertaDe),
  };
}
