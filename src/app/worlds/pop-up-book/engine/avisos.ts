/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices,
  PUENTES = 'puentes = computed(() => cruces(camino(), altura()))',
  LEVANTADO = 'levantado = computed(() => (abierto() ? papel() : null))';
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  puente: { text: T.puente, code: PUENTES },
  muelle: { text: T.muelle, code: PUENTES },
  escalera: { text: T.escalera, code: 'escaleras = computed(() => subidas(camino(), altura()))' },
  plaza: { text: T.plaza, code: 'plazas = computed(() => encuentros(camino(), altura()))' },
  cima: { text: T.cima, code: 'cimas = computed(() => asomar(altura()))' },
  banderines: { text: T.banderines, code: 'banderines = computed(() => vecinas(fachadas()))' },
  patas: {
    text: T.patas,
    code: 'fachadas = computed(() => plantar(casas(), camino(), altura()))',
  },
  barco: { text: T.barco, code: 'agua = computed(() => navegar(altura(), camino()))' },
  planta: {
    text: T.planta,
    code: 'plantas = computed(() => crecer(semillas(), altura(), camino(), casas(), plazas()))',
  },
  farol: {
    text: T.farol,
    code: 'faroles = computed(() => alumbrar(camino(), altura(), plazas(), casas()))',
  },
};
/** What the book says when it closes, when it opens, and when somebody writes on the flat page. */
export const DEL_LIBRO = {
  plano: {
    text: T.flat,
    code: 'tintas = computed(() => [terreno(), casas(), camino(), semillas()])',
  },
  espera: { text: T.waits, code: LEVANTADO },
  abrio: (n: number): Notice => ({ text: n ? T.opened(n) : T.same, code: LEVANTADO }),
} as const;
