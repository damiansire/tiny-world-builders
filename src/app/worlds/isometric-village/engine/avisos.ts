/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices;
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  puente: { text: T.puente, code: 'puentes = computed(() => cruces(calles(), agua()))' },
  cascada: { text: T.cascada, code: 'cascadas = computed(() => caeAlEspacio(agua()))' },
  pilotes: { text: T.pilotes, code: 'pilotes = computed(() => loQueCuelga(casas(), terreno()))' },
  escalera: {
    text: T.escalera,
    code: 'escaleras = computed(() => dondeSube(calles(), terreno()))',
  },
  pico: {
    text: T.pico,
    code: 'picos = computed(() => loMasAlto(terreno(), calles(), ocupadas()))',
  },
  plaza: { text: T.plaza, code: 'plazas = computed(() => tresPorTres(caminos(), terreno()))' },
  huerto: {
    text: T.huerto,
    code: 'cercas = computed(() => rodear(huertos(), terreno(), calles()))',
  },
  agua: { text: T.agua, code: 'agua = computed(() => bajoElNivel(terreno()))' },
  puerta: {
    text: T.puerta,
    code: 'puertas = computed(() => buscarCamino(casas(), caminos(), ocupadas(), terreno()))',
  },
  farola: {
    text: T.farola,
    code: 'farolas = computed(() => cadaCinco(calles(), plazas(), ocupadas(), brotes(), terreno()))',
  },
  planta: {
    text: T.planta,
    code: 'plantas = computed(() => loQueCrece(brotes(), huertos(), terreno(), calles()))',
  },
};
