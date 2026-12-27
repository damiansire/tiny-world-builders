/**
 * The whole planet: four signals that the hand writes, and everything else computed from them. When
 * something appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import {
  bajoElNivel,
  cadaTanto,
  crecer,
  cruces,
  cumbres,
  deshielo,
  dondeSeJuntan,
  miraAlCamino,
  patios,
  puntas,
  sinPasto,
  subidas,
  tieneLugar,
} from './derivar';
import { INICIO } from './inicio';
import type { Escrito, Sitio } from './tipos';
import { daLaVuelta } from './vuelta';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const tierra = signal(inicio.tierra);
  const camino = signal(inicio.camino);
  const casas = signal(inicio.casas);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it -------------------------------------------------------------------------
  const solares = computed(() => patios(casas()));
  const nieve = computed(() => cumbres(tierra()));
  const rios = computed(() => deshielo(nieve(), tierra(), solares()));
  const agua = computed(() => bajoElNivel(tierra(), rios()));
  const picos = computed(() => puntas(nieve(), camino(), solares()));
  const puentes = computed(() => cruces(camino(), agua()));
  const escaleras = computed(() => subidas(camino(), tierra(), agua()));
  const plazas = computed(() => dondeSeJuntan(camino(), agua(), tierra()));
  const vuelta = computed(() => daLaVuelta(camino()));
  const puertas = computed(() => casas().map((h) => miraAlCamino(h, camino())));
  const vecinos = computed(() => casas().filter(tieneLugar));
  const faroles = computed(() => cadaTanto(camino(), casas(), agua(), tierra()));
  const sitio = computed((): Sitio => ({
    tierra: tierra(),
    agua: agua(),
    camino: camino(),
    plazas: plazas(),
    solares: solares(),
  }));
  const plantas = computed(() => crecer(semillas(), sitio()));
  const pelado = computed(() => sinPasto(camino(), agua(), solares(), nieve()));

  return {
    tierra,
    camino,
    casas,
    semillas,
    solares,
    nieve,
    rios,
    agua,
    picos,
    puentes,
    escaleras,
    plazas,
    vuelta,
    puertas,
    vecinos,
    faroles,
    sitio,
    plantas,
    pelado,
    /** All that the hand wrote until now. Nothing in it ever changes, so keeping one costs nothing. */
    foto: (): Escrito => ({
      tierra: tierra(),
      camino: camino(),
      casas: casas(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      tierra.set(f.tierra);
      camino.set(f.camino);
      casas.set(f.casas);
      semillas.set(f.semillas);
    },
  };
}
