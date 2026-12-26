/**
 * The islands of always and one signal more: the hour. All the light is computed from it. When something appears
 * by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import { INICIO } from '../../floating-islands/engine/inicio';
import { crearMundo as crearIslas } from '../../floating-islands/engine/mundo';
import {
  alPaso,
  cuantoAsoma,
  deNoche,
  entreLasPlantas,
  focoEn,
  haciaDondeCae,
  lunaEn,
  momentoDe,
} from './derivar';
import { luzDe } from './luz-del-dia';

export type Mundo = ReturnType<typeof crearMundo>;
export const HORA_DEL_INICIO = 18;

export function crearMundo(inicio = INICIO) {
  const mundo = crearIslas(inicio),
    { islas, casasDePie, plantas, mojado } = mundo;

  // --- What the hand writes -------------------------------------------------------------------------
  /** From 6 to 30. It is not one more thing that was built, so undoing does not change it. */
  const hora = signal(HORA_DEL_INICIO);

  // --- What comes out of it -------------------------------------------------------------------------
  const paso = computed(() => alPaso(hora()));
  const momento = computed(() => momentoDe(paso()));
  const luz = computed(() => luzDe(paso()));
  const esDeNoche = computed(() => deNoche(paso()));
  /** Who gives the light, the sun or the moon, and from where. */
  const astro = computed(() => (esDeNoche() ? lunaEn(paso()) : luz().donde));
  const asoma = computed(() => cuantoAsoma(paso()));
  const foco = computed(() => focoEn(paso(), luz().donde));
  const sombra = computed(() => haciaDondeCae(astro(), luz().largo));
  /** What is between the sun and us, and stops the light. */
  const tapan = computed(() => ({ islas: islas(), casas: casasDePie(), plantas: plantas() }));
  const rayos = computed(() => ({ fuerza: luz().rayoA, desde: astro(), tapan: tapan() }));
  const oscuro = computed(() => luz().luces);
  const encendidas = computed(() => (oscuro() > 0.3 ? casasDePie() : []));
  const luciernagas = computed(() => (esDeNoche() ? entreLasPlantas(plantas()) : []));
  const reflejo = computed(() => ({ agua: mojado(), color: luz().agua }));

  return {
    ...mundo,
    hora,
    paso,
    momento,
    luz,
    esDeNoche,
    astro,
    asoma,
    foco,
    sombra,
    tapan,
    rayos,
    oscuro,
    encendidas,
    luciernagas,
    reflejo,
  };
}
