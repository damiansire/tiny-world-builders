/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices,
  PUENTES = 'puentes = computed(() => cruces(lineas(), terreno()))',
  PLANTAS = 'plantas = computed(() => loQueCrece(semillas(), terreno(), pasto(), casas()))';
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  muelle: { text: T.muelle, code: PUENTES },
  puente: { text: T.puente, code: PUENTES },
  vecino: {
    text: T.vecino,
    code: 'vecinos = computed(() => casas().filter((c) => tieneCamino(c, losas())))',
  },
  pilotes: {
    text: T.pilotes,
    code: 'pilotes = computed(() => casas().filter((c) => enElAgua(c, terreno())))',
  },
  plaza: {
    text: T.plaza,
    code: 'plazas = computed(() => enSeco(encuentros(), terreno()), { equal: mismos })',
  },
  agua: { text: T.agua, code: 'agua = computed(() => lagos(terreno()))' },
  escalones: {
    text: T.escalones,
    code: 'escalones = computed(() => cuestas(lineas(), terreno(), plazas()))',
  },
  guirnalda: { text: T.guirnalda, code: 'guirnaldas = computed(() => casasCerca(casas()))' },
  nenufar: { text: T.nenufar, code: PLANTAS },
  cerezo: { text: T.cerezo, code: PLANTAS },
  pino: { text: T.pino, code: PLANTAS },
  farol: {
    text: T.farol,
    code: 'faroles = computed(() => cadaTanto(lineas(), terreno(), plazas(), casas(), puentes()))',
  },
  pasto: {
    text: T.pasto,
    code: 'pasto = computed(() => loQueMide(lineas(), plazas(), casas(), losas()))',
  },
};
