/**
 * The whole world: four signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import { apilar, cortar } from './campo';
import { crecer, cubrir, navegar } from './crecer';
import {
  alumbrar,
  asomar,
  cruces,
  encuentros,
  mudarse,
  plantar,
  subidas,
  vecinas,
} from './derivar';
import { INICIO } from './inicio';
import { recortar } from './recortar';
import type { Escrito, Papel } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes: ink ----------------------------------------------------------------------
  const terreno = signal(inicio.terreno);
  const casas = signal(inicio.casas);
  const camino = signal(inicio.camino);
  const semillas = signal(inicio.semillas);
  const tintas = computed(() => [terreno(), casas(), camino(), semillas()]);

  // --- What comes out of it: paper --------------------------------------------------------------------
  const altura = computed(() => apilar(terreno()));
  const hojas = computed(() => cortar(altura()));
  const puentes = computed(() => cruces(camino(), altura()));
  const escaleras = computed(() => subidas(camino(), altura()));
  const plazas = computed(() => encuentros(camino(), altura()));
  const fachadas = computed(() => plantar(casas(), camino(), altura()));
  const plantas = computed(() => crecer(semillas(), altura(), camino(), casas(), plazas()));
  const faroles = computed(() => alumbrar(camino(), altura(), plazas(), casas()));
  const banderines = computed(() => vecinas(fachadas()));
  const cimas = computed(() => asomar(altura()));
  const vecinos = computed(() => mudarse(fachadas()));
  const agua = computed(() => navegar(altura(), camino()));
  const pasto = computed(() => cubrir(altura(), camino(), casas(), plazas()));

  const papel = computed((): Papel => {
    const hechos = {
      altura: altura(),
      puentes: puentes(),
      escaleras: escaleras(),
      plazas: plazas(),
      fachadas: fachadas(),
      plantas: plantas(),
      faroles: faroles(),
      cimas: cimas(),
      banderines: banderines(),
    };
    return {
      ...hechos,
      hojas: hojas(),
      camino: camino(),
      vecinos: vecinos(),
      agua: agua(),
      pasto: pasto(),
      piezas: recortar(hechos),
    };
  });

  // --- The book ---------------------------------------------------------------------------------------
  /** Flat, only the ink is left, and nobody reads what is computed. */
  const abierto = signal(true);
  const levantado = computed(() => (abierto() ? papel() : null));

  const deducidos = [
    altura,
    hojas,
    puentes,
    escaleras,
    plazas,
    fachadas,
    plantas,
    faroles,
    banderines,
    cimas,
    vecinos,
    agua,
    pasto,
  ];
  return {
    terreno,
    casas,
    camino,
    semillas,
    tintas,
    altura,
    puentes,
    escaleras,
    plazas,
    fachadas,
    plantas,
    faroles,
    banderines,
    cimas,
    vecinos,
    agua,
    papel,
    abierto,
    levantado,
    /** What each computed one has now. A new value means that it had to run again. */
    valores: (): readonly unknown[] => deducidos.map((c) => c()),
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      terreno: terreno(),
      casas: casas(),
      camino: camino(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      terreno.set(f.terreno);
      casas.set(f.casas);
      camino.set(f.camino);
      semillas.set(f.semillas);
    },
  };
}
