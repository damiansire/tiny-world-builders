/**
 * The whole world: five signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import {
  aLaPuerta,
  bajoCasas,
  brotes,
  claros,
  cruces,
  deLasPlazas,
  desniveles,
  fluir,
  luces,
  secas,
  vacias,
} from './derivar';
import { INICIO } from './inicio';
import type { Entorno, Escrito } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const tierra = signal(inicio.tierra);
  const fuentes = signal(inicio.fuentes);
  const camino = signal(inicio.camino);
  const casas = signal(inicio.casas);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it -------------------------------------------------------------------------
  const ocupadas = computed(() => bajoCasas(casas()));
  const agua = computed(() => fluir(fuentes(), tierra(), ocupadas()));
  const cascadas = computed(() => desniveles(agua(), tierra()));
  const escaleras = computed(() => desniveles(secas(camino(), agua()), tierra()));
  const puentes = computed(() => cruces(camino(), agua(), tierra()));
  const plazas = computed(() => claros(camino(), agua(), tierra()));
  const enPlaza = computed(() => deLasPlazas(plazas()));
  const senderos = computed(() => aLaPuerta(casas(), camino(), tierra()));
  const vecinos = computed(() => casas().filter((h) => senderos().some((s) => s.id === h.id)));
  const entorno = computed((): Entorno => ({
    tierra: tierra(),
    agua: agua(),
    camino: camino(),
    ocupadas: ocupadas(),
    enPlaza: enPlaza(),
  }));
  const libre = computed(() => vacias(entorno()));
  const faroles = computed(() => luces(plazas(), entorno()));
  const plantas = computed(() => brotes(semillas(), entorno()));

  return {
    tierra,
    fuentes,
    camino,
    casas,
    semillas,
    ocupadas,
    agua,
    cascadas,
    escaleras,
    puentes,
    plazas,
    enPlaza,
    senderos,
    vecinos,
    entorno,
    libre,
    faroles,
    plantas,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      tierra: tierra(),
      fuentes: fuentes(),
      camino: camino(),
      casas: casas(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      tierra.set(f.tierra);
      fuentes.set(f.fuentes);
      camino.set(f.camino);
      casas.set(f.casas);
      semillas.set(f.semillas);
    },
  };
}
