/**
 * The whole world: five signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import {
  FIJAS,
  bordesDelAgua,
  brotes,
  caidas,
  cruces,
  encuentros,
  haciaDonde,
  llegaElCamino,
  luces,
  nivelEn,
  pasos,
  postes,
  prado,
  subidas,
} from './derivar';
import { INICIO } from './inicio';
import { ISLA, LOMA, capas, hastaElBorde, separar, sinMigas, type Pincelada } from './suelo';
import type { Camino, CasaDePie, Entorno, Escrito, Golpe, Suelo, Toque } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const tierra = signal(inicio.tierra);
  const agua = signal(inicio.agua);
  const camino = signal(inicio.camino);
  const casas = signal(inicio.casas);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it -------------------------------------------------------------------------
  const amontonar = pilaDeTierra();
  const apilarAgua = capas(0.35, 26);
  const apilarCamino = capas(0, 1);

  const suelo = computed(() => amontonar(tierra()));
  const islas = computed(() => separar(suelo()));
  const mojado = computed(() => apilarAgua(agua()));
  const orillas = computed(() => bordesDelAgua(mojado()));
  const pisado = computed(() => apilarCamino(camino().map(comoPincelada)));
  const colgantes = computed(() => cruces(camino(), suelo()));
  const puentes = computed(() => pasos(camino(), mojado(), suelo()));
  const escaleras = computed(() => subidas(camino(), suelo()));
  const cascadas = computed(() => caidas(mojado(), islas()));
  const plazas = computed(() => encuentros(camino(), suelo(), mojado(), [...casas(), ...FIJAS]));
  const entorno = computed((): Entorno => ({
    suelo: suelo(),
    mojado: mojado(),
    pisado: pisado(),
    casas: casas(),
    plazas: plazas(),
  }));
  const plantas = computed(() => brotes(semillas(), entorno()));
  const silvestre = computed(() => prado(entorno()));
  const faroles = computed(() => luces(camino(), entorno()));
  const guirnaldas = computed(() => postes(entorno()));
  const vecinos = computed(() => casas().filter((c) => llegaElCamino(c, pisado())));
  const casasDePie = computed(() =>
    casas().map((c): CasaDePie => ({
      ...c,
      lado: haciaDonde(c, camino()),
      z: nivelEn(suelo(), c.x, c.y),
      clave: 'h' + c.c,
    })),
  );

  return {
    tierra,
    agua,
    camino,
    casas,
    semillas,
    suelo,
    islas,
    mojado,
    orillas,
    pisado,
    colgantes,
    puentes,
    escaleras,
    cascadas,
    plazas,
    entorno,
    plantas,
    silvestre,
    faroles,
    guirnaldas,
    vecinos,
    casasDePie,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      tierra: tierra(),
      agua: agua(),
      camino: camino(),
      casas: casas(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      tierra.set(f.tierra);
      agua.set(f.agua);
      camino.set(f.camino);
      casas.set(f.casas);
      semillas.set(f.semillas);
    },
  };
}

/** The ground and its terraces: a stroke on one does not pile the other again. */
function pilaDeTierra(): (golpes: readonly Golpe[]) => Suelo {
  const apilarTierra = capas(1, 46),
    apilarLoma = capas(0.8, 40);
  return (golpes) => {
    const tierra = sinMigas(hastaElBorde(apilarTierra(golpes.filter((g) => g.nivel === 0))), ISLA);
    const loma = sinMigas(
      apilarLoma(golpes.filter((g) => g.nivel === 1)).map((v, k) => Math.min(v, tierra[k] - 26)),
      LOMA,
    );
    return { tierra, loma };
  };
}

/** The same path gives the same stroke: that way only the new ones are piled up. */
const anchos = new WeakMap<Camino, Pincelada>();
function comoPincelada(c: Camino): Pincelada {
  let r = anchos.get(c);
  if (!r) anchos.set(c, (r = { puntos: c.puntos.map(([x, y]): Toque => [x, y, 24]) }));
  return r;
}
