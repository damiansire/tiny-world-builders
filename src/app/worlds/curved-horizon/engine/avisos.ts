/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices,
  PUENTES = 'puentes = computed(() => cruces(camino(), agua(), tierra()))',
  PLANTAS = 'plantas = computed(() => brotes(semillas(), entorno()))';
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  puente: { text: T.puente, code: PUENTES },
  muelle: { text: T.muelle, code: PUENTES },
  cascada: { text: T.cascada, code: 'cascadas = computed(() => desniveles(agua(), tierra()))' },
  escalera: {
    text: T.escalera,
    code: 'escaleras = computed(() => desniveles(secas(camino(), agua()), tierra()))',
  },
  fuente: { text: T.fuente, code: 'plazas = computed(() => claros(camino(), agua(), tierra()))' },
  vecino: {
    text: T.vecino,
    code: 'vecinos = computed(() => casas().filter((h) => senderos().some((s) => s.id === h.id)))',
  },
  otra: { text: T.otra, code: PLANTAS },
  planta: { text: T.planta, code: PLANTAS },
  farol: { text: T.farol, code: 'faroles = computed(() => luces(plazas(), entorno()))' },
};
