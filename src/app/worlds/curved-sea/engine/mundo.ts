/**
 * The whole world: four signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import { aLaPuerta, huellas, luces, quienVive, torres, vecindario } from './derivar';
import { crearEsparcir, crearMojones } from './esparcir';
import { INICIO } from './inicio';
import { crearLevantar } from './levantar';
import { crearPartir } from './partir';
import { crearApoyar, crearBrotes, crearEncuentros } from './recordar';
import type { Escrito } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const tierra = signal(inicio.tierra);
  const casas = signal(inicio.casas);
  const camino = signal(inicio.camino);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it. These seven remember what did not change -----------------
  const levantar = crearLevantar(),
    brotes = crearBrotes(),
    apoyar = crearApoyar(),
    encuentros = crearEncuentros(),
    partir = crearPartir(),
    medir = crearMojones(),
    esparcir = crearEsparcir();

  const islas = computed(() => levantar(tierra()));
  const pisadas = computed(() => huellas(camino()));
  const barrio = computed(() => vecindario(casas()));

  const tramos = computed(() => partir(camino(), islas()));
  const puentes = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'puente'));
  const piedras = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'piedras'));
  const muelles = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'muelle'));
  const escaleras = computed(() => tramos().escaleras);
  const plazas = computed(() => encuentros(camino(), pisadas(), islas()));

  const enPie = computed(() => casas().map((c) => apoyar(c, islas())));
  const pilotes = computed(() => enPie().filter((c) => c.pilotes));
  const senderos = computed(() => aLaPuerta(casas(), pisadas(), islas()));
  const vecinos = computed(() => casas().map(quienVive));

  const plantas = computed(() => brotes(semillas(), islas(), plazas()));
  const faroles = computed(() => luces(camino(), muelles(), plazas(), barrio(), tierra(), islas()));
  const faros = computed(() => torres(islas(), casas()));
  const mojones = computed(() => medir(islas()));
  const detalle = computed(() =>
    esparcir(islas(), {
      mojones: mojones(),
      camino: camino(),
      pisadas: pisadas(),
      casas: casas(),
      barrio: barrio(),
      plantas: plantas(),
      plazas: plazas(),
    }),
  );

  return {
    tierra,
    casas,
    camino,
    semillas,
    islas,
    pisadas,
    barrio,
    tramos,
    puentes,
    piedras,
    muelles,
    escaleras,
    plazas,
    enPie,
    pilotes,
    senderos,
    vecinos,
    plantas,
    faroles,
    faros,
    mojones,
    detalle,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      tierra: tierra(),
      casas: casas(),
      camino: camino(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      tierra.set(f.tierra);
      casas.set(f.casas);
      camino.set(f.camino);
      semillas.set(f.semillas);
    },
  };
}
