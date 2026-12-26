/**
 * The whole world: four signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import { conLugar, dosPorDos, loMasAlto, loQueCrece, rodear } from './crecer';
import {
  bajoCasas,
  bajoElNivel,
  buscarCamino,
  cadaCinco,
  caeAlEspacio,
  cruces,
  dondeSube,
  loQueCuelga,
  loQueSePisa,
  tresPorTres,
  unoPorCasa,
} from './derivar';
import { INICIO } from './inicio';
import type { Escrito } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const terreno = signal(inicio.terreno);
  const caminos = signal(inicio.caminos);
  const casas = signal(inicio.casas);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it -------------------------------------------------------------------------
  const agua = computed(() => bajoElNivel(terreno()));
  const cascadas = computed(() => caeAlEspacio(agua()));
  const ocupadas = computed(() => bajoCasas(casas()));
  const pilotes = computed(() => loQueCuelga(casas(), terreno()));
  const puertas = computed(() => buscarCamino(casas(), caminos(), ocupadas(), terreno()));
  const vecinos = computed(() => unoPorCasa(casas(), puertas()));
  const calles = computed(() => loQueSePisa(caminos(), puertas()));
  const puentes = computed(() => cruces(calles(), agua()));
  const escaleras = computed(() => dondeSube(calles(), terreno()));
  const plazas = computed(() => tresPorTres(caminos(), terreno()));
  const picos = computed(() => loMasAlto(terreno(), calles(), ocupadas()));
  const brotes = computed(() => conLugar(semillas(), calles(), ocupadas(), picos()));
  const huertos = computed(() => dosPorDos(brotes(), terreno()));
  const cercas = computed(() => rodear(huertos(), terreno(), calles()));
  const plantas = computed(() => loQueCrece(brotes(), huertos(), terreno(), calles()));
  const farolas = computed(() => cadaCinco(calles(), plazas(), ocupadas(), brotes(), terreno()));

  return {
    terreno,
    caminos,
    casas,
    semillas,
    agua,
    cascadas,
    ocupadas,
    pilotes,
    puertas,
    vecinos,
    calles,
    puentes,
    escaleras,
    plazas,
    picos,
    brotes,
    huertos,
    cercas,
    plantas,
    farolas,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      terreno: terreno(),
      caminos: caminos(),
      casas: casas(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      terreno.set(f.terreno);
      caminos.set(f.caminos);
      casas.set(f.casas);
      semillas.set(f.semillas);
    },
  };
}
