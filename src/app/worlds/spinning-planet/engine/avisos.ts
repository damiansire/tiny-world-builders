/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices,
  PUENTES = 'puentes = computed(() => cruces(camino(), agua()))',
  PLANTAS = 'plantas = computed(() => crecer(semillas(), sitio()))';
const planta = (text: string): Notice => ({ text, code: PLANTAS });
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  vuelta: { text: T.vuelta, code: 'vuelta = computed(() => daLaVuelta(camino()))' },
  pico: { text: T.pico, code: 'rios = computed(() => deshielo(nieve(), tierra(), solares()))' },
  puente: { text: T.puente, code: PUENTES },
  muelle: { text: T.muelle, code: PUENTES },
  escalera: {
    text: T.escalera,
    code: 'escaleras = computed(() => subidas(camino(), tierra(), agua()))',
  },
  plaza: {
    text: T.plaza,
    code: 'plazas = computed(() => dondeSeJuntan(camino(), agua(), tierra()))',
  },
  agua: { text: T.agua, code: 'agua = computed(() => bajoElNivel(tierra(), rios()))' },
  puerta: {
    text: T.puerta,
    code: 'puertas = computed(() => casas().map((h) => miraAlCamino(h, camino())))',
  },
  vecino: { text: T.vecino, code: 'vecinos = computed(() => casas().filter(tieneLugar))' },
  farol: {
    text: T.farol,
    code: 'faroles = computed(() => cadaTanto(camino(), casas(), agua(), tierra()))',
  },
  sauce: planta(T.sauce),
  junco: planta(T.junco),
  nenufar: planta(T.nenufar),
  cerezo: planta(T.cerezo),
  manzano: planta(T.manzano),
  flor: planta(T.flor),
  pinoNevado: planta(T.pinoNevado),
  pino: planta(T.pino),
};
