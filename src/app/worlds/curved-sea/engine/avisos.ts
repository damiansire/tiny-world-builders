/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices,
  ISLAS = 'islas = computed(() => levantar(tierra()))';
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  puente: {
    text: T.puente,
    code: "puentes = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'puente'))",
  },
  piedras: {
    text: T.piedras,
    code: "piedras = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'piedras'))",
  },
  muelle: {
    text: T.muelle,
    code: "muelles = computed(() => tramos().sobreAgua.filter((o) => o.tipo === 'muelle'))",
  },
  escalera: { text: T.escalera, code: 'escaleras = computed(() => tramos().escaleras)' },
  plaza: {
    text: T.plaza,
    code: 'plazas = computed(() => encuentros(camino(), pisadas(), islas()))',
  },
  faro: { text: T.faro, code: 'faros = computed(() => torres(islas(), casas()))' },
  pilotes: { text: T.pilotes, code: 'pilotes = computed(() => enPie().filter((c) => c.pilotes))' },
  vecino: { text: T.vecino, code: 'vecinos = computed(() => casas().map(quienVive))' },
  planta: {
    text: T.planta,
    code: 'plantas = computed(() => brotes(semillas(), islas(), plazas()))',
  },
  hundida: { text: T.hundida, code: ISLAS },
  isla: { text: T.isla, code: ISLAS },
};
